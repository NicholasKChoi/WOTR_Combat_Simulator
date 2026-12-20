import { describe, expect, it } from 'vitest'
import { BUILD_SET_MAX_MEMBERS } from '../../../lib/aoe4-build-order/build-sets'
import { SAVED_NAME_MAX_CHARS } from '../../../lib/aoe4-build-order/saved-builds'
import { addToSetFailureMessage, addToSetPlan, bestBuildName } from './search-add-to-set'

const ids = (count: number) => Array.from({ length: count }, (_, i) => `id${i}`)

describe('bestBuildName', () => {
    it.each([
        ['a non-empty form name, trimmed', '  Fast castle  ', 'English 1TC', 'Fast castle'],
        ['an empty form name falls back to the label', '', 'English 1TC', 'English 1TC search best'],
        ['a whitespace-only form name falls back to the label', '   ', 'English 1TC', 'English 1TC search best'],
    ])('%s', (_label, formName, selectedLabel, expected) => {
        expect(bestBuildName(formName, selectedLabel)).toBe(expected)
    })

    it.each([
        ['a long form name', `${'a'.repeat(SAVED_NAME_MAX_CHARS)}z`, 'L', 'a'.repeat(SAVED_NAME_MAX_CHARS)],
        ['a long label', '', `${'b'.repeat(SAVED_NAME_MAX_CHARS - 5)}${'c'.repeat(20)}`, `${'b'.repeat(SAVED_NAME_MAX_CHARS - 5)}ccccc`],
    ])('cuts %s to the first SAVED_NAME_MAX_CHARS characters', (_label, formName, selectedLabel, expected) => {
        const name = bestBuildName(formName, selectedLabel)
        expect(name).toHaveLength(SAVED_NAME_MAX_CHARS)
        expect(name).toBe(expected)
    })
})

describe('addToSetPlan', () => {
    it.each([
        ['empty', 0],
        ['one below the cap', BUILD_SET_MAX_MEMBERS - 1],
    ])('appends the new id last to an owned set with room (%s)', (_label, count) => {
        expect(addToSetPlan({ openSet: { ids: ids(count), owned: true }, selectedId: 'sel', newId: 'new' })).toEqual({ kind: 'append', members: [...ids(count), 'new'] })
    })

    it.each([
        ['an owned set at the cap', { ids: ids(BUILD_SET_MAX_MEMBERS), owned: true }],
        ['a set that is not owned, with room', { ids: ids(1), owned: false }],
        ['no open set', null],
    ])('gives the New set plan for %s', (_label, openSet) => {
        expect(addToSetPlan({ openSet, selectedId: 'sel', newId: 'new' })).toEqual({ kind: 'new-set', picks: ['sel', 'new'] })
    })

    it('picks only the new id when no saved build is selected', () => {
        expect(addToSetPlan({ openSet: null, selectedId: null, newId: 'new' })).toEqual({ kind: 'new-set', picks: ['new'] })
    })
})

describe('addToSetFailureMessage', () => {
    it.each<[number | null, string]>([
        [429, 'Too many saves. Try again in 2 minutes.'],
        [500, 'The best build could not be saved.'],
        [400, 'The best build could not be saved.'],
        [null, 'The best build could not be saved.'],
    ])('status %s gives %s', (status, expected) => {
        expect(addToSetFailureMessage({ status, message: status === 429 ? 'Too many saves. Try again in 2 minutes.' : 'own message' })).toBe(expected)
    })
})
