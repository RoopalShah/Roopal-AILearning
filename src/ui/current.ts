import type { Forecast, Place, Units } from '../api'
import { formatDay, formatDegrees, formatTime } from '../format'
import { describeCode } from '../weatherCodes'
import { conditionIcon, el } from './dom'
import { placeRegion } from './search'

export function renderCurrent(
  container: HTMLElement,
  place: Place,
  { current, daily }: Forecast,
  units: Units,
): void {
  const condition = describeCode(current.weather_code, current.is_day === 1)
  const icon = conditionIcon(condition)
  // The label is printed next to the icon, so it is not announced twice.
  icon.setAttribute('aria-hidden', 'true')

  const facts: [string, string][] = [
    ['Feels like', formatDegrees(current.apparent_temperature)],
    ['Humidity', `${Math.round(current.relative_humidity_2m)}%`],
    ['Wind', `${Math.round(current.wind_speed_10m)} ${units === 'metric' ? 'km/h' : 'mph'}`],
    ['Precipitation', `${current.precipitation} ${units === 'metric' ? 'mm' : 'in'}`],
  ]
  if (daily.sunrise[0]) facts.push(['Sunrise', formatTime(daily.sunrise[0])])
  if (daily.sunset[0]) facts.push(['Sunset', formatTime(daily.sunset[0])])

  const region = placeRegion(place)
  container.replaceChildren(
    el('h2', '', place.name),
    el(
      'p',
      'where',
      `${region ? `${region} · ` : ''}${formatDay(current.time)}, ${formatTime(current.time)} local time`,
    ),
    el(
      'div',
      'now',
      icon,
      el('span', 'temperature', formatDegrees(current.temperature_2m)),
      el('span', 'condition', condition.label),
    ),
    el(
      'dl',
      'facts',
      ...facts.map(([name, value]) => el('div', '', el('dt', '', name), el('dd', '', value))),
    ),
  )
}
