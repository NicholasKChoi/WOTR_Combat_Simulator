import { describe, expect, it } from 'vitest'
import { setFormKey, viewLabel } from './build-input'

describe('viewLabel', () => {
    it.each<[Parameters<typeof viewLabel>[0], boolean, string]>([
        ['search', true, 'Search (running)'],
        ['search', false, 'Search'],
        ['text', true, 'Text'],
    ])('the %s button with a run in flight %s reads %s', (view, running, expected) => {
        expect(viewLabel(view, view === 'search' ? 'Search' : 'Text', running)).toBe(expected)
    })
})

describe('setFormKey', () => {
    it('is the form kind alone without a generation', () => {
        expect(setFormKey({ open: 'new' })).toBe('new')
        expect(setFormKey({ open: 'edit' })).toBe('edit')
    })

    it('changes with the generation, so a bumped generation mounts a fresh form of the same kind', () => {
        expect(setFormKey({ open: 'new', generation: 1 })).not.toBe(setFormKey({ open: 'new', generation: 2 }))
        expect(setFormKey({ open: 'new', generation: 1 })).not.toBe(setFormKey({ open: 'edit', generation: 1 }))
    })
})
