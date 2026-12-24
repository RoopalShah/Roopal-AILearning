import type { Place, Units } from './api'

const PLACE_KEY = 'weather.place'
const UNITS_KEY = 'weather.units'

// Storage can be blocked or full. The app works without it, so failures are ignored.
function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Not remembered this time.
  }
}

export function loadPlace(): Place | null {
  const place = read(PLACE_KEY) as Partial<Place> | null
  return typeof place?.name === 'string' &&
    typeof place.latitude === 'number' &&
    typeof place.longitude === 'number'
    ? (place as Place)
    : null
}

export function savePlace(place: Place): void {
  write(PLACE_KEY, place)
}

export function loadUnits(): Units {
  return read(UNITS_KEY) === 'imperial' ? 'imperial' : 'metric'
}

export function saveUnits(units: Units): void {
  write(UNITS_KEY, units)
}
