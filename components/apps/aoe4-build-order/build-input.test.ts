import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { textToBuildOrder } from '../../../lib/aoe4-build-order/text-to-build'
import { civCatalog } from '../../../lib/aoe4-build-order/civ-catalog'
import { BuildInput, setFormKey, viewLabel } from './build-input'
import { templateEntries } from './build-library'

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

describe('BuildInput civ select', () => {
    const text = 'start -> sheep'
    const props = (over: Partial<ComponentProps<typeof BuildInput>>): ComponentProps<typeof BuildInput> => ({
        entries: templateEntries([{ name: 'Boom', text }]),
        selected: 'template:Boom',
        edited: false,
        onBuildSelect: () => {},
        duration: '1200',
        onDurationChange: () => {},
        durationError: null,
        status: 'current',
        settled: { text, duration: '1200', selected: 'template:Boom' },
        conversion: textToBuildOrder(text, civCatalog('english')),
        hasResult: false,
        civ: 'english',
        civDisabled: false,
        onCivChange: () => {},
        entry: undefined,
        editSecret: null,
        onCreated: () => {},
        onUpdated: () => {},
        onRenamed: () => {},
        onSubmit: () => {},
        view: 'text',
        onViewChange: () => {},
        runBarRef: { current: null },
        sets: { open: null, canEdit: false, message: null, unstored: false, options: [], prefill: { name: '', picks: [] }, onOpen: () => {}, onSubmit: () => {}, onCancel: () => {} },
        ...over,
    })
    const render = (over: Partial<ComponentProps<typeof BuildInput>>) => renderToStaticMarkup(createElement(BuildInput, props(over)))
    const tag = (markup: string, testid: string) => markup.match(new RegExp(`<(?:select|input)[^>]*data-testid="${testid}"[^>]*>`))?.[0] ?? ''

    it('places the civ select after the build select and before the duration field', () => {
        const markup = render({})
        const at = (needle: string) => markup.indexOf(needle)
        expect(at('data-testid="build-order-select"')).toBeGreaterThan(-1)
        expect(at('data-testid="civ-select"')).toBeGreaterThan(at('data-testid="build-order-select"'))
        expect(at('data-testid="duration-seconds"')).toBeGreaterThan(at('data-testid="civ-select"'))
    })

    it('shows the civ it is given', () => {
        expect(render({ civ: 'abbasid' })).toMatch(/<option value="abbasid" selected="">/)
    })

    it('applies the civ disabled flag to the civ select alone', () => {
        const markup = render({ civDisabled: true, busy: false })
        expect(tag(markup, 'civ-select')).toContain(' disabled=""')
        expect(tag(markup, 'build-order-select')).not.toContain('disabled')
        expect(tag(markup, 'duration-seconds')).not.toContain('disabled')
        expect(tag(render({ civDisabled: false, busy: false }), 'civ-select')).not.toContain('disabled')
    })
})
