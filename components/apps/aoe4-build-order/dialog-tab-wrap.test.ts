import { describe, expect, it } from 'vitest'
import { tabWrapTarget } from './dialog-tab-wrap'

const stops = ['name', 'civ', 'open', 'close']

describe('tabWrapTarget', () => {
    it.each<[string, string, boolean, string | null]>([
        ['Tab from the last stop wraps to the first', 'close', false, 'name'],
        ['Shift+Tab from the first stop wraps to the last', 'name', true, 'close'],
        ['Tab from a middle stop is left to the browser', 'civ', false, null],
        ['Shift+Tab from a middle stop is left to the browser', 'open', true, null],
        ['Tab from the first stop is left to the browser', 'name', false, null],
        ['Shift+Tab from the last stop is left to the browser', 'close', true, null],
    ])('%s', (_label, active, backwards, expected) => {
        expect(tabWrapTarget(stops, active, backwards)).toBe(expected)
    })

    it('does nothing when focus is outside the stops or there are none', () => {
        expect(tabWrapTarget(stops, 'body', false)).toBeNull()
        expect(tabWrapTarget([], undefined, false)).toBeNull()
    })
})
