import { createElement, isValidElement } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { searchLineMarks } from '../../../lib/aoe4-build-order/search/search-marks'
import type { TemplateIssue } from '../../../lib/aoe4-build-order/search/template'
import { composeSearchTemplate, DEFAULT_SEARCH_FORM } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchForm, SearchFormHole } from '../../../lib/aoe4-build-order/search/template-form'
import type { SearchProgress } from '../../../lib/aoe4-build-order/search/worker-protocol'
import type { SearchRunState } from './search-run'
import { addHole, combinationSummary, initialTemplate, removeHole, SearchPanelView } from './search-panel'
import type { SearchPanelViewProps } from './search-panel'
import { acceptedEntry } from './search-test-helpers'

const noop = () => {}
const hole = (name: string): SearchFormHole => ({ name, values: '1..3', start: '' })
const withHoles = (count: number): SearchForm => ({ ...DEFAULT_SEARCH_FORM, holes: Array.from({ length: count }, (_, i) => hole(`H${i}`)) })

const EMPTY: SearchProgress = { evaluated: 5, budget: 20, best: [], rejected: [{ kind: 'stall', count: 5 }], holeScores: [] }
const WITH_ROW: SearchProgress = { ...EMPTY, best: [acceptedEntry(1, { F: 7 }, 321, [{ age: 2, reachedAt: 300 }])] }
const PANEL_BODY = 'start -> sheep'
const template = (form: SearchForm, body = PANEL_BODY) => ({ durationSeconds: 930, name: 'Mine', form, body, formLines: composeSearchTemplate(form, body).formLines })

function viewProps(patch: Partial<SearchPanelViewProps> = {}): SearchPanelViewProps {
    return {
        form: DEFAULT_SEARCH_FORM,
        body: PANEL_BODY,
        run: { status: 'idle' },
        moveIssues: [],
        focusedHole: null,
        addToSet: { adding: false, message: null },
        onFormChange: noop,
        onFocusedHoleChange: noop,
        onBodyChange: noop,
        onMoveLines: noop,
        onCopyBuild: noop,
        onRun: noop,
        onStop: noop,
        onApply: noop,
        onAddToSet: noop,
        ...patch,
    }
}

function view(patch: Partial<SearchPanelViewProps> = {}): string {
    return renderToStaticMarkup(createElement(SearchPanelView, viewProps(patch)))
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

type Props = Record<string, unknown> & { children?: ReactNode }

// Walks the element tree the view returns, calling its function components (none uses a hook), and returns the props of the element with the test id.
function propsOfTestId(node: ReactNode, testId: string): Props | null {
    if (Array.isArray(node)) return node.map((child) => propsOfTestId(child, testId)).find((found) => found !== null) ?? null
    if (!isValidElement(node)) return null
    const element = node as ReactElement<Props>
    if (element.props['data-testid'] === testId) return element.props
    if (typeof element.type === 'function') return propsOfTestId((element.type as (props: Props) => ReactNode)(element.props), testId)
    return propsOfTestId(element.props.children, testId)
}

describe('SearchPanelView Apply and Add to set marks', () => {
    const RUN_FORM: SearchForm = { ...DEFAULT_SEARCH_FORM, holes: [{ name: 'F', values: '5..10', start: '' }], name: 'Mine' }
    const RUN_BODY = 'start -> sheep\nat {F} vils rally capital-town-center -> gold'
    const kept = template(RUN_FORM, RUN_BODY)
    const best = { ...acceptedEntry(1, { F: 7 }, 321), lineMap: [kept.formLines + 1, kept.formLines + 2] }
    const run: SearchRunState = { status: 'done', progress: { ...EMPTY, best: [best] }, stoppedBy: 'budget', template: kept }
    const expected = searchLineMarks({ body: RUN_BODY, formLines: kept.formLines, lineMap: best.lineMap, point: { F: 7 }, holes: RUN_FORM.holes })

    it('sends the best row text and the marks for the searched hole, though the form and body were edited after the run', () => {
        expect(expected).toStrictEqual([null, { uses: [{ name: 'F', value: 7, values: '5..10' }] }])
        const onApply = vi.fn()
        const onAddToSet = vi.fn()
        const edited = { ...RUN_FORM, holes: [{ name: 'G', values: '1..2', start: '' }] }
        const element = SearchPanelView(viewProps({ run, form: edited, body: 'edited since', onApply, onAddToSet }))
        const click = (testId: string) => (propsOfTestId(element, testId)?.onClick as () => void)()
        click('search-apply')
        click('search-add-to-set')
        expect(onApply).toHaveBeenCalledExactlyOnceWith('build 1', 930, expected)
        expect(onAddToSet).toHaveBeenCalledExactlyOnceWith('build 1', 930, 'Mine', expected)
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

describe('SearchPanelView hole scores', () => {
    const SCORED: SearchProgress = {
        ...WITH_ROW,
        holeScores: [
            {
                name: 'F',
                values: [
                    { value: 6, best: 10.126 },
                    { value: 7, best: 25.5 },
                    { value: 8, best: null },
                    { value: 9, best: 25.5 },
                ],
            },
            {
                name: 'G',
                values: [
                    { value: 1, best: null },
                    { value: 2, best: null },
                ],
            },
        ],
    }
    const form = (...names: string[]): SearchForm => ({ ...DEFAULT_SEARCH_FORM, holes: names.map(hole) })
    const done = (progress: SearchProgress, runForm: SearchForm): SearchRunState => ({ status: 'done', progress, stoppedBy: 'budget', template: template(runForm) })
    const scoreTags = (markup: string) => tags(markup).filter((t) => t.includes('data-testid="search-hole-score"'))
    const scoreRows = (markup: string) => [...markup.matchAll(/<li[^>]*data-testid="search-hole-score"[^>]*data-value="(\d+)"([^>]*)>([^<]*)</g)].map(([, value, rest, text]) => [value, text, rest.includes('data-top="true"')])

    it('lists each value with its best score rounded as the table shows it, a null best as a dash, and emphasises every tied top value', () => {
        const markup = view({ form: form('F'), run: done(SCORED, form('F')) })
        expect(scoreRows(markup)).toStrictEqual([
            ['6', '6: 10.13', false],
            ['7', '7: 25.5', true],
            ['8', '8: —', false],
            ['9', '9: 25.5', true],
        ])
    })

    it('shows a dash for each value of a hole whose bests are all null and emphasises none', () => {
        const markup = view({ form: form('G'), run: done(SCORED, form('G')) })
        expect(scoreRows(markup)).toStrictEqual([
            ['1', '1: —', false],
            ['2', '2: —', false],
        ])
    })

    it('matches each row to its entry by the name the template uses, and shows nothing for a renamed row or one with an empty name', () => {
        const markup = view({ form: form('G', 'F', 'Renamed', '', ' F '), run: done(SCORED, form('G', 'F')) })
        expect(testIdsOf(markup).filter((id) => id === 'search-hole-scores')).toHaveLength(3)
        expect(scoreRows(markup).map(([value]) => value)).toStrictEqual(['1', '2', '6', '7', '8', '9', '6', '7', '8', '9'])
    })

    it.each<[string, SearchRunState]>([
        ['idle', { status: 'idle' }],
        ['a failed run with no progress', { status: 'failed', message: 'boom', progress: null, template: null }],
        ['a new run that has no scores yet', { status: 'running', progress: { ...SCORED, evaluated: 0, holeScores: [] }, template: template(form('F')) }],
    ])('shows no scores for %s', (_label, run) => {
        expect(scoreTags(view({ form: form('F'), run }))).toHaveLength(0)
    })

    it.each<[string, SearchRunState]>([
        ['running', { status: 'running', progress: SCORED, template: template(form('F')) }],
        ['stopped', { status: 'stopped', progress: SCORED, stoppedBy: 'stopped', template: template(form('F')) }],
        ['failed with a kept run', { status: 'failed', message: 'boom', progress: SCORED, template: template(form('F')) }],
    ])('shows the scores of a %s run exactly when the result table shows', (_label, run) => {
        const markup = view({ form: form('F'), run })
        expect(markup).toContain('data-testid="search-results"')
        expect(scoreTags(markup)).toHaveLength(4)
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

const named = (...names: string[]): SearchForm => ({ ...DEFAULT_SEARCH_FORM, holes: names.map((name) => hole(name)) })
const gutterSpans = (markup: string): string[] => [...markup.matchAll(/<span[^>]*>(?=\d+<)/g)].map((match) => match[0])
const holeUseLines = (markup: string): number[] => [...markup.matchAll(/<span[^>]*data-hole-use="true"[^>]*>(\d+)</g)].map((match) => Number(match[1]))
const usesTexts = (markup: string): string[] => [...markup.matchAll(/data-testid="search-hole-uses"[^>]*>([^<]*)</g)].map((match) => match[1])
const BODY = '{A} {A}\nplain\n{B}\n{A}\n#if B\n#end'

describe('SearchPanelView hole uses', () => {
    it.each<[string, number | null, number[]]>([
        ['the first row', 0, [1, 4]],
        ['the second row', 1, [3, 5]],
        ['a row with a name no line uses', 2, []],
        ['a row with an empty name', 3, []],
        ['an index with no row', 9, []],
        ['no focus', null, []],
    ])('marks the lines of %s', (_name, focusedHole, lines) => {
        const markup = view({ form: named('A', ' B ', 'C', ''), body: BODY, focusedHole })
        expect(holeUseLines(markup)).toEqual(lines)
        expect(markup).not.toContain('data-issue="true"')
        expect(invalidTags(markup)).toEqual([])
        expect(tag(markup, 'search-body-gutter')).not.toContain('data-invalid')
    })

    it('marks a line that has an issue and a hole use with both attributes, and only the hole-use lines with the use mark', () => {
        const form = named('A')
        const formLines = composeSearchTemplate(form, BODY).formLines
        const markup = view({ ...issuesState(form, BODY, [{ code: 'directive', message: 'bad', line: formLines + 4 }]), focusedHole: 0 })
        const spans = gutterSpans(markup)
        expect(spans).toHaveLength(6)
        expect(spans.map((t) => [t.includes('data-issue="true"'), t.includes('data-hole-use="true"')])).toEqual([
            [false, true], [false, false], [false, false], [true, true], [false, false], [false, false],
        ])
    })

    it('follows the body text it is given', () => {
        expect(holeUseLines(view({ form: named('A'), body: 'x\n{A}', focusedHole: 0 }))).toEqual([2])
        expect(holeUseLines(view({ form: named('A'), body: '{A}\nx\n{A}', focusedHole: 0 }))).toEqual([1, 3])
    })

    it('shows each row its name use count, 0 uses included, the same count for a repeated name and none for an empty name', () => {
        const markup = view({ form: named('A', 'B', 'Z', 'A', '  '), body: BODY })
        expect(usesTexts(markup)).toEqual(['3 uses', '2 uses', '0 uses', '3 uses', ''])
        expect(usesTexts(view({ form: named('A'), body: '{A}' }))).toEqual(['1 use'])
        expect(tag(markup, 'search-hole-uses')).not.toContain('tabindex')
    })

    it('adds an empty cell for the count column to the labels row without adding label text', () => {
        const markup = view({ form: named('A') })
        const from = markup.indexOf('data-testid="search-holes-labels"')
        const row = markup.slice(markup.indexOf('>', from) + 1, markup.lastIndexOf('<div', markup.indexOf('data-testid="search-hole"')))
        expect(row.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).toBe('Name Values (e.g. 6..25) Start')
        expect(row.match(/<span><\/span>/g)).toHaveLength(2)
    })
})

describe('SearchPanelView text fields', () => {
    it.each(['scoreTimes', 'floatWeight', 'floatFrom', 'floatTo'])('%s block holds only its label and input', (field) => {
        const markup = view()
        const start = markup.indexOf(`data-testid="search-${field}"`)
        expect(start).toBeGreaterThan(-1)
        const afterInput = markup.slice(markup.indexOf('>', start) + 1)
        expect(afterInput.slice(0, afterInput.indexOf('</div>'))).toBe('')
    })
})

describe('SearchPanelView combinations', () => {
    const combinations = (form: SearchForm) => textOf(view({ form: { ...form, budget: '' } }), 'search-combinations')

    it('shows 1 for no rows, the row count for one and the product for several', () => {
        expect(combinations(withHoles(0))).toBe('1')
        expect(combinations({ ...DEFAULT_SEARCH_FORM, holes: [{ name: 'A', values: '6..25', start: '' }] })).toBe('20')
        expect(combinations({ ...DEFAULT_SEARCH_FORM, holes: [{ name: 'A', values: '6..25', start: '' }, { name: '', values: '0,1,2', start: '' }] })).toBe('60')
    })

    it('shows — for a row with empty values and sits in the budget field block', () => {
        const markup = view({ form: { ...DEFAULT_SEARCH_FORM, holes: [{ name: 'A', values: '', start: '' }] } })
        expect(textOf(markup, 'search-combinations')).toBe('—')
        const field = markup.slice(markup.indexOf('data-testid="search-budget"'))
        expect(field.indexOf('search-combinations')).toBeLessThan(field.indexOf('data-testid="search-seed"'))
    })

    it('sets data-fits from the budget field text', () => {
        const form = { ...DEFAULT_SEARCH_FORM, budget: '20', holes: [{ name: 'A', values: '6..25', start: '' }] }
        expect(tag(view({ form }), 'search-combinations')).toContain('data-fits="true"')
        expect(tag(view({ form: { ...form, budget: '19' } }), 'search-combinations')).not.toContain('data-fits')
    })
})

describe('combinationSummary', () => {
    it.each<[number, string]>([
        [1, '1'],
        [1234567, '1,234,567'],
        [1e15, '1,000,000,000,000,000'],
    ])('writes %d with thousands separators at or below 1e15', (count, text) => {
        expect(combinationSummary(count, '').text).toBe(text)
    })

    it.each([1e15 + 2, 1.23456e16, 9.996e20, 1e32])('writes %d in exponent form within 0.5%% of the count', (count) => {
        const { text } = combinationSummary(count, '')
        expect(text).toMatch(/^[1-9](\.\d+)?e\+?\d+$/)
        expect(text.split('e')[0].replace('.', '').length).toBeGreaterThanOrEqual(3)
        expect(Math.abs(Number(text) - count) / count).toBeLessThanOrEqual(0.005)
    })

    it('writes — for null', () => {
        expect(combinationSummary(null, '1500')).toEqual({ text: '—', fits: false })
    })

    it.each([
        [20, '1500', true],
        [1500, '1500', true],
        [1500, '  1500  ', true],
        [1500, '01500', true],
        [1501, '1500', false],
        [1, '0', false],
        [1, '', false],
        [1, '1.5', false],
        [1, '1e3', false],
        [1, 'many', false],
    ])('count %d against budget %j fits is %s, and the text names the budget only when it fits', (count, budget, fits) => {
        const summary = combinationSummary(count, budget)
        expect(summary.fits).toBe(fits)
        const named = budget.trim().replace(/^0+(?=\d)/, '')
        expect(summary.text.includes(`budget of ${named}`)).toBe(fits)
    })

    it('does not fit a null count', () => {
        expect(combinationSummary(null, '99999').fits).toBe(false)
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

describe('initialTemplate', () => {
    it('seeds the body from the editor and the duration from the page when nothing is stored', () => {
        expect(initialTemplate(null, 'start -> sheep', 930)).toEqual({ form: { ...DEFAULT_SEARCH_FORM, durationText: '15:30' }, body: 'start -> sheep' })
        expect(initialTemplate(null, 'start -> sheep', null).form.durationText).toBe(DEFAULT_SEARCH_FORM.durationText)
    })

    it('restores the stored template over the editor text and the page duration', () => {
        const form: SearchForm = { ...withHoles(2), budget: '77', durationText: '25:00' }
        const stored = composeSearchTemplate(form, 'build {H0}\nbuild {H1}').text
        expect(initialTemplate(stored, 'editor text', 930)).toEqual({ form, body: 'build {H0}\nbuild {H1}' })
    })

    it('leaves a #search line the form cannot read in the body', () => {
        const restored = initialTemplate('#search hole H\n#search budget\nstart -> sheep', 'editor text', 930)
        expect(restored.form.holes).toEqual([])
        expect(restored.form.budget).toBe(DEFAULT_SEARCH_FORM.budget)
        expect(restored.body).toBe('#search hole H\n#search budget\nstart -> sheep')
    })

    const roundTrip = (holes: SearchFormHole[], budget = DEFAULT_SEARCH_FORM.budget) => {
        const stored = composeSearchTemplate({ ...DEFAULT_SEARCH_FORM, holes, budget }, 'body').text
        return initialTemplate(stored, 'editor text', 930)
    }
    const row = (name: string, values: string, start = ''): SearchFormHole => ({ name, values, start })

    it.each([
        ['two rows with one name become one row with the later values', [row('V', '1..3'), row('V', '4..6', '5')], [row('V', '4..6', '5')], 'body'],
        ['a row with neither name nor values is not kept', [row('', ''), row('V', '1..3')], [row('V', '1..3')], 'body'],
        ['a name with no values comes back as a body line', [row('V', '')], [], '#search hole V\nbody'],
        ['values with one word and no name come back as a body line', [row('', '5..10')], [], '#search hole 5..10\nbody'],
        ['values with several words and no name come back named by the first word', [row('', '4..24 step 2')], [row('4..24', 'step 2')], 'body'],
        ['a name holding a space is split into name and values', [row('A B', '1..3')], [row('A', 'B 1..3')], 'body'],
    ])('restores holes: %s', (_name, holes, expectedHoles, expectedBody) => {
        const restored = roundTrip(holes)
        expect(restored.form.holes).toEqual(expectedHoles)
        expect(restored.body).toBe(expectedBody)
    })

    it('restores cleared scalar fields as their defaults with the bare lines in the body', () => {
        const stored = composeSearchTemplate({ ...DEFAULT_SEARCH_FORM, budget: '', durationText: '' }, 'body').text
        const restored = initialTemplate(stored, 'editor text', 930)
        expect(restored.form.budget).toBe(DEFAULT_SEARCH_FORM.budget)
        expect(restored.form.durationText).toBe(DEFAULT_SEARCH_FORM.durationText)
        expect(restored.body).toBe('#search duration\n#search budget\nbody')
    })
})
