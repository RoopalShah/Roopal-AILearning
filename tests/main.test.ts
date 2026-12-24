// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import page from '../index.html?raw'
import { savePlace } from '../src/storage'
import { jsonResponse, makeForecast } from './fixture'

type Answer = (response: Response) => void

let forecasts: Answer[]
let found: PositionCallback
let failed: PositionErrorCallback

beforeEach(async () => {
  localStorage.clear()
  savePlace({ name: 'Paris', latitude: 48.85, longitude: 2.35 })
  forecasts = []
  vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => forecasts.push(resolve)))
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition(onFound: PositionCallback, onFailed: PositionErrorCallback) {
        found = onFound
        failed = onFailed
      },
    },
  })
  document.body.innerHTML = new DOMParser().parseFromString(page, 'text/html').body.innerHTML
  vi.resetModules()
  await import('../src/main')
})

afterEach(() => vi.unstubAllGlobals())

const text = (selector: string) => document.querySelector(selector)!.textContent
const locate = () => document.querySelector<HTMLButtonElement>('#locate')!
const forecastShown = () =>
  vi.waitFor(() => expect(document.querySelector<HTMLElement>('#forecast')!.hidden).toBe(false))

function deny(): void {
  failed({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError)
}

test('a denied location stays on screen when a loading forecast arrives', async () => {
  locate().click()
  deny()
  forecasts[0]!(jsonResponse(makeForecast()))
  await forecastShown()
  expect(text('main')).toContain('Location access is turned off')
  expect(locate().disabled).toBe(false)
})

test('a running location lookup stays on screen when a loading forecast arrives', async () => {
  locate().click()
  forecasts[0]!(jsonResponse(makeForecast()))
  await forecastShown()
  expect(text('main')).toContain('Finding your location…')

  found({ coords: { latitude: 19.07, longitude: 72.88 } } as GeolocationPosition)
  expect(text('main')).not.toContain('Finding your location…')
  forecasts[1]!(jsonResponse(makeForecast()))
  await vi.waitFor(() => expect(text('h2')).toBe('My location'))
})

test('an unexpected answer shows a plain message, not the internal error', async () => {
  forecasts[0]!(jsonResponse({}))
  await vi.waitFor(() => expect(text('#status')).toContain('Could not load the weather.'))
  expect(text('#status')).not.toContain('undefined')
})
