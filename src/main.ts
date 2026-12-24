import './style.css'
import { getForecast, WeatherError, type Place, type Units } from './api'
import { loadPlace, loadUnits, savePlace, saveUnits } from './storage'
import { renderCurrent } from './ui/current'
import { renderDaily } from './ui/daily'
import { showError } from './ui/dom'
import { renderHourly } from './ui/hourly'
import { createSearch } from './ui/search'

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing #${id}`)
  return node as T
}

const status = byId('status')
// Separate from the forecast's status, so that neither clears the other's message.
const locationStatus = byId('location-status')
const forecastView = byId('forecast')
const locateButton = byId<HTMLButtonElement>('locate')

let place: Place | null = loadPlace()
let units: Units = loadUnits()
let request: AbortController | undefined
// Goes up on every choice of place, so a slow location lookup can't undo a newer one.
let choice = 0

async function refresh(): Promise<void> {
  if (!place) return
  request?.abort()
  const { signal } = (request = new AbortController())
  const shown = { place, units }

  status.textContent = `Loading weather for ${shown.place.name}…`
  forecastView.classList.add('stale')
  try {
    const forecast = await getForecast(shown.place, shown.units, signal)
    if (signal.aborted) return
    renderCurrent(byId('current'), shown.place, forecast, shown.units)
    renderHourly(byId('hourly'), forecast)
    renderDaily(byId('daily'), forecast)
    document.body.classList.toggle('night', forecast.current.is_day === 0)
    document.title = `${shown.place.name} · Weather`
    forecastView.hidden = false
    status.replaceChildren()
  } catch (error) {
    if (signal.aborted) return
    // Hidden so that another place's weather is not mistaken for this one's.
    forecastView.hidden = true
    showError(
      status,
      error instanceof WeatherError ? error.message : 'Could not load the weather.',
      () => void refresh(),
    )
  } finally {
    if (!signal.aborted) forecastView.classList.remove('stale')
  }
}

function choosePlace(next: Place): void {
  choice++
  locateButton.disabled = false
  locationStatus.replaceChildren()
  place = next
  savePlace(next)
  void refresh()
}

function locate(): void {
  if (!('geolocation' in navigator)) {
    showError(locationStatus, 'This browser cannot share your location. Search for a place instead.')
    return
  }
  const mine = ++choice
  locateButton.disabled = true
  locationStatus.textContent = 'Finding your location…'
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (mine !== choice) return
      choosePlace({
        name: 'My location',
        latitude: coords.latitude,
        longitude: coords.longitude,
      })
    },
    (error) => {
      if (mine !== choice) return
      locateButton.disabled = false
      if (error.code === error.PERMISSION_DENIED) {
        showError(
          locationStatus,
          'Location access is turned off for this page. Search for a place instead.',
        )
      } else {
        showError(locationStatus, 'Could not find your location.', locate)
      }
    },
    { timeout: 15_000, maximumAge: 300_000 },
  )
}

createSearch(byId('search'), choosePlace)
locateButton.addEventListener('click', locate)

for (const radio of byId('units').querySelectorAll('input')) {
  radio.checked = radio.value === units
  radio.addEventListener('change', () => {
    units = radio.value === 'imperial' ? 'imperial' : 'metric'
    saveUnits(units)
    void refresh()
  })
}

if (place) void refresh()
else status.textContent = 'Search for a place to see its weather.'
