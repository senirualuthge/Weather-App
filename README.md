# Weather App

A small weather app built with plain HTML, CSS and JavaScript. No Node, no npm, no build step — just open `index.html` or drop the folder on any static host.

## Features

- Current conditions: temperature, condition, humidity, wind, feels-like
- Next-hours breakdown and a 5-day forecast
- City search
- 📍 Use my location (browser geolocation)
- °C / °F toggle
- Responsive layout with an animated icon

## Getting started

1. Get a free API key from [OpenWeatherMap](https://openweathermap.org/api).
2. Pick one of these ways to give the app the key:
   - **`config.js`** — create the file (it is gitignored):

     ```js
     window.WEATHER_CONFIG = {
       OPENWEATHER_API_KEY: "your_key_here",
       DEFAULT_CITY: "Colombo",
       DEFAULT_UNITS: "metric",
     };
     ```

     This works even when opening `index.html` straight from disk.
   - **`env` / `.env`** — a plain `KEY=value` file, used when the app is served over http.
   - **Paste it in the app** — the setup panel stores it in `localStorage`.

## Running

Open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Project layout

| File | Purpose |
| --- | --- |
| `index.html` | Markup and page structure |
| `style.css` | All styling |
| `app.js` | Fetching, config loading, rendering |
| `icon.svg` | Favicon |
| `config.js` | Local settings (gitignored) |

## License

MIT
