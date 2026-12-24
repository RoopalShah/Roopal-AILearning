import type { Forecast } from '../api'
import { formatDay, formatDegrees } from '../format'
import { describeCode } from '../weatherCodes'
import { conditionIcon, el } from './dom'
import { rainChance } from './hourly'

export function renderDaily(container: HTMLElement, { daily }: Forecast): void {
  const title = el('h3', '', '7-day forecast')
  title.id = 'daily-title'

  const days = daily.time.map((date, i) => {
    const condition = describeCode(daily.weather_code[i])
    const icon = conditionIcon(condition)
    icon.setAttribute('aria-hidden', 'true')
    return el(
      'li',
      '',
      el('span', 'day', i === 0 ? 'Today' : formatDay(date)),
      icon,
      el('span', 'condition', condition.label),
      rainChance(daily.precipitation_probability_max[i]),
      el(
        'span',
        'range',
        el('span', 'visually-hidden', 'High '),
        el('strong', '', formatDegrees(daily.temperature_2m_max[i])),
        el('span', 'visually-hidden', ' Low '),
        el('span', 'low', formatDegrees(daily.temperature_2m_min[i])),
      ),
    )
  })
  container.replaceChildren(title, el('ol', 'days', ...days))
}
