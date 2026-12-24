import type { Forecast } from '../src/api'

const DATES = Array.from({ length: 7 }, (_, i) => `2026-01-${String(29 + i)}`).map((date, i) =>
  i < 3 ? date : `2026-02-0${i - 2}`,
)

/** Seven days from Thursday 29 January 2026, with the clock at 14:15. */
export function makeForecast(): Forecast {
  const hours = DATES.flatMap((date) =>
    Array.from({ length: 24 }, (_, h) => `${date}T${String(h).padStart(2, '0')}:00`),
  )
  return {
    current: {
      time: '2026-01-29T14:15',
      temperature_2m: 20.6,
      apparent_temperature: 19.2,
      relative_humidity_2m: 55,
      precipitation: 0.3,
      weather_code: 2,
      wind_speed_10m: 12.4,
      is_day: 1,
    },
    hourly: {
      time: hours,
      temperature_2m: hours.map((_, i) => i),
      precipitation_probability: hours.map(() => 30),
      weather_code: hours.map(() => 61),
      is_day: hours.map((time) => (time.slice(11, 13) >= '07' && time.slice(11, 13) < '19' ? 1 : 0)),
    },
    daily: {
      time: DATES,
      weather_code: DATES.map(() => 3),
      temperature_2m_max: DATES.map((_, i) => 20 + i),
      temperature_2m_min: DATES.map((_, i) => 10 + i),
      precipitation_probability_max: [40, null, 0, 10, 20, 30, 100],
      sunrise: DATES.map((date) => `${date}T07:05`),
      sunset: DATES.map((date) => `${date}T18:40`),
    },
  }
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}
