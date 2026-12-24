// Open-Meteo times are local to the searched place and carry no offset. They are
// read and printed as UTC here so the viewer's own time zone never shifts them.
function asUtc(local: string): Date {
  return new Date(local.includes('T') ? `${local}:00Z` : `${local}T00:00:00Z`)
}

export function formatTime(local: string, locale?: string): string {
  return asUtc(local).toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  })
}

export function formatDay(local: string, locale?: string): string {
  return asUtc(local).toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' })
}

/** Position of the hour that contains `now`. Both use the same local time format. */
export function currentHourIndex(times: string[], now: string): number {
  return Math.max(
    0,
    times.findLastIndex((time) => time <= now),
  )
}

export function formatDegrees(value: number | null | undefined): string {
  // Adding 0 turns -0 into 0.
  return value == null ? '–' : `${Math.round(value) + 0}°`
}

export function formatPercent(value: number | null | undefined): string {
  return value == null ? '–' : `${Math.round(value)}%`
}
