const API = "https://api.openweathermap.org/data/2.5";
const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

let data = null;
let fahrenheit = false;
let key = "";

const cv = (c) => Math.round(fahrenheit ? (c * 9) / 5 + 32 : c);

function emoji(id, icon = "") {
  const night = icon.endsWith("n");
  if (id >= 200 && id < 300) return "⛈️";
  if (id >= 300 && id < 400) return "🌦️";
  if (id >= 500 && id < 600) return "🌧️";
  if (id >= 600 && id < 700) return "❄️";
  if (id >= 700 && id < 800) return "🌫️";
  if (id === 800) return night ? "🌙" : "☀️";
  if (id === 801) return "🌤️";
  if (id === 802) return "⛅";
  return "☁️";
}

function theme(id) {
  if (id >= 200 && id < 600) return "rain"; 
  if (id >= 600 && id < 700) return "snow";
  if (id === 800) return "sun";
  return "cloud"; 
}

//Shift a UTC timestamp by the city's timezone offset 
const local = (dt, tz) => new Date((dt + tz) * 1000);

function render() {
  if (!data) return;
  const { current: c, forecast: f } = data;
  const tz = c.timezone;
  const w = c.weather[0];

  $("hero").dataset.c = theme(w.id);
  $("city").textContent = `${c.name}, ${c.sys.country}`;
  $("date").textContent = local(c.dt, tz).toLocaleDateString(undefined, {
    weekday: "long", month: "long", day: "numeric", timeZone: "UTC",
  });
  $("temp").textContent = cv(c.main.temp) + "°";
  $("icon").textContent = emoji(w.id, w.icon);
  $("cond").textContent = w.description.replace(/^./, (s) => s.toUpperCase());
  $("hum").textContent = c.main.humidity + "%";
  $("wind").textContent = fahrenheit
    ? Math.round(c.wind.speed * 2.237) + " mph"
    : Math.round(c.wind.speed * 3.6) + " km/h";
  $("feels").textContent = cv(c.main.feels_like) + "°";
  $("unit").textContent = fahrenheit ? "°F" : "°C";

  // Next 6 forecast 
  $("hours").innerHTML = f.list.slice(0, 6).map((h) => {
    const t = local(h.dt, tz).getUTCHours();
    const label = (t % 12 || 12) + (t < 12 ? "AM" : "PM");
    const x = h.weather[0];
    return `<div class="h">${label}<span>${emoji(x.id, x.icon)}</span><b>${cv(h.main.temp)}°</b></div>`;
  }).join("");

  // Group by local day, keep min/max and the slot closest to midday for the icon
  const days = {};
  for (const h of f.list) {
    const d = local(h.dt, tz);
    const day = d.toISOString().slice(0, 10);
    const g = (days[day] ||= { date: d, lo: Infinity, hi: -Infinity, pick: null, gap: 99 });
    g.lo = Math.min(g.lo, h.main.temp_min);
    g.hi = Math.max(g.hi, h.main.temp_max);
    const gap = Math.abs(d.getUTCHours() - 12);
    if (gap < g.gap) { g.gap = gap; g.pick = h.weather[0]; }
  }
  const list = Object.values(days).slice(0, 5);
  const lo = Math.min(...list.map((d) => d.lo));
  const hi = Math.max(...list.map((d) => d.hi));
  const r = hi - lo || 1;
  $("days").innerHTML = list.map((d) => `
    <div class="row">
      <div class="d">${d.date.toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" })}</div>
      <div class="i">${emoji(d.pick.id, d.pick.icon)}</div>
      <div class="bar"><i style="left:${((d.lo - lo) / r) * 100}%;right:${100 - ((d.hi - lo) / r) * 100}%"></i></div>
      <div class="t">${cv(d.hi)}° <em>${cv(d.lo)}°</em></div>
    </div>`).join("");
}

// Read "KEY=value" lines
function parseEnv(text) {
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const s = line.trim();
    if (!s || s.startsWith("#")) continue;
    const eq = s.indexOf("=");
    if (eq < 1) continue;
    env[s.slice(0, eq).trim()] = s.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
  }
  return env;
}

// Collect 
async function loadConfig() {
  const cfg = { ...(window.WEATHER_CONFIG || {}) };
  if (!cfg.OPENWEATHER_API_KEY) {
    for (const file of ["env", ".env"]) {
      try {
        const res = await fetch(file, { cache: "no-store" });
        if (res.ok) return Object.assign(cfg, parseEnv(await res.text()));
      } catch {} // blocked on file:// — fall through to the next source
    }
  }
  return cfg;
}

function showSetup(message = "") {
  $("err").textContent = message;
  if (!$("setup")) return;
  $("setup").hidden = false;
  $("keyInput").focus();
}

async function load(params) {
  $("err").textContent = "";
  setBusy(true);

  try {
    if (!key) throw new Error('Add OPENWEATHER_API_KEY to the "env" file.');

    
    const query = new URLSearchParams({ units: "metric", appid: key });
    if (params.city) query.set("q", params.city);
    else { query.set("lat", params.lat); query.set("lon", params.lon); }

    const [cur, fc] = await Promise.all([
      fetch(`${API}/weather?${query}`),
      fetch(`${API}/forecast?${query}`),
    ]);
    const json = await cur.json();

    if (!cur.ok) {
      if (cur.status === 401) {
        if (!data) $("city").textContent = "—";
        return showSetup("That API key was rejected — paste a valid one.");
      }
      throw new Error(
        cur.status === 404 ? "City not found — check the spelling."
          : cur.status === 429 ? "Too many requests — wait a minute and try again."
            : json.message || "Weather service error"
      );
    }

    if (!fc.ok) throw new Error("Forecast unavailable — try again in a minute.");
    data = { current: json, forecast: await fc.json() };
    store.set("lastCity", json.name);
    render();
  } catch (e) {
    if (!data) $("city").textContent = "—";
    const offline = ["Failed to fetch", "Load failed", "NetworkError when attempting to fetch resource."].includes(e.message);
    $("err").textContent = offline
      ? (onFile
        ? `This browser blocks API calls from a file:// page — ${SERVE}, or open it in Chrome.`
        : "Cannot reach OpenWeather. Check your internet connection.")
      : e.message;
  } finally {
    setBusy(false);
  }
}

const q = $("q");
q.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  const city = e.target.value.trim();
  if (city.length < 2) {
    $("err").textContent = "Type at least 2 characters to search a city.";
    return;
  }
  load({ city });
});

$("unit").onclick = () => {
  fahrenheit = !fahrenheit;
  store.set("units", fahrenheit ? "imperial" : "metric");
  render();
};


const onFile = location.protocol === "file:";
const SERVE = 'run "python3 -m http.server" in this folder and open http://localhost:8000';

function setBusy(isBusy) {
  document.body.classList.toggle("busy", isBusy);
  $("loc").disabled = isBusy;
  $("unit").disabled = isBusy;
  q.disabled = isBusy;
}

$("loc").onclick = () => {
  if (document.body.classList.contains("busy")) return;
  if (!navigator.geolocation) return ($("err").textContent = "Geolocation is not supported in this browser — search a city instead.");
  if (onFile) return ($("err").textContent = `Location needs a local server — ${SERVE}.`);
  $("err").textContent = "Finding your location…";
  navigator.geolocation.getCurrentPosition(
    (p) => load({ lat: p.coords.latitude, lon: p.coords.longitude }),
    (e) => ($("err").textContent = e.code === 1
      ? "Location permission denied — allow it for this page, or search a city."
      : e.code === 3
        ? "Location timed out — try again or search a city."
        : "Location unavailable — search a city instead."),
    { timeout: 10000, maximumAge: 300000 }
  );
};

$("setup")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = $("keyInput").value.trim();
  if (!value) return;
  key = value;
  store.set("owmKey", value);
  $("setup").hidden = true;
  $("keyInput").value = "";
  $("err").textContent = "";
  load({ city: store.get("lastCity") || "Colombo" });
});

(async () => {
  const cfg = await loadConfig();
  key = cfg.OPENWEATHER_API_KEY || store.get("owmKey") || "";
  fahrenheit = (cfg.DEFAULT_UNITS || store.get("units")) === "imperial";
  $("unit").textContent = fahrenheit ? "°F" : "°C";

  if (!key) {
    $("city").textContent = "—";
    return showSetup("Add your OpenWeather API key to get started.");
  }

  await load({ city: store.get("lastCity") || cfg.DEFAULT_CITY || "Colombo" });
})();
