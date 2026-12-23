import { describe, expect, it } from 'vitest'
import type { BuildSetSummary } from '../../../lib/aoe4-build-order/build-set-list'
import {
    NO_PAGES,
    applyPage,
    browseNotices,
    civLabels,
    memberLabel,
    openMessage,
    visibleRows,
    type BrowseView,
} from './set-browser-model'

const row = (id: string, over: Partial<BuildSetSummary> = {}): BuildSetSummary => ({ id, name: `Set ${id}`, members: [], civs: ['english'], updatedAt: '2026-11-10T19:00:00.000Z', ...over })

describe('visibleRows', () => {
    it('drops the rows in My sets and keeps the order of the others', () => {
        const rows = [row('c'), row('a'), row('b'), row('d')]
        expect(visibleRows(rows, new Set(['a', 'd'])).map((r) => r.id)).toStrictEqual(['c', 'b'])
    })

    it('shows no row for a page whose rows are all in My sets', () => {
        expect(visibleRows([row('a'), row('b')], new Set(['a', 'b']))).toStrictEqual([])
    })
})

describe('applyPage', () => {
    const first = applyPage(NO_PAGES, { sets: [row('a'), row('b')], nextCursor: '2', truncated: false }, undefined)

    it('appends a page requested with a cursor and keeps the earlier rows', () => {
        const next = applyPage(first, { sets: [row('c')], nextCursor: null, truncated: true }, '2')
        expect(next).toStrictEqual({ rows: [row('a'), row('b'), row('c')], nextCursor: null, truncated: true })
    })

    it('starts from an empty list for a request without a cursor, as a changed name or civ sends', () => {
        const next = applyPage(first, { sets: [row('z')], nextCursor: '1', truncated: false }, undefined)
        expect(next.rows).toStrictEqual([row('z')])
    })

    it('does not list a set twice when a later page repeats it', () => {
        const next = applyPage(first, { sets: [row('b'), row('c')], nextCursor: null, truncated: false }, '2')
        expect(next.rows.map((r) => r.id)).toStrictEqual(['a', 'b', 'c'])
    })
})

describe('browseNotices', () => {
    const view = (over: Partial<BrowseView>): BrowseView => ({ shownCount: 0, nextCursor: null, truncated: false, inFlight: false, failure: null, ...over })

    it.each<[string, Partial<BrowseView>, boolean]>([
        ['no shown row, no cursor, nothing in flight', {}, true],
        ['a shown row', { shownCount: 1 }, false],
        ['no shown row but a cursor, as when a page held only My sets', { nextCursor: '20' }, false],
        ['a request in flight', { inFlight: true }, false],
        ['a failed request', { failure: { status: 503, message: null } }, false],
    ])('No sets match with %s is %s', (_label, over, empty) => {
        expect(browseNotices(view(over)).empty).toBe(empty)
    })

    it('shows More exactly while nextCursor is set, whether or not a row shows', () => {
        expect(browseNotices(view({ nextCursor: '20' })).more).toBe(true)
        expect(browseNotices(view({ nextCursor: '20', shownCount: 3 })).more).toBe(true)
        expect(browseNotices(view({ shownCount: 3 })).more).toBe(false)
    })

    it('shows the 500-set note exactly when truncated', () => {
        expect(browseNotices(view({ truncated: true })).truncated).toBe(true)
        expect(browseNotices(view({ truncated: false })).truncated).toBe(false)
    })

    it('shows the server message of a 429 without Retry', () => {
        expect(browseNotices(view({ failure: { status: 429, message: 'too many set lists' } })).error).toStrictEqual({ text: 'too many set lists', retry: false })
    })

    it.each<[string, BrowseView['failure']]>([
        ['a 503 with a message', { status: 503, message: 'down for now' }],
        ['a network failure', { status: 'network', message: null }],
        ['a 200 that failed the schema', { status: 200, message: null }],
    ])('shows a fixed error with Retry for %s', (_label, failure) => {
        expect(browseNotices(view({ failure })).error).toStrictEqual({ text: 'The sets could not be loaded.', retry: true })
    })

    it('falls back to the fixed text for a 429 without a message', () => {
        expect(browseNotices(view({ failure: { status: 429, message: null } })).error?.text).toBe('The sets could not be loaded.')
    })

    it('shows no error without a failure', () => {
        expect(browseNotices(view({})).error).toBeNull()
    })
})

describe('row text', () => {
    it('reads a null member name as missing build', () => {
        expect(memberLabel(null)).toBe('missing build')
        expect(memberLabel('Alpha')).toBe('Alpha')
    })

    it('lists civs by their display names', () => {
        expect(civLabels(['english', 'abbasid'])).toBe('English, Abbasid Dynasty')
    })

    it('words a not-found and a failed open apart and has no message for the others', () => {
        expect(openMessage('not-found')).not.toBe(openMessage('failed'))
        expect(openMessage('not-found')).toContain('not found')
        expect(openMessage('declined')).toBeNull()
        expect(openMessage('opened')).toBeNull()
        expect(openMessage('aborted')).toBeNull()
    })
})
