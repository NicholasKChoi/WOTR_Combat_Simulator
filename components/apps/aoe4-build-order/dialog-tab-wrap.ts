import type { KeyboardEvent } from 'react'

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'

export function tabWrapTarget<T>(stops: readonly T[], active: unknown, backwards: boolean): T | null {
    if (stops.length === 0) return null
    const edge = backwards ? stops[0] : stops[stops.length - 1]
    if (active !== edge) return null
    return backwards ? stops[stops.length - 1] : stops[0]
}

// Chromium's native modal Tab order passes through the browser UI (document.body) between the last and first
// stop, so the wrap is made here to keep focus on the dialog's own elements.
export function wrapTab(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return
    const stops = event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)
    const target = tabWrapTarget(Array.from(stops), document.activeElement, event.shiftKey)
    if (target === null) return
    event.preventDefault()
    target.focus()
}
