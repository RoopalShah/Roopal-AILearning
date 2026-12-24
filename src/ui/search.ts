import { searchPlaces, WeatherError, type Place } from '../api'
import { el, showError } from './dom'

const DEBOUNCE_MS = 300
const MIN_LENGTH = 2

export function placeRegion(place: Place): string {
  return [place.admin1, place.country].filter(Boolean).join(', ')
}

export function createSearch(container: HTMLElement, onPick: (place: Place) => void): void {
  const label = el('label', 'visually-hidden', 'Search for a place')
  label.htmlFor = 'place-input'

  const input = el('input')
  input.id = 'place-input'
  input.type = 'text'
  input.placeholder = 'Search for a city or postcode'
  input.autocomplete = 'off'
  input.spellcheck = false
  input.setAttribute('role', 'combobox')
  input.setAttribute('aria-autocomplete', 'list')
  input.setAttribute('aria-controls', 'place-list')
  input.setAttribute('aria-expanded', 'false')

  const list = el('ul', 'suggestions')
  list.id = 'place-list'
  list.hidden = true
  list.setAttribute('role', 'listbox')
  list.setAttribute('aria-label', 'Matching places')

  const message = el('div', 'search-message')
  message.setAttribute('role', 'status')

  container.replaceChildren(label, input, list, message)

  let places: Place[] = []
  let active = -1
  let timer: ReturnType<typeof setTimeout> | undefined
  let request: AbortController | undefined

  function cancel(): void {
    clearTimeout(timer)
    request?.abort()
  }

  function setOpen(open: boolean): void {
    list.hidden = !open
    input.setAttribute('aria-expanded', String(open))
    if (!open) setActive(-1)
  }

  function setActive(index: number): void {
    active = index
    Array.from(list.children).forEach((option, i) => {
      option.setAttribute('aria-selected', String(i === index))
      if (i === index) option.scrollIntoView?.({ block: 'nearest' })
    })
    if (index >= 0) input.setAttribute('aria-activedescendant', `place-option-${index}`)
    else input.removeAttribute('aria-activedescendant')
  }

  function setPlaces(next: Place[]): void {
    places = next
    list.replaceChildren(
      ...places.map((place, i) => {
        const option = el(
          'li',
          '',
          el('span', 'place-name', place.name),
          ' ',
          el('span', 'place-region', placeRegion(place)),
        )
        option.id = `place-option-${i}`
        option.setAttribute('role', 'option')
        // Keeps focus in the input, so the list is still open when the click lands.
        option.addEventListener('mousedown', (event) => event.preventDefault())
        option.addEventListener('click', () => pick(place))
        return option
      }),
    )
    // Once focus has moved on, neither blur nor Escape could close the list again.
    setOpen(places.length > 0 && document.activeElement === input)
  }

  function pick(place: Place): void {
    cancel()
    setPlaces([])
    message.replaceChildren()
    input.value = place.name
    onPick(place)
  }

  async function run(): Promise<void> {
    cancel()
    const query = input.value.trim()
    if (query.length < MIN_LENGTH) return
    const { signal } = (request = new AbortController())
    message.textContent = 'Searching…'
    try {
      const found = await searchPlaces(query, signal)
      if (signal.aborted) return
      setPlaces(found)
      message.textContent = found.length ? '' : `No places found for “${query}”.`
    } catch (error) {
      if (signal.aborted) return
      setPlaces([])
      showError(message, error instanceof WeatherError ? error.message : 'The search failed.', () => {
        input.focus()
        void run()
      })
    }
  }

  input.addEventListener('input', () => {
    cancel()
    // Old suggestions no longer match the text, so Enter must not pick one.
    setPlaces([])
    message.replaceChildren()
    timer = setTimeout(() => void run(), DEBOUNCE_MS)
  })

  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return
    if (event.key === 'Escape') {
      cancel()
      setOpen(false)
      message.replaceChildren()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const place = list.hidden ? undefined : places[Math.max(active, 0)]
      if (place) pick(place)
      else void run()
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && places.length) {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const from = active < 0 && step < 0 ? 0 : active
      if (list.hidden) setOpen(true)
      setActive((from + step + places.length) % places.length)
    }
  })

  input.addEventListener('focus', () => {
    input.select()
    if (places.length) setOpen(true)
  })
  input.addEventListener('blur', () => setOpen(false))
}
