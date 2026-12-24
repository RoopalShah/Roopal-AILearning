// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Place } from '../src/api'
import { loadPlace, loadUnits, savePlace, saveUnits } from '../src/storage'
import { renderDaily } from '../src/ui/daily'
import { renderHourly } from '../src/ui/hourly'
import { createSearch } from '../src/ui/search'
import { jsonResponse, makeForecast } from './fixture'

const PLACES: Place[] = [
  { name: 'Paris', latitude: 48.85, longitude: 2.35, admin1: 'Île-de-France', country: 'France' },
  { name: 'Paris', latitude: 33.66, longitude: -95.56, admin1: 'Texas', country: 'United States' },
]

let picked: Place[]
let input: HTMLInputElement

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  picked = []
  document.body.innerHTML = '<div id="search"></div>'
  createSearch(document.getElementById('search')!, (place) => picked.push(place))
  input = document.querySelector('input')!
  input.focus()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function type(text: string): void {
  input.value = text
  input.dispatchEvent(new Event('input'))
}

function press(key: string): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key }))
}

const options = () => [...document.querySelectorAll('[role=option]')].map((o) => o.textContent)

test('waits for typing to stop, then searches once', async () => {
  const fetch = vi.fn(async () => jsonResponse({ results: PLACES }))
  vi.stubGlobal('fetch', fetch)
  type('Pa')
  await vi.advanceTimersByTimeAsync(200)
  type('Par')
  await vi.advanceTimersByTimeAsync(200)
  expect(fetch).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(100)
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(options()).toEqual(['Paris Île-de-France, France', 'Paris Texas, United States'])
})

test('one character does not search', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  type('P')
  await vi.advanceTimersByTimeAsync(1000)
  expect(fetch).not.toHaveBeenCalled()
})

test('arrow keys and Enter pick a suggestion, Escape closes the list', async () => {
  vi.stubGlobal('fetch', async () => jsonResponse({ results: PLACES }))
  type('Paris')
  await vi.advanceTimersByTimeAsync(300)
  press('Escape')
  expect(input.getAttribute('aria-expanded')).toBe('false')
  press('ArrowDown')
  press('ArrowDown')
  expect(input.getAttribute('aria-activedescendant')).toBe('place-option-1')
  press('Enter')
  expect(picked.map((p) => p.admin1)).toEqual(['Texas'])
  expect(options()).toEqual([])
})

test('a slow old answer does not replace a newer one', async () => {
  const answers: ((r: Response) => void)[] = []
  vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => answers.push(resolve)))
  type('Par')
  await vi.advanceTimersByTimeAsync(300)
  type('Paris')
  await vi.advanceTimersByTimeAsync(300)
  answers[1]!(jsonResponse({ results: [PLACES[1]] }))
  await vi.advanceTimersByTimeAsync(0)
  answers[0]!(jsonResponse({ results: PLACES }))
  await vi.advanceTimersByTimeAsync(0)
  expect(options()).toEqual(['Paris Texas, United States'])
})

test('results that arrive after leaving the search box wait for its return', async () => {
  vi.stubGlobal('fetch', async () => jsonResponse({ results: PLACES }))
  type('Paris')
  input.blur()
  await vi.advanceTimersByTimeAsync(300)
  expect(input.getAttribute('aria-expanded')).toBe('false')
  input.focus()
  expect(input.getAttribute('aria-expanded')).toBe('true')
})

test('an unexpected answer shows a plain message, not the internal error', async () => {
  vi.stubGlobal('fetch', async () => jsonResponse({ results: 5 }))
  type('Paris')
  await vi.advanceTimersByTimeAsync(300)
  expect(document.querySelector('.error')!.textContent).toBe('The search failed.')
})

test('says when nothing matches, and offers a retry after a failure', async () => {
  vi.stubGlobal('fetch', async () => jsonResponse({}))
  type('zzzz')
  await vi.advanceTimersByTimeAsync(300)
  expect(document.body.textContent).toContain('No places found for “zzzz”.')

  vi.stubGlobal('fetch', async () => {
    throw new TypeError('Failed to fetch')
  })
  type('Paris')
  await vi.advanceTimersByTimeAsync(300)
  expect(document.body.textContent).toContain('Check your connection')

  vi.stubGlobal('fetch', async () => jsonResponse({ results: PLACES }))
  document.querySelector<HTMLButtonElement>('.retry')!.click()
  await vi.advanceTimersByTimeAsync(0)
  expect(options()).toHaveLength(2)
})

test('place names are shown as text, not HTML', async () => {
  const name = '<img src=x>'
  vi.stubGlobal('fetch', async () => jsonResponse({ results: [{ ...PLACES[0], name }] }))
  type('img')
  await vi.advanceTimersByTimeAsync(300)
  expect(document.querySelector('img')).toBeNull()
  expect(options()[0]).toContain(name)
})

test('shows 24 hours starting at the current hour', () => {
  const view = document.createElement('section')
  renderHourly(view, makeForecast())
  const temperatures = [...view.querySelectorAll('strong')].map((s) => s.textContent)
  expect(temperatures).toHaveLength(24)
  expect(temperatures[0]).toBe('14°')
  expect(temperatures[23]).toBe('37°')
})

test('shows 7 days, with a dash for a missing chance of rain', () => {
  const view = document.createElement('section')
  renderDaily(view, makeForecast())
  const days = [...view.querySelectorAll('li')]
  expect(days).toHaveLength(7)
  expect(days[0]!.textContent).toContain('Today')
  expect(days[1]!.querySelector('.rain')!.textContent).toContain('–')
})

test('remembers place and units, and ignores damaged data', () => {
  expect(loadPlace()).toBeNull()
  expect(loadUnits()).toBe('metric')
  savePlace(PLACES[0]!)
  saveUnits('imperial')
  expect(loadPlace()).toEqual(PLACES[0])
  expect(loadUnits()).toBe('imperial')
  localStorage.setItem('weather.place', '{broken')
  expect(loadPlace()).toBeNull()
})
