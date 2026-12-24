import type { Condition } from '../weatherCodes'

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  // Strings become text nodes, so API text is never parsed as HTML.
  node.append(...children)
  return node
}

export function conditionIcon(condition: Condition): HTMLElement {
  const icon = el('span', 'icon', condition.icon)
  icon.setAttribute('role', 'img')
  icon.setAttribute('aria-label', condition.label)
  return icon
}

export function showError(container: HTMLElement, message: string, onRetry?: () => void): void {
  container.replaceChildren(el('span', 'error', message))
  if (!onRetry) return
  const retry = el('button', 'retry', 'Try again')
  retry.type = 'button'
  retry.addEventListener('click', onRetry)
  container.append(' ', retry)
}
