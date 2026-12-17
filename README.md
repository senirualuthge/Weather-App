# Weather App

A simple weather app built with plain HTML, CSS, and JavaScript using the OpenWeather API.

## Features

- Search current weather by city
- Use browser geolocation ("My location")
- Current temperature, condition, humidity, wind, and feels-like
- Next-hours and 5-day forecast
- °C / °F toggle
- Remembers last searched city and unit preference in `localStorage`

## Setup

1. Get a free OpenWeather API key: https://home.openweathermap.org/api_keys
2. Create an `env` file in the project root (you can copy from `.env` if present) with:

   ```env
   OPENWEATHER_API_KEY=your_openweather_api_key_here
   DEFAULT_CITY=Colombo
   DEFAULT_UNITS=metric
   ```

   Notes:
   - `app.js` also supports `config.js` (`window.WEATHER_CONFIG`) and a saved key in `localStorage`.
   - New OpenWeather keys can take a few minutes to activate.

## Run locally

Because the app fetches local config files and browser APIs behave better over HTTP, run a small static server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000

## Files

- `index.html` – markup
- `style.css` – styles
- `app.js` – app logic and OpenWeather requests
- `icon.svg` – favicon/logo
