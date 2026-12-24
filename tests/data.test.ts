import { afterEach, expect, test, vi } from 'vitest'
import { forecastUrl, getForecast, searchPlaces } from '../src/api'
import { currentHourIndex, formatDay, formatDegrees, formatPercent, formatTime } from '../src/format'
import { SAMPLES } from '../src/sample'
import { describeCode } from '../src/weatherCodes'
import { jsonResponse, makeForecast } from './fixture'

const PARIS = { name: 'Paris', latitude: 48.85, longitude: 2.35 }

afterEach(() => vi.unstubAllGlobals())

test('describes known codes, by day and by night', () => {
  expect(describeCode(0)).toEqual({ label: 'Clear sky', icon: '☀️' })
  expect(describeCode(0, false).icon).toBe('🌙')
  expect(describeCode(65, false).label).toBe('Heavy rain')
})

test('unknown and missing codes get a neutral description', () => {
  expect(describeCode(42).label).toBe('Conditions unknown')
  expect(describeCode(null).label).toBe('Conditions unknown')
})

test('finds the hour that contains the current time', () => {
  const { hourly, current } = makeForecast()
  expect(hourly.time[currentHourIndex(hourly.time, current.time)]).toBe('2026-01-29T14:00')
  expect(currentHourIndex(hourly.time, '2026-01-29T00:00')).toBe(0)
})

test("times are not shifted by the viewer's time zone", () => {
  // vite.config.ts runs the tests in New York time.
  expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(300)
  expect(formatTime('2026-01-31T14:00', 'en-US')).toMatch(/^2:00\sPM$/)
  expect(formatDay('2026-01-31', 'en-US')).toBe('Saturday')
})

test('formats numbers, including missing ones', () => {
  expect(formatDegrees(20.6)).toBe('21°')
  expect(formatDegrees(-0.3)).toBe('0°')
  expect(formatDegrees(null)).toBe('–')
  expect(formatPercent(null)).toBe('–')
})

test('asks for the chosen units', () => {
  const metric = new URL(forecastUrl(PARIS, 'metric')).searchParams
  expect(metric.get('timezone')).toBe('auto')
  expect(metric.has('temperature_unit')).toBe(false)

  const imperial = new URL(forecastUrl(PARIS, 'imperial')).searchParams
  expect(imperial.get('temperature_unit')).toBe('fahrenheit')
  expect(imperial.get('wind_speed_unit')).toBe('mph')
  expect(imperial.get('precipitation_unit')).toBe('inch')
})

test('a search without results gives an empty list', async () => {
  vi.stubGlobal('fetch', async () => jsonResponse({ generationtime_ms: 0.1 }))
  expect(await searchPlaces('zzzzqq')).toEqual([])
})

test('failed requests give a readable message', async () => {
  vi.stubGlobal('fetch', async () => jsonResponse({ error: true, reason: 'Bad latitude.' }, 400))
  await expect(getForecast(PARIS, 'metric')).rejects.toThrow('Bad latitude.')

  const reason = 'Daily API request limit exceeded. Please try again tomorrow.'
  vi.stubGlobal('fetch', async () => jsonResponse({ error: true, reason }, 429))
  await expect(getForecast(PARIS, 'metric')).rejects.toThrow(reason)

  vi.stubGlobal('fetch', async () => new Response('<h1>Bad gateway</h1>', { status: 502 }))
  await expect(getForecast(PARIS, 'metric')).rejects.toThrow('not working right now')

  vi.stubGlobal('fetch', async () => {
    throw new TypeError('Failed to fetch')
  })
  await expect(getForecast(PARIS, 'metric')).rejects.toThrow('Check your connection')
})

test('samples are complete, start today and follow the units', () => {
  const today = new Date(2026, 11, 28)
  for (const { forecast } of SAMPLES) {
    const metric = forecast('metric', today)
    const imperial = forecast('imperial', today)
    expect(metric.daily.time).toHaveLength(7)
    expect(metric.daily.time[0]).toBe('2026-12-28')
    expect(metric.daily.time[6]).toBe('2027-01-03')
    expect(metric.hourly.time).toHaveLength(168)
    for (const code of metric.daily.weather_code) {
      expect(describeCode(code).label).not.toBe('Conditions unknown')
    }
    expect(imperial.current.temperature_2m).toBeCloseTo(metric.current.temperature_2m * 1.8 + 32)
  }
})
