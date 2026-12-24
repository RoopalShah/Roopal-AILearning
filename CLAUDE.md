# Weather App

An interactive web app: the user enters a location and sees its current weather and forecast.

The app is built. Keep this file in step with the code.

## What it does

1. **Search.** A text box that suggests matching places as the user types. Each suggestion shows city, region and country, so that Paris, France and Paris, Texas can be told apart.
2. **Current weather.** Place name, local time, temperature, feels-like temperature, conditions with an icon, humidity, wind and precipitation.
3. **Hourly forecast.** The next 24 hours, starting from the current hour at that location.
4. **Daily forecast.** 7 days, each with high, low, conditions and chance of rain.
5. **Units.** A toggle between metric (°C, km/h, mm) and imperial (°F, mph, inch).
6. **Use my location.** A button that uses browser geolocation. Ask for permission only when it is clicked.
7. **Remember.** Reopen with the last location and units, kept in `localStorage`.
8. **Sample data.** Buttons for a few cities with made-up weather, for trying the app without the live service. Sample weather is always labelled as not real and is never saved as the last location.

Out of scope unless asked: accounts, a backend, maps, weather alerts, notifications.

## Stack

- Vite and TypeScript (strict mode), with plain DOM code and CSS. No UI framework.
- Vitest for tests.
- Node 22.12 or newer, npm.
- No backend. The browser calls the weather API directly.

Ask before adding a runtime dependency.

## Commands

```
npm install        # once, after cloning
npm run dev        # local dev server
npm run build      # type check, then production build
npm test           # run the tests once
npm run typecheck  # tsc --noEmit
```

## Layout

```
index.html
src/
  main.ts          # wires the UI to the data
  api.ts           # the only file that calls Open-Meteo
  weatherCodes.ts  # weather code -> label and icon
  format.ts        # times, days and numbers as text
  sample.ts        # made-up weather for the sample cities
  storage.ts       # localStorage reads and writes
  ui/              # one file per section: search, current, hourly, daily (dom.ts has shared helpers)
  style.css
tests/             # data.test.ts, ui.test.ts and main.test.ts (jsdom), fixture.ts (sample forecast)
```

## Weather data: Open-Meteo

No API key is needed. The free tier is for non-commercial use only, up to 10,000 calls a day, and its data is licensed CC BY 4.0, so show a visible "Weather data by Open-Meteo.com" link to https://open-meteo.com/. If the app will carry ads or be sold, stop and raise the licensing first.

**Find a place:** `GET https://geocoding-api.open-meteo.com/v1/search`

- Parameters: `name`, `count` (default 10, max 100), `language`.
- One character returns nothing, two match exact names only, three or more match prefixes. Start searching at two characters.
- Empty fields are omitted, so treat `admin1` and `country` as optional. Treat a missing `results` the same as an empty list.

**Get the weather:** `GET https://api.open-meteo.com/v1/forecast`

- `latitude`, `longitude`, `timezone=auto`, `forecast_days=7`
- `current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day`
- `hourly=temperature_2m,precipitation_probability,weather_code,is_day`
- `daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset`
- Imperial: `temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch`

Docs: https://open-meteo.com/en/docs and https://open-meteo.com/en/docs/geocoding-api

Things that are easy to get wrong:

- With `timezone=auto`, times are local to the searched place and carry no offset (`2026-01-31T14:00`). `new Date()` would read them in the viewer's time zone. Take "now" from `current.time`, and format the strings without shifting them.
- Hourly data starts at midnight, not at the current hour. Find the current hour first, then take 24 entries.
- `hourly` and `daily` are parallel arrays matched by index, not lists of objects.
- `weather_code` is a WMO code. Give unknown codes a neutral label and icon instead of failing.
- Invalid requests return HTTP 400 with `{"error": true, "reason": "..."}`.
- Going over the call limit returns HTTP 429 in the same shape. Limits count per IP address, so a shared network can hit them early. Show the reason, which says when to try again.
- Geolocation gives coordinates without a place name, and Open-Meteo's place search works only by name. Label that result "My location".
- Geolocation works only on HTTPS or localhost.

## Behaviour

- Wait about 300 ms after typing stops before searching, and cancel the previous request so that an old response cannot replace a newer one.
- Every request has a loading, an error and an empty state. Errors say what happened in plain words and offer a retry. Only a `WeatherError` message may be shown as it is; anything else gets a fixed text.
- Location messages and forecast messages have separate status elements, so that neither clears the other.
- If location permission is denied, say so and leave search working.
- Insert API and user text with `textContent`, never `innerHTML`.
- The search and its suggestions work by keyboard alone (arrows, Enter, Escape). Inputs have labels, and icons have text alternatives.
- The layout works from 360 px wide up to desktop.

## Testing

- The tests run in New York time (set in `vite.config.ts`) so that time zone mistakes show up.
- Mock `fetch`. Tests must not call the real API.
- Cover at least: weather code lookup including unknown codes, picking the next 24 hours, formatting times for a place in another time zone, unit parameters, no search results, and a failed request.
- Before calling a change done, run `npm test` and `npm run build`, then search for a real place in the browser.
