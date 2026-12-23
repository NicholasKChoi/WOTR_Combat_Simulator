import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { textToBuildOrder } from '../../../lib/aoe4-build-order/text-to-build'
import { civCatalog } from '../../../lib/aoe4-build-order/civ-catalog'
import { BuildInput, setFormKey, viewLabel } from './build-input'
import { setEntry, templateEntries } from './build-library'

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
        sets: { open: null, canEdit: false, canForget: false, onForget: () => {}, message: null, unstored: false, options: [], prefill: { name: '', picks: [] }, onOpen: () => {}, onSubmit: () => {}, onCancel: () => {}, mySetIds: new Set(), onBrowseOpen: () => Promise.resolve('opened') },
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

    describe('Forget', () => {
        const setsWith = (over: Partial<ComponentProps<typeof BuildInput>['sets']>): ComponentProps<typeof BuildInput>['sets'] => ({ ...props({}).sets, ...over })
        const forgetTag = (markup: string) => markup.match(/<button[^>]*data-testid="forget-set"[^>]*>/)?.[0] ?? ''

        it('shows a type=button Forget after Edit set only when canForget is set', () => {
            expect(forgetTag(render({ sets: setsWith({ canEdit: true }) }))).toBe('')
            const markup = render({ sets: setsWith({ canEdit: true, canForget: true }) })
            expect(forgetTag(markup)).toContain('type="button"')
            expect(markup.indexOf('data-testid="forget-set"')).toBeGreaterThan(markup.indexOf('data-testid="edit-set"'))
            expect(markup).toMatch(/data-testid="forget-set"[^>]*>Forget</)
        })

        it('is disabled while busy and enabled otherwise', () => {
            const sets = setsWith({ canForget: true })
            expect(forgetTag(render({ sets, busy: true }))).toContain(' disabled=""')
            expect(forgetTag(render({ sets, busy: false }))).not.toContain('disabled')
        })
    })

    describe('Browse sets', () => {
        const browseTag = (markup: string) => markup.match(/<button[^>]*data-testid="browse-sets"[^>]*>/)?.[0] ?? ''
        const sets = { ...props({}).sets, canEdit: true, canForget: true }

        it('shows a type=button dialog opener after Forget, even with no set open', () => {
            const markup = render({ sets })
            expect(browseTag(markup)).toContain('type="button"')
            expect(browseTag(markup)).toContain('aria-haspopup="dialog"')
            expect(markup.indexOf('data-testid="browse-sets"')).toBeGreaterThan(markup.indexOf('data-testid="forget-set"'))
            expect(browseTag(render({}))).not.toBe('')
        })

        it('is disabled while busy and enabled otherwise', () => {
            expect(browseTag(render({ busy: true }))).toContain(' disabled=""')
            expect(browseTag(render({ busy: false }))).not.toContain('disabled')
        })

        it('renders the dialog closed, with only buttons that are type=button and no nested form', () => {
            const dialog = /<dialog[^>]*data-testid="set-browser"[\s\S]*<\/dialog>/.exec(render({}))?.[0] ?? ''
            expect(dialog).not.toBe('')
            expect(dialog.match(/<button(?![^>]*type="button")/g)).toBeNull()
            expect(dialog).not.toContain('<form')
            expect(dialog.match(/<dialog[^>]*>/)?.[0]).not.toMatch(/\sopen[\s=>]/)
        })
    })

    it('lists My sets before an opened set in the Build sets group', () => {
        const entries = [setEntry({ id: 'c'.repeat(22), name: 'Opened' }, false), setEntry({ id: 'a'.repeat(22), name: 'Mine' }, true)]
        const markup = render({ entries, selected: entries[0].key })
        expect(markup.indexOf('>Mine<')).toBeGreaterThan(-1)
        expect(markup.indexOf('>Opened (shared)<')).toBeGreaterThan(markup.indexOf('>Mine<'))
    })
})
