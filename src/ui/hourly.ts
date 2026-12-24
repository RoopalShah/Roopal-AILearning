import type { Forecast } from '../api'
import { currentHourIndex, formatDegrees, formatPercent, formatTime } from '../format'
import { describeCode } from '../weatherCodes'
import { conditionIcon, el } from './dom'

const HOURS = 24

export function renderHourly(container: HTMLElement, { current, hourly }: Forecast): void {
  const start = currentHourIndex(hourly.time, current.time)
  const title = el('h3', '', 'Next 24 hours')
  title.id = 'hourly-title'

  const list = el(
    'ol',
    'hours',
    ...hourly.time.slice(start, start + HOURS).map((time, offset) => {
      const i = start + offset
      return el(
        'li',
        '',
        el('span', 'hour', offset === 0 ? 'Now' : formatTime(time)),
        conditionIcon(describeCode(hourly.weather_code[i], hourly.is_day[i] !== 0)),
        el('strong', '', formatDegrees(hourly.temperature_2m[i])),
        rainChance(hourly.precipitation_probability[i]),
      )
    }),
  )
  // Focusable so that the row can be scrolled with the arrow keys.
  list.tabIndex = 0
  list.setAttribute('aria-labelledby', title.id)
  container.replaceChildren(title, list)
}

export function rainChance(value: number | null | undefined): HTMLElement {
  return el(
    'span',
    'rain',
    el('span', 'visually-hidden', 'Chance of rain '),
    formatPercent(value),
  )
}
