import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { loadGameData } from '../../../lib/aoe4-build-order/data'
import { parseBuildOrderText } from '../../../lib/aoe4-build-order/parse-text'
import { buildOrderCatalog } from '../../../lib/aoe4-build-order/schema'
import { StepRunCell, StepTimes, annotationToneClass } from './step-annotation'
import styles from './step-annotation.module.css'
import { StepTable } from './step-table'
import { finishedText, formatStepTime, type BuildAnnotations, type StepAnnotation, type StepRun } from './step-annotations'

function run(overrides: Partial<StepRun> = {}): StepRun {
    return {
        runStep: 0,
        status: 'completed',
        startedAt: 65,
        completedAt: 125,
        skippedAt: null,
        waitSeconds: 0,
        waits: [],
        waitingForText: null,
        waitingOn: null,
        blockedBy: '',
        longWait: false,
        flagged: false,
        ...overrides,
    }
}

const cell = (annotation: StepAnnotation, stale = false) => renderToStaticMarkup(createElement('table', null, createElement('tbody', null, createElement('tr', null, createElement(StepRunCell, { annotation, stale })))))
const textOf = (html: string, testId: string): string | undefined => new RegExp(`data-testid="${testId}"[^>]*>([^<]*)<`).exec(html)?.[1]
const has = (html: string, attribute: string) => html.includes(attribute)

describe('annotationToneClass', () => {
    it('keys the two tones to different class names', () => {
        expect(typeof styles.warn).toBe('string')
        expect(typeof styles.stale).toBe('string')
        expect(styles.warn).not.toBe('')
        expect(styles.stale).not.toBe('')
        expect(styles.warn).not.toBe(styles.stale)
    })

    it.each<[string, StepRun | undefined, boolean, string]>([
        ['no run', undefined, false, ''],
        ['no run, stale', undefined, true, styles.stale],
        ['completed', run(), false, ''],
        ['in-progress', run({ status: 'in-progress' }), false, ''],
        ['completed, stale', run(), true, styles.stale],
        ['not-reached', run({ status: 'not-reached' }), false, styles.warn],
        ['waiting', run({ status: 'waiting' }), false, styles.warn],
        ['flagged', run({ flagged: true }), false, styles.warn],
        ['long wait', run({ longWait: true }), false, styles.warn],
        ['not-reached, stale', run({ status: 'not-reached' }), true, `${styles.warn} ${styles.stale}`],
        ['waiting, stale', run({ status: 'waiting' }), true, `${styles.warn} ${styles.stale}`],
        ['flagged, stale', run({ flagged: true }), true, `${styles.warn} ${styles.stale}`],
        ['long wait, stale', run({ longWait: true }), true, `${styles.warn} ${styles.stale}`],
        ['skipped with a long wait', run({ status: 'skipped', longWait: true }), false, ''],
        ['skipped with a long wait, stale', run({ status: 'skipped', longWait: true }), true, styles.stale],
    ])('%s', (_name, input, stale, expected) => {
        expect(annotationToneClass(input, stale)).toBe(expected)
    })
})

describe('StepRunCell copies', () => {
    const two = [run({ runStep: 0, startedAt: 10, completedAt: 20 }), run({ runStep: 1, status: 'in-progress', startedAt: 30, completedAt: null, blockedBy: 'wood 0:05' })]
    const repeated = (copies: StepRun[]): StepAnnotation => ({ kind: 'building', run: run({ status: 'in-progress', completedAt: null }), copies })
    const count = (html: string, testId: string) => html.split(`data-testid="${testId}"`).length - 1

    it.each<[string, StepRun[], string]>([
        ['one of two completed', two, '1 of 2 done'],
        ['both completed', [run(), run({ runStep: 1 })], '2 of 2 done'],
        [
            'a completed and a skipped copy of three',
            [run(), run({ runStep: 1, status: 'skipped', startedAt: null, completedAt: null, skippedAt: 30 }), run({ runStep: 2, status: 'waiting', startedAt: null, completedAt: null })],
            '2 of 3 done',
        ],
    ])('reads %s', (_name, copies, expected) => {
        expect(textOf(cell(repeated(copies)), 'step-copies')).toBe(expected)
    })

    it('has one closed details list with the summary and one item per copy', () => {
        const html = cell(repeated(two))
        expect(html).toMatch(/<details data-testid="step-copy-list"[^>]*>\s*<summary>Each copy<\/summary>/)
        expect(html).not.toMatch(/<details[^>]* open/)
        const items = [...html.matchAll(/data-testid="step-copy" data-copy="(\d+)" data-status="([a-z-]+)"/g)].map((m) => [m[1], m[2]])
        expect(items).toEqual([['1', 'completed'], ['2', 'in-progress']])
    })

    it('shows each copy times and blocked-by without reusing the combined ids', () => {
        const html = cell(repeated(two))
        for (const id of ['step-started', 'step-finished', 'step-waited', 'step-blocked-by', 'step-run']) expect(count(html, id)).toBe(1)
        expect(html).toContain('Copy 2: started 0:30, finished ongoing, waited 0:00')
        expect(html).toContain('Blocked by: wood 0:05')
    })

    it('has no copy line or list for one copy', () => {
        const html = cell(repeated([run()]))
        expect(html).not.toContain('step-copies')
        expect(html).not.toContain('step-copy-list')
    })
})

describe('StepRunCell', () => {
    it.each<[string, StepRun, string, string, string]>([
        ['completed', run({ blockedBy: 'resources 0:05', waitSeconds: 5 }), '1:05', '2:05', 'resources 0:05'],
        ['in-progress', run({ status: 'in-progress', completedAt: null }), '1:05', 'ongoing', ''],
        ['waiting', run({ status: 'waiting', startedAt: null, completedAt: null, flagged: true, blockedBy: 'still waiting on resources' }), '–', '–', 'still waiting on resources'],
        ['not-reached', run({ status: 'not-reached', startedAt: null, completedAt: null, flagged: true, blockedBy: 'not reached (trigger)' }), '–', '–', 'not reached (trigger)'],
    ])('shows the %s run timing', (_name, input, started, finished, blockedBy) => {
        const html = cell({ kind: 'villager', run: input, copies: [] })
        expect(textOf(html, 'step-started')).toBe(started)
        expect(textOf(html, 'step-finished')).toBe(finished)
        expect(textOf(html, 'step-blocked-by')).toBe(blockedBy)
    })

    it('shows the kind border and badge but no times when no run aligns', () => {
        const html = cell({ kind: 'military', run: null, copies: [] })
        expect(html).toContain('data-kind="military"')
        expect(html).not.toContain('step-started')
        expect(html).not.toContain('step-finished')
        expect(html).not.toContain('step-blocked-by')
        expect(html).not.toContain(styles.warn)
    })

    it('has no badge for the other kind', () => {
        expect(cell({ kind: 'other', run: null, copies: [] })).not.toContain('step-kind-badge')
        expect(cell({ kind: 'economy', run: null, copies: [] })).toContain('step-kind-badge')
    })

    it('marks the cell stale only while stale', () => {
        expect(has(cell({ kind: 'villager', run: run(), copies: [] }, true), 'data-stale="true"')).toBe(true)
        expect(has(cell({ kind: 'villager', run: run(), copies: [] }, false), 'data-stale')).toBe(false)
    })

    it('renders a skipped run with its wait and skip text and no warning background, however long it waited', () => {
        const skipped = run({ status: 'skipped', startedAt: null, completedAt: null, skippedAt: 95, waitSeconds: 75, longWait: true, blockedBy: 'skipped at 1:35 (villagers)' })
        const html = cell({ kind: 'villager', run: skipped, copies: [] })
        expect([textOf(html, 'step-finished'), textOf(html, 'step-waited'), textOf(html, 'step-blocked-by')]).toEqual(['–', '1:15', 'skipped at 1:35 (villagers)'])
        expect(html).not.toContain(styles.warn)
        expect(cell({ kind: 'villager', run: { ...skipped, status: 'waiting' }, copies: [] })).toContain(styles.warn)
    })

    it('takes its tone classes from annotationToneClass', () => {
        const flagged = run({ flagged: true, status: 'waiting' })
        const html = cell({ kind: 'villager', run: flagged, copies: [] }, true)
        expect(html).toContain(annotationToneClass(flagged, true))
    })

    it.each<[string, StepRun]>([
        ['completed', run()],
        ['in-progress', run({ status: 'in-progress', completedAt: null })],
    ])('renders the %s times through StepTimes', (_name, input) => {
        const times = renderToStaticMarkup(createElement(StepTimes, { run: input, labelled: true }))
        expect(textOf(times, 'step-started')).toBe(formatStepTime(input.startedAt))
        expect(textOf(times, 'step-finished')).toBe(finishedText(input))
        expect(cell({ kind: 'villager', run: input, copies: [] })).toContain(times)
    })

    it.each<[boolean, boolean]>([
        [true, true],
        [false, false],
    ])('labelled %s shows the Started and Finished labels: %s', (labelled, expected) => {
        const times = renderToStaticMarkup(createElement(StepTimes, { run: run(), labelled }))
        expect(times.includes('Started')).toBe(expected)
        expect(times.includes('Finished')).toBe(expected)
        expect(textOf(times, 'step-started')).toBe('1:05')
        expect(textOf(times, 'step-finished')).toBe('2:05')
    })

    it('labels the completed run cell and keeps the value spans bare', () => {
        const html = cell({ kind: 'villager', run: run({ waitSeconds: 75 }), copies: [] })
        expect(html).toContain('Started')
        expect(html).toContain('Finished')
        expect(html).toContain('Waited')
        expect(textOf(html, 'step-waited')).toBe('1:15')
    })

    it.each<[string, StepRun]>([
        ['waiting', run({ status: 'waiting', startedAt: null, completedAt: null, waitSeconds: 75 })],
        ['not-reached', run({ status: 'not-reached', startedAt: null, completedAt: null, waitSeconds: 75 })],
    ])('reads still waiting without a Waited label for a %s run', (_name, input) => {
        const html = cell({ kind: 'villager', run: input, copies: [] })
        expect(textOf(html, 'step-waited')).toBe('still waiting')
        expect(html).not.toContain('Waited')
    })
})

describe('StepTable run cells', () => {
    const catalog = buildOrderCatalog(loadGameData('english'))
    const parsed = parseBuildOrderText('start -> sheep\nproduce villager from capital-town-center -> sheep\nbuild house with 1 from sheep\nbuild house with 1 from sheep')
    if (!parsed.ok) throw new Error('fixture must parse')
    const annotations: BuildAnnotations = {
        stale: false,
        steps: [
            { kind: 'villager', run: run({ runStep: 0, longWait: true, waitSeconds: 60 }), copies: [] },
            { kind: 'building', run: null, copies: [] },
            { kind: 'building', run: run({ runStep: 1, waitSeconds: 59.9, longWait: false }), copies: [] },
        ],
    }
    const render = (props: { annotations?: BuildAnnotations | null; activeStep?: number | null }) =>
        renderToStaticMarkup(createElement(StepTable, { order: parsed.order, catalog, onChange: () => {}, openRows: [], onOpenRowsChange: () => {}, ...props }))
    const rows = (html: string) => html.split('data-testid="step-row"').slice(1)

    it('renders no run cell or kind without annotations', () => {
        expect(parsed.order.steps.length).toBeGreaterThan(1)
        const html = render({ annotations: null })
        expect(html).not.toContain('step-run')
        expect(html).not.toContain('data-kind')
    })

    it('puts a run cell first in each row and marks only the long wait', () => {
        const [first, second, third] = rows(render({ annotations }))
        expect(first).toContain('data-long-wait="true"')
        expect(first).toContain('data-run-step="0"')
        expect(first.indexOf('step-run')).toBeLessThan(first.indexOf('step-trigger-kind'))
        expect(second).toContain('data-kind="building"')
        expect(second).not.toContain('data-status')
        expect(second).not.toContain('data-long-wait')
        expect(second).not.toContain('step-started')
        expect(third).toContain('data-run-step="1"')
        expect(third).not.toContain('data-long-wait')
    })

    it('keeps the start row cell empty and renders no legend with annotations', () => {
        const html = render({ annotations })
        const start = html.slice(html.indexOf('step-start-row'), html.indexOf('step-row'))
        expect(start).not.toContain('step-run')
        expect(/^step-start-row"><td><\/td>/.test(start)).toBe(true)
        expect(html).toContain('step-run')
        expect(html).not.toContain('step-kind-legend')
    })

    it.each<[string, number | null, (string | null)[]]>([
        ['the second run step', 1, [null, null, 'true']],
        ['the first run step', 0, ['true', null, null]],
        ['no active step', null, [null, null, null]],
        ['a run step no row has', 5, [null, null, null]],
    ])('marks active only the row whose run step is %s', (_name, activeStep, expected) => {
        const rowHtml = rows(render({ annotations, activeStep }))
        expect(rowHtml.map((r) => (r.includes('data-active="true"') ? 'true' : null))).toEqual(expected)
        expect(rowHtml.map((r) => (r.includes('table-active') ? 'true' : null))).toEqual(expected)
    })
})
