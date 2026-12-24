import type { Forecast, Place, Units } from './api'

export interface Sample {
  place: Place
  forecast(units: Units, today?: Date): Forecast
}

interface Climate {
  /** Local time shown on the clock, as HH:MM. */
  clock: string
  sunrise: string
  sunset: string
  /** One entry a day for 7 days, in °C. */
  days: { code: number; high: number; low: number; rain: number }[]
  feelsLike: number
  humidity: number
  /** km/h */
  wind: number
  /** mm */
  precipitation: number
}

const pad = (n: number) => String(n).padStart(2, '0')

function buildForecast(climate: Climate, units: Units, today: Date): Forecast {
  const imperial = units === 'imperial'
  const degrees = (celsius: number) => (imperial ? (celsius * 9) / 5 + 32 : celsius)
  const { days, clock, sunrise, sunset } = climate

  // The dates start today, so that the day names make sense whenever it is opened.
  const dates = days.map((_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  })
  const isDay = (time: string) => (time >= sunrise && time < sunset ? 1 : 0)
  // Coldest at 03:00 and warmest at 15:00.
  const temperature = (day: Climate['days'][number], hour: number) =>
    (day.high + day.low) / 2 - ((day.high - day.low) / 2) * Math.cos(((hour - 3) / 12) * Math.PI)

  const hours = days.flatMap((day, i) =>
    Array.from({ length: 24 }, (_, hour) => ({
      day,
      time: `${dates[i]}T${pad(hour)}:00`,
      temperature: degrees(temperature(day, hour)),
      isDay: isDay(`${pad(hour)}:00`),
    })),
  )
  const now = hours[Number(clock.slice(0, 2))]!

  return {
    current: {
      time: `${dates[0]}T${clock}`,
      temperature_2m: now.temperature,
      apparent_temperature: degrees(climate.feelsLike),
      relative_humidity_2m: climate.humidity,
      precipitation: imperial
        ? Number((climate.precipitation / 25.4).toFixed(2))
        : climate.precipitation,
      weather_code: now.day.code,
      wind_speed_10m: imperial ? climate.wind / 1.609344 : climate.wind,
      is_day: isDay(clock),
    },
    hourly: {
      time: hours.map((h) => h.time),
      temperature_2m: hours.map((h) => h.temperature),
      precipitation_probability: hours.map((h) => h.day.rain),
      weather_code: hours.map((h) => h.day.code),
      is_day: hours.map((h) => h.isDay),
    },
    daily: {
      time: dates,
      weather_code: days.map((d) => d.code),
      temperature_2m_max: days.map((d) => degrees(d.high)),
      temperature_2m_min: days.map((d) => degrees(d.low)),
      precipitation_probability_max: days.map((d) => d.rain),
      sunrise: dates.map((date) => `${date}T${sunrise}`),
      sunset: dates.map((date) => `${date}T${sunset}`),
    },
  }
}

function sample(place: Place, climate: Climate): Sample {
  return {
    place,
    forecast: (units, today = new Date()) => buildForecast(climate, units, today),
  }
}

/** Made-up weather for trying the app without the live service. */
export const SAMPLES: Sample[] = [
  sample(
    { name: 'Vadodara', latitude: 22.31, longitude: 73.18, admin1: 'Gujarat', country: 'India' },
    {
      clock: '16:30',
      sunrise: '07:13',
      sunset: '18:02',
      feelsLike: 28,
      humidity: 38,
      wind: 9,
      precipitation: 0,
      days: [
        { code: 1, high: 29, low: 14, rain: 0 },
        { code: 0, high: 29, low: 13, rain: 0 },
        { code: 0, high: 28, low: 12, rain: 0 },
        { code: 2, high: 28, low: 14, rain: 5 },
        { code: 45, high: 27, low: 13, rain: 5 },
        { code: 1, high: 28, low: 13, rain: 0 },
        { code: 0, high: 30, low: 14, rain: 0 },
      ],
    },
  ),
  sample(
    { name: 'Mumbai', latitude: 19.07, longitude: 72.88, admin1: 'Maharashtra', country: 'India' },
    {
      clock: '14:15',
      sunrise: '07:08',
      sunset: '18:07',
      feelsLike: 34,
      humidity: 48,
      wind: 12,
      precipitation: 0,
      days: [
        { code: 0, high: 32, low: 21, rain: 0 },
        { code: 1, high: 32, low: 21, rain: 0 },
        { code: 2, high: 31, low: 22, rain: 5 },
        { code: 45, high: 30, low: 20, rain: 5 },
        { code: 1, high: 31, low: 20, rain: 0 },
        { code: 0, high: 33, low: 21, rain: 0 },
        { code: 2, high: 32, low: 22, rain: 10 },
      ],
    },
  ),
  sample(
    {
      name: 'London',
      latitude: 51.51,
      longitude: -0.13,
      admin1: 'England',
      country: 'United Kingdom',
    },
    {
      clock: '10:30',
      sunrise: '08:05',
      sunset: '15:56',
      feelsLike: 4,
      humidity: 88,
      wind: 24,
      precipitation: 1.2,
      days: [
        { code: 63, high: 9, low: 5, rain: 90 },
        { code: 80, high: 10, low: 6, rain: 70 },
        { code: 3, high: 8, low: 4, rain: 25 },
        { code: 95, high: 11, low: 6, rain: 85 },
        { code: 61, high: 9, low: 5, rain: 65 },
        { code: 2, high: 7, low: 2, rain: 15 },
        { code: 45, high: 6, low: 1, rain: 10 },
      ],
    },
  ),
  sample(
    { name: 'Reykjavík', latitude: 64.15, longitude: -21.94, country: 'Iceland' },
    {
      clock: '21:45',
      sunrise: '11:20',
      sunset: '15:35',
      feelsLike: -11,
      humidity: 79,
      wind: 18,
      precipitation: 0.4,
      days: [
        { code: 73, high: -3, low: -8, rain: 80 },
        { code: 75, high: -2, low: -7, rain: 95 },
        { code: 85, high: -4, low: -9, rain: 60 },
        { code: 0, high: -8, low: -14, rain: 0 },
        { code: 1, high: -9, low: -15, rain: 5 },
        { code: 3, high: -5, low: -11, rain: 30 },
        { code: 71, high: -3, low: -8, rain: 55 },
      ],
    },
  ),
]
