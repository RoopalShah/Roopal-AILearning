// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import page from '../index.html?raw'
import { loadPlace, savePlace } from '../src/storage'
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

const sampleButton = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('#samples button')].find(
    (button) => button.textContent === name,
  )!

test('sample weather works after a failure, is labelled, and not remembered', async () => {
  forecasts[0]!(jsonResponse({}, 500))
  await vi.waitFor(() => expect(text('#status')).toContain('not working'))

  sampleButton('London').click()
  await forecastShown()
  expect(text('h2')).toBe('London')
  expect(text('#status')).toContain('sample data, not real weather')
  expect(forecasts).toHaveLength(1)

  document.querySelector<HTMLInputElement>('input[value=imperial]')!.click()
  expect(text('#current')).toContain('mph')
  expect(forecasts).toHaveLength(1)
  expect(loadPlace()?.name).toBe('Paris')
})

test('a real place replaces the sample and its label', async () => {
  sampleButton('Mumbai').click()
  // The forecast that was loading must not replace the sample.
  forecasts[0]!(jsonResponse(makeForecast()))
  await new Promise((resolve) => setTimeout(resolve))
  expect(text('h2')).toBe('Mumbai')

  locate().click()
  found({ coords: { latitude: 1, longitude: 2 } } as GeolocationPosition)
  forecasts[1]!(jsonResponse(makeForecast()))
  await vi.waitFor(() => expect(text('h2')).toBe('My location'))
  expect(text('#status')).toBe('')
})
