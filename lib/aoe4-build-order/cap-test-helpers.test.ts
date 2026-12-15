import { describe, expect, it } from 'vitest'
import { worstCaseBuild, worstCaseStart, worstCaseStep } from './cap-test-helpers'
import { NODE_REFS, RESOURCE_KINDS } from './model'
import type { BuildStart, BuildStep, NodeRef } from './model'
import { formatBuildOrderText, formatBuildStep } from './parse-text'
import { SIM_INPUT_BOUNDS, buildOrderCatalog, checkBuildOrder } from './schema'
import { ENGLISH } from './test-helpers'
import { textToBuildOrder } from './text-to-build'

const catalog = buildOrderCatalog(ENGLISH)
const top = (key: keyof typeof SIM_INPUT_BOUNDS) => SIM_INPUT_BOUNDS[key].max

const passes = (step: BuildStep) => checkBuildOrder({ civ: 'english', name: 'one', start: { rally: 'sheep' }, steps: [step] }, catalog).ok

// The length of the longest candidate that passes the check, trying the longest first.
function longestValid(candidates: BuildStep[], measure: (step: BuildStep) => number): number {
    const sorted = [...candidates].sort((a, b) => measure(b) - measure(a))
    const found = sorted.find(passes)
    if (found === undefined) throw new Error('no candidate passes')
    return measure(found)
}

// Every value each field can take from the catalog, numbers at their bound max, checked only by checkBuildOrder; every
// step carries skipAfterSeconds, which any action takes.
function everyAction(): BuildStep[] {
    const { buildings, units, techs } = catalog
    const walkSeconds = top('walkSeconds')
    const instance = top('instance')
    const steps: object[] = [
        ...buildings.flatMap((producer) =>
            units.flatMap((unit) => [
                { action: 'produce', producer, instance, unit, count: top('count') },
                ...NODE_REFS.map((rally) => ({ action: 'produce', producer, instance, unit, count: top('count'), rally, walkSeconds })),
            ]),
        ),
        ...buildings.map((producer) => ({ action: 'pause', producer, instance })),
        ...buildings.flatMap((building) => NODE_REFS.flatMap((from) => NODE_REFS.map((then) => ({ action: 'build', building, builders: top('builders'), from, then, walkSeconds })))),
        ...NODE_REFS.flatMap((from) => NODE_REFS.flatMap((to) => [top('count'), 'all'].map((count) => ({ action: 'move', count, from, to, walkSeconds })))),
        ...buildings.flatMap((producer) => NODE_REFS.map((to) => ({ action: 'rally', producer, instance, to, walkSeconds }))),
        ...techs.flatMap((tech) => [{ action: 'research', tech }, ...buildings.map((at) => ({ action: 'research', tech, at }))]),
    ]
    return steps.map((step) => ({ ...step, skipAfterSeconds: top('skipAfterSeconds') })) as BuildStep[]
}

function everyTrigger(): BuildStep[] {
    const pause = { action: 'pause', producer: 'capital-town-center' }
    const triggers: object[] = [
        { trigger: { kind: 'time', seconds: top('triggerSeconds') } },
        { trigger: { kind: 'villagers', count: top('triggerCount') } },
        ...NODE_REFS.flatMap((node) => [{ trigger: { kind: 'depleted', node } }, { trigger: { kind: 'depleted', node }, reaction: true }]),
        ...RESOURCE_KINDS.map((resource) => ({ trigger: { kind: 'bank', resource, atLeast: top('triggerAtLeast') } })),
    ]
    return triggers.map((trigger) => ({ ...trigger, ...pause }) as BuildStep)
}

function* compositions(total: number, parts: number): Generator<number[]> {
    if (parts === 1) {
        yield [total]
        return
    }
    for (let first = 0; first <= total; first += 1) {
        for (const rest of compositions(total - first, parts - 1)) yield [first, ...rest]
    }
}

const binomial = (n: number, k: number): number => (k === 0 ? 1 : (binomial(n - 1, k - 1) * n) / k)
const startLength = (start: BuildStart) => formatBuildOrderText({ civ: 'english', name: '', start, steps: [] }).length

describe('the worst-case build', () => {
    const build = worstCaseBuild(catalog)

    it('has the step cap of written steps and passes the check', () => {
        expect(build.steps).toHaveLength(SIM_INPUT_BOUNDS.steps.max)
        expect(checkBuildOrder(build, catalog).ok).toBe(true)
    })

    it('starts with every node ref and a rally', () => {
        expect(Object.keys(build.start?.villagers ?? {}).sort()).toEqual([...NODE_REFS].sort())
        expect(NODE_REFS).toContain(build.start?.rally)
    })

    it('fits its paste text within the text cap and converts it back with no issue', () => {
        const text = formatBuildOrderText(build)
        expect(text.length).toBeLessThanOrEqual(SIM_INPUT_BOUNDS.textChars.max)
        expect(textToBuildOrder(text, catalog)).toMatchObject({ ok: true })
    })
})

describe('worstCaseStep', () => {
    it('is the longest valid paste line of any trigger and any action', () => {
        const step = worstCaseStep(catalog)
        const pauseLength = formatBuildStep({ action: 'pause', producer: 'capital-town-center' }).length
        const triggerLength = longestValid(everyTrigger(), (found) => formatBuildStep(found).length - pauseLength)
        const actionLength = longestValid(everyAction(), (found) => formatBuildStep(found).length)
        expect(passes(step)).toBe(true)
        expect(formatBuildStep(step).length).toBe(triggerLength + actionLength)
    })

    it('carries skipAfterSeconds at its widest, written last on its paste line', () => {
        const step = worstCaseStep(catalog)
        expect(step.skipAfterSeconds).toBe(top('skipAfterSeconds'))
        expect(formatBuildStep(step).endsWith(` skip after ${top('skipAfterSeconds')}s`)).toBe(true)
    })
})

describe('worstCaseStart', () => {
    it('gives the longest start line of any start that passes the check', () => {
        const total = catalog.startVillagerTotal
        expect(binomial(total + NODE_REFS.length - 1, total)).toBeLessThan(100_000)
        let longest = 0
        for (const counts of compositions(total, NODE_REFS.length)) {
            const villagers = Object.fromEntries(NODE_REFS.map((ref, index) => [ref, counts[index]])) as Partial<Record<NodeRef, number>>
            for (const rally of NODE_REFS) longest = Math.max(longest, startLength({ villagers, rally }))
        }
        const start = worstCaseStart(catalog)
        expect(checkBuildOrder({ civ: 'english', name: 'start', start, steps: [] }, catalog).ok).toBe(true)
        expect(startLength(start)).toBe(longest)
    })
})
