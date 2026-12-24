export interface Condition {
  label: string
  icon: string
}

/** WMO weather codes: label, daytime icon and, where it differs, night icon. */
const CODES: Record<number, [label: string, day: string, night?: string]> = {
  0: ['Clear sky', '☀️', '🌙'],
  1: ['Mainly clear', '🌤️', '🌙'],
  2: ['Partly cloudy', '⛅', '☁️'],
  3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Freezing fog', '🌫️'],
  51: ['Light drizzle', '🌦️', '🌧️'],
  53: ['Drizzle', '🌦️', '🌧️'],
  55: ['Heavy drizzle', '🌧️'],
  56: ['Light freezing drizzle', '🌧️'],
  57: ['Heavy freezing drizzle', '🌧️'],
  61: ['Light rain', '🌧️'],
  63: ['Rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  66: ['Light freezing rain', '🌧️'],
  67: ['Heavy freezing rain', '🌧️'],
  71: ['Light snow', '🌨️'],
  73: ['Snow', '🌨️'],
  75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '🌨️'],
  80: ['Light showers', '🌦️', '🌧️'],
  81: ['Showers', '🌧️'],
  82: ['Violent showers', '🌧️'],
  85: ['Light snow showers', '🌨️'],
  86: ['Heavy snow showers', '❄️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm with light hail', '⛈️'],
  97: ['Heavy thunderstorm', '⛈️'],
  99: ['Thunderstorm with heavy hail', '⛈️'],
}

export function describeCode(code: number | null | undefined, isDay = true): Condition {
  const entry = code == null ? undefined : CODES[code]
  if (!entry) return { label: 'Conditions unknown', icon: '❔' }
  const [label, day, night = day] = entry
  return { label, icon: isDay ? day : night }
}
