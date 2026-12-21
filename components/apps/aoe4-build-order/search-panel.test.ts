import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { TemplateIssue } from '../../../lib/aoe4-build-order/search/template'
import { composeSearchTemplate, DEFAULT_SEARCH_FORM } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchForm, SearchFormHole } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchProgress } from '../../../lib/aoe4-build-order/search/worker-protocol'
import type { SearchRunState } from './search-run'
import { addHole, removeHole, SearchPanelView } from './search-panel'
import type { SearchPanelViewProps } from './search-panel'
import { acceptedEntry } from './search-test-helpers'

const noop = () => {}
const hole = (name: string): SearchFormHole => ({ name, values: '1..3', start: '' })
const withHoles = (count: number): SearchForm => ({ ...DEFAULT_SEARCH_FORM, holes: Array.from({ length: count }, (_, i) => hole(`H${i}`)) })

const EMPTY: SearchProgress = { evaluated: 5, budget: 20, best: [], rejected: [{ kind: 'stall', count: 5 }] }
const WITH_ROW: SearchProgress = { ...EMPTY, best: [acceptedEntry(1, { F: 7 }, 321, [{ age: 2, reachedAt: 300 }])] }
const template = (form: SearchForm) => ({ durationSeconds: 930, name: 'Mine', form })

function view(patch: Partial<SearchPanelViewProps> = {}): string {
    const props: SearchPanelViewProps = {
        form: DEFAULT_SEARCH_FORM,
        body: 'start -> sheep',
        run: { status: 'idle' },
        moveIssues: [],
        addToSet: { adding: false, message: null },
        onFormChange: noop,
        onBodyChange: noop,
        onMoveLines: noop,
        onCopyBuild: noop,
        onRun: noop,
        onStop: noop,
        onApply: noop,
        onAddToSet: noop,
        ...patch,
    }
    return renderToStaticMarkup(createElement(SearchPanelView, props))
}

const issuesState = (form: SearchForm, body: string, issues: TemplateIssue[], runForm: SearchForm = form): Partial<SearchPanelViewProps> => ({
    form,
    body,
    run: { status: 'issues', issues, formLines: composeSearchTemplate(runForm, body).formLines, form: runForm },
})

const tags = (markup: string): string[] => markup.match(/<[a-z][^>]*>/g) ?? []
const tag = (markup: string, testId: string): string => tags(markup).find((t) => t.includes(`data-testid="${testId}"`)) ?? ''
const invalidTags = (markup: string): string[] => tags(markup).filter((t) => t.includes('aria-invalid="true"'))
const testIdsOf = (markup: string): string[] => [...markup.matchAll(/data-testid="([^"]+)"/g)].map((match) => match[1])
const textOf = (markup: string, testId: string): string => {
    const after = markup.slice(markup.indexOf(`data-testid="${testId}"`))
    return after.slice(after.indexOf('>') + 1, after.indexOf('</')).replace(/<[^>]*>/g, '')
}

describe('SearchPanelView issues', () => {
    it('lists a body issue as line <n>: with the body line, and marks the gutter line and the textarea', () => {
        const body = 'a\nb\nc\nd'
        const markup = view(issuesState(DEFAULT_SEARCH_FORM, body, [{ code: 'directive', message: 'bad line', line: composeSearchTemplate(DEFAULT_SEARCH_FORM, body).formLines + 3 }]))
        expect(textOf(markup, 'search-issue')).toBe('line 3: bad line')
        expect(tag(markup, 'search-body-gutter')).toContain('data-invalid="true"')
        expect([...markup.matchAll(/<span[^>]*data-issue="true"[^>]*>(\d+)</g)].map((match) => match[1])).toEqual(['3'])
        expect(invalidTags(markup).map((t) => /data-testid="([^"]+)"/.exec(t)?.[1])).toEqual(['search-body'])
    })

    it('shows the body line number, not the template line, in a paste issue message', () => {
        const body = 'a\nb\nc'
        const { formLines } = composeSearchTemplate(DEFAULT_SEARCH_FORM, body)
        const markup = view(issuesState(DEFAULT_SEARCH_FORM, body, [{ code: 'paste', message: `text rejected at line ${formLines + 2}: unknown step`, line: formLines + 2 }]))
        expect(textOf(markup, 'search-issue')).toBe('line 2: text rejected at line 2: unknown step')
    })

    it('marks only the located form field aria-invalid and names it in the entry', () => {
        const markup = view(issuesState(DEFAULT_SEARCH_FORM, 'x', [{ code: 'directive', message: 'budget 0 is outside 1..20000', line: 5 }]))
        expect(invalidTags(markup).map((t) => /data-testid="([^"]+)"/.exec(t)?.[1])).toEqual(['search-budget'])
        expect(textOf(markup, 'search-issue')).toBe('Budget (candidates): budget 0 is outside 1..20000')
    })

    it('keeps an issue on the field of the run after a form edit adds a line above it', () => {
        const issues: TemplateIssue[] = [{ code: 'directive', message: 'budget 0 is outside 1..20000', line: 5 }]
        const edited = { ...DEFAULT_SEARCH_FORM, name: 'Mine' }
        expect(composeSearchTemplate(edited, 'x').formLines).toBeGreaterThan(composeSearchTemplate(DEFAULT_SEARCH_FORM, 'x').formLines)
        const markup = view(issuesState(edited, 'x', issues, DEFAULT_SEARCH_FORM))
        expect(textOf(markup, 'search-issue')).toBe('Budget (candidates): budget 0 is outside 1..20000')
        expect(invalidTags(markup).map((t) => /data-testid="([^"]+)"/.exec(t)?.[1])).toEqual(['search-budget'])
    })

    it('marks the row of a hole issue by its index and no other field', () => {
        const form = withHoles(2)
        const markup = view(issuesState(form, 'x', [{ code: 'hole', message: 'bad values', line: 2 }]))
        expect(invalidTags(markup).map((t) => /aria-label="([^"]+)"/.exec(t)?.[1].slice(0, 6))).toEqual(['Hole 2', 'Hole 2', 'Hole 2'])
        expect(textOf(markup, 'search-issue')).toBe('Hole 2: bad values')
    })

    it('shows no table for the issues state, and none for idle', () => {
        const markup = view(issuesState(DEFAULT_SEARCH_FORM, 'x', [{ code: 'directive', message: 'bad', line: 5 }]))
        expect(markup).not.toContain('search-results')
        expect(view()).not.toContain('search-results')
        expect(view()).not.toContain('search-issues')
    })

    it('lists the issues of a move beside the run issues, at their body lines', () => {
        const markup = view({ body: 'a\nb', moveIssues: [{ code: 'directive', message: 'cannot read', line: 2 }] })
        expect(textOf(markup, 'search-issue')).toBe('line 2: cannot read')
        expect(tag(markup, 'search-body-gutter')).toContain('data-invalid="true"')
        const both = view({ ...issuesState(DEFAULT_SEARCH_FORM, 'a\nb', [{ code: 'directive', message: 'bad run line', line: composeSearchTemplate(DEFAULT_SEARCH_FORM, 'a\nb').formLines + 1 }]), moveIssues: [{ code: 'directive', message: 'cannot read', line: 2 }] })
        expect([...both.matchAll(/data-testid="search-issue"[^>]*>([^<]*)</g)].map((match) => match[1])).toEqual(['line 2: cannot read', 'line 1: bad run line'])
    })
})

describe('SearchPanelView controls', () => {
    it('disables the move-lines button for a body with no #search line and enables it for one with', () => {
        expect(tag(view({ body: 'start -> sheep' }), 'search-move-lines')).toContain('disabled')
        expect(tag(view({ body: 'start -> sheep\n#search seed 2' }), 'search-move-lines')).not.toContain('disabled')
        expect(tag(view({ body: 'start -> sheep #search seed 2' }), 'search-move-lines')).toContain('disabled')
    })

    it.each([[16, true], [15, false]])('with %i hole rows, Add hole disabled is %s', (count, disabled) => {
        const markup = view({ form: withHoles(count) })
        expect(markup.match(/data-testid="search-hole"/g)).toHaveLength(count)
        expect(tag(markup, 'search-add-hole').includes('disabled')).toBe(disabled)
    })

    it('shows the Holes heading, the {NAME} hint and the empty-state line at zero rows, and no column labels', () => {
        const markup = view({ form: withHoles(0) })
        expect(markup).toContain('>Holes</div>')
        expect(textOf(markup, 'search-holes-hint')).toContain('{NAME}')
        expect(textOf(markup, 'search-holes-hint')).toContain('Copy build into the template does not add holes')
        expect(textOf(markup, 'search-holes-empty')).toBe('No holes yet. Add one to search over a number.')
        expect(markup).not.toContain('data-testid="search-holes-labels"')
    })

    it.each([1, 3])('with %i hole rows, shows the Name, Values and Start labels with the values example and no empty-state line', (count) => {
        const markup = view({ form: withHoles(count) })
        expect(textOf(markup, 'search-holes-hint')).toContain('{NAME}')
        expect(markup).not.toContain('data-testid="search-holes-empty"')
        const labels = markup.slice(markup.indexOf('data-testid="search-holes-labels"'), markup.indexOf('data-testid="search-hole"'))
        expect(labels.replace(/<[^>]*>/g, '|').replace(/\|+/g, '|')).toContain('|Name|Values| |(e.g. 6..25)|Start|')
    })

    it('disables Apply and Add to set for the empty state and for no run, and enables them with an accepted row', () => {
        const empty = view({ run: { status: 'running', progress: EMPTY, template: template(DEFAULT_SEARCH_FORM) } })
        expect(tag(empty, 'search-apply')).toContain('disabled')
        expect(tag(empty, 'search-add-to-set')).toContain('disabled')
        expect(textOf(empty, 'search-empty')).toBe('No candidate met the constraints yet.')
        expect(tag(view(), 'search-apply')).toContain('disabled')
        expect(tag(view(), 'search-add-to-set')).toContain('disabled')
        const ready = view({ run: { status: 'running', progress: WITH_ROW, template: template(DEFAULT_SEARCH_FORM) } })
        expect(tag(ready, 'search-apply')).not.toContain('disabled')
        expect(tag(ready, 'search-add-to-set')).not.toContain('disabled')
        expect(ready).not.toContain('search-empty')
    })

    it('reads Adding… and disables Add to set while the add is in flight, and shows the message', () => {
        const run: SearchRunState = { status: 'done', progress: WITH_ROW, stoppedBy: 'budget', template: template(DEFAULT_SEARCH_FORM) }
        const adding = view({ run, addToSet: { adding: true, message: null } })
        expect(textOf(adding, 'search-add-to-set')).toBe('Adding…')
        expect(tag(adding, 'search-add-to-set')).toContain('disabled')
        const idle = view({ run, addToSet: { adding: false, message: 'The best build could not be saved.' } })
        expect(textOf(idle, 'search-add-to-set')).toBe('Add to set')
        expect(tag(idle, 'search-add-to-set')).not.toContain('disabled')
        expect(textOf(idle, 'search-add-to-set-message')).toBe('The best build could not be saved.')
    })

    it('shows Stop only while running and Run otherwise', () => {
        const running = view({ run: { status: 'running', progress: EMPTY, template: template(DEFAULT_SEARCH_FORM) } })
        expect(running).toContain('search-stop')
        expect(running).not.toContain('data-testid="search-run"')
        for (const run of [{ status: 'idle' }, { status: 'done', progress: EMPTY, stoppedBy: 'budget', template: template(DEFAULT_SEARCH_FORM) }] as SearchRunState[]) {
            const markup = view({ run })
            expect(markup).toContain('data-testid="search-run"')
            expect(markup).not.toContain('search-stop"')
        }
    })
})

describe('SearchPanelView status', () => {
    it('reads The search failed: <message>, and the could-not-start message unchanged, keeping a kept progress table', () => {
        const failed = (message: string, progress: SearchProgress | null): SearchRunState => ({ status: 'failed', message, progress, template: progress === null ? null : template(DEFAULT_SEARCH_FORM) })
        const boom = view({ run: failed('boom', WITH_ROW) })
        expect(textOf(boom, 'search-status')).toBe('The search failed: boom')
        expect(boom).toContain('data-testid="search-table"')
        expect(textOf(view({ run: failed('The search could not start in this browser.', null) }), 'search-status')).toBe('The search could not start in this browser.')
        expect(view({ run: failed('The search could not start in this browser.', null) })).not.toContain('search-results')
    })

    it('shows the summary, the stop reason once ended and the rejection counts above the table', () => {
        const markup = view({ run: { status: 'done', progress: WITH_ROW, stoppedBy: 'exhausted', template: template({ ...DEFAULT_SEARCH_FORM, category: 'buildings' }) } })
        expect(textOf(markup, 'search-summary')).toBe('Evaluated 5 of 20')
        expect(textOf(markup, 'search-stop-reason')).toBe('Stopped: every point was tried.')
        expect(markup).toContain('stalled step: 5')
        expect(markup).toContain('>buildings spent by 15:00<')
    })
})

describe('SearchPanelView tab order', () => {
    it('renders the fields, hole rows, buttons and table in the design order', () => {
        const run: SearchRunState = { status: 'done', progress: WITH_ROW, stoppedBy: 'budget', template: template(withHoles(2)) }
        const order = testIdsOf(view({ form: withHoles(2), run }))
        const rowIds = ['search-hole-name', 'search-hole-values', 'search-hole-start', 'search-hole-remove']
        const focusOrder = [
            'search-durationText',
            'search-category',
            'search-scoreTimes',
            'search-floatWeight',
            'search-floatFrom',
            'search-floatTo',
            'search-age-2',
            'search-age-3',
            'search-age-4',
            'search-stallSeconds',
            'search-budget',
            'search-seed',
            'search-name',
            ...rowIds,
            ...rowIds,
            'search-add-hole',
            'search-move-lines',
            'search-body',
            'search-copy-build',
            'search-run',
            'search-apply',
            'search-add-to-set',
            'search-table',
        ]
        expect(order.filter((id) => focusOrder.includes(id))).toEqual(focusOrder)
    })
})

describe('addHole and removeHole', () => {
    const form = withHoles(3)

    it('addHole appends one empty row, keeps the others in order and does not mutate its input', () => {
        const before = structuredClone(form)
        const next = addHole(form)
        expect(next.holes).toEqual([...form.holes, { name: '', values: '', start: '' }])
        expect(form).toEqual(before)
    })

    it('removeHole removes the row at the index, keeps the order of the rest and does not mutate its input', () => {
        const before = structuredClone(form)
        expect(removeHole(form, 1).holes.map(({ name }) => name)).toEqual(['H0', 'H2'])
        expect(removeHole(form, 0).holes.map(({ name }) => name)).toEqual(['H1', 'H2'])
        expect(form).toEqual(before)
    })
})
