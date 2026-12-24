export type Units = 'metric' | 'imperial'

export interface Place {
  name: string
  latitude: number
  longitude: number
  admin1?: string
  country?: string
}

export interface Forecast {
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    precipitation: number
    weather_code: number
    wind_speed_10m: number
    is_day: number
  }
  hourly: {
    time: string[]
    temperature_2m: (number | null)[]
    precipitation_probability: (number | null)[]
    weather_code: (number | null)[]
    is_day: (number | null)[]
  }
  daily: {
    time: string[]
    weather_code: (number | null)[]
    temperature_2m_max: (number | null)[]
    temperature_2m_min: (number | null)[]
    precipitation_probability_max: (number | null)[]
    sunrise: string[]
    sunset: string[]
  }
}

/** An error whose message can be shown to the user as it is. */
export class WeatherError extends Error {}

const SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(url, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new WeatherError('Could not reach the weather service. Check your connection.')
  }
  const body: unknown = await response.json().catch((error: unknown) => {
    if (signal?.aborted) throw error
    return null
  })
  if (!response.ok || body === null) {
    const reason = (body as { reason?: unknown } | null)?.reason
    if (response.status === 429) {
      // The reason says which limit was hit and when to try again.
      throw new WeatherError(
        typeof reason === 'string' ? reason : 'Too many weather requests. Try again later.',
      )
    }
    throw new WeatherError(
      typeof reason === 'string'
        ? `The weather service refused the request: ${reason}`
        : 'The weather service is not working right now.',
    )
  }
  return body
}

export async function searchPlaces(name: string, signal?: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ name, count: '8', language: 'en' })
  const body = (await getJson(`${SEARCH_URL}?${params}`, signal)) as { results?: Place[] }
  // Open-Meteo leaves `results` out when nothing matches.
  return (body.results ?? []).map(({ name, latitude, longitude, admin1, country }) => ({
    name,
    latitude,
    longitude,
    admin1,
    country,
  }))
}

export function forecastUrl(place: Place, units: Units): string {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    timezone: 'auto',
    forecast_days: '7',
    current:
      'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day',
    hourly: 'temperature_2m,precipitation_probability,weather_code,is_day',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
  })
  if (units === 'imperial') {
    params.set('temperature_unit', 'fahrenheit')
    params.set('wind_speed_unit', 'mph')
    params.set('precipitation_unit', 'inch')
  }
  return `${FORECAST_URL}?${params}`
}

export async function getForecast(
  place: Place,
  units: Units,
  signal?: AbortSignal,
): Promise<Forecast> {
  return (await getJson(forecastUrl(place, units), signal)) as Forecast
}
