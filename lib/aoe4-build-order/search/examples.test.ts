import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildOrderCatalog, resolveSimInputs } from '../schema'
import { simulateBuildOrder } from '../simulate'
import { ENGLISH } from '../test-helpers'
import { textToBuildOrder } from '../text-to-build'
import { searchBuilds } from './optimize'
import type { SearchOutcome } from './optimize'
import { expandSearchTemplate, parseSearchTemplate } from './template'
import type { SearchPoint, SearchTemplate } from './template'

const SEARCH_DIR = new URL('../../../data/aoe4-build-order/search/', import.meta.url)
const SEARCH_TIMEOUT_MS = 60_000
const catalog = buildOrderCatalog(ENGLISH)

interface Example {
    name: string
    file: string
    templateName: string
    // Grid of every hole in declaration order, as the hand search used it.
    holes: Record<string, number[]>
    // The search's best on the hand search, scored here through the same template.
    handBest: SearchPoint
    // The guide build's values, which the template starts from.
    start: SearchPoint
    // Latest Feudal time in seconds the template allows: the guide's, plus its tolerance when the guide gives one.
    feudalDeadline: number
    budget: number
}

const range = (from: number, to: number, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)

const EXAMPLES: Example[] = [
    {
        name: '1TC Council Hall',
        file: 'english-1tc-council-hall.search.txt',
        templateName: 'English 1TC Council Hall (aoeivbuilds 259)',
        holes: { F: range(5, 10), W: range(4, 24, 2), B: [0, 240, 300, 360, 420, 480], R: [0, 2, 4, 6], farms: range(2, 6), barracks: range(1, 3) },
        handBest: { F: 8, W: 16, B: 240, R: 6, farms: 4, barracks: 1 },
        start: { F: 7, W: 18, B: 240, R: 6, farms: 4, barracks: 1 },
        feudalDeadline: 280,
        budget: 400,
    },
    {
        name: '2TC Abbey of Kings',
        file: 'english-2tc-abbey.search.txt',
        templateName: 'English 2TC Abbey of Kings (macromindgg english-2-tc)',
        holes: {
            F: range(6, 14),
            W: [4, 6, 8, 10, 12, 14, 16, 18, 20, 24],
            B: [0, 240, 300, 360, 420, 480],
            R: range(0, 10, 2),
            farms: range(2, 6),
            barracks: range(1, 3),
            D: range(4, 8),
            S: range(3, 5),
            R2: [0, 2, 4, 6, 8],
        },
        handBest: { F: 7, W: 14, B: 420, R: 6, farms: 6, barracks: 1, D: 7, S: 5, R2: 4 },
        // macromindgg english-2-tc (Patch 17.0, updated 30 Nov 2026): Feudal at 4:45, TC2 placed at 4:55, both +-30 s.
        start: { F: 10, S: 4, D: 8, B: 420, W: 14, R: 6, farms: 6, barracks: 1, R2: 4 },
        feudalDeadline: 315,
        budget: 400,
    },
]

function load(example: Example): SearchTemplate {
    const parsed = parseSearchTemplate(readFileSync(new URL(example.file, SEARCH_DIR), 'utf8'), ENGLISH)
    if (parsed.ok === false) throw new Error(JSON.stringify(parsed.issues))
    return parsed.template
}

function withStart(template: SearchTemplate, point: SearchPoint): SearchTemplate {
    return { ...template, holes: template.holes.map((hole) => ({ ...hole, start: point[hole.name] })) }
}

function startPoint(template: SearchTemplate): SearchPoint {
    return Object.fromEntries(template.holes.map((hole) => [hole.name, hole.start]))
}

// The score path the optimizer uses, for one point: a budget-1 search evaluates only its start candidate.
function scoreAt(template: SearchTemplate, point: SearchPoint) {
    return searchBuilds(withStart(template, point), ENGLISH, { budget: 1 }).candidates[0].breakdown
}

function simulatedText(text: string) {
    const order = textToBuildOrder(text, catalog)
    if (order.ok === false) throw new Error(JSON.stringify(order.issues))
    const resolved = resolveSimInputs({ durationSeconds: 1200 }, ENGLISH)
    if (resolved.ok === false) throw new Error(JSON.stringify(resolved.issues))
    return { order: order.order, result: simulateBuildOrder(order.order, ENGLISH, resolved.inputs) }
}

function simulatedAt(template: SearchTemplate, point: SearchPoint) {
    const expanded = expandSearchTemplate(template, point)
    if (expanded.ok === false) throw new Error(expanded.reason)
    return { text: expanded.text, ...simulatedText(expanded.text) }
}

type Simulated = ReturnType<typeof simulatedText>

function lastNonReactionStatus({ order, result }: Simulated) {
    const last = result.steps.findLast((timing) => order.steps[timing.source].reaction !== true)
    return last?.status
}

const searched = new Map<string, SearchOutcome & { simulated: Simulated }>()

function searchedBest(example: Example) {
    const cached = searched.get(example.name)
    if (cached !== undefined) return cached
    const outcome = searchBuilds(load(example), ENGLISH, { seed: 1, budget: example.budget })
    if (outcome.bestText === null) throw new Error(`no candidate passed: ${JSON.stringify(outcome.candidates[0].breakdown.rejection)}`)
    const found = { ...outcome, simulated: simulatedText(outcome.bestText) }
    searched.set(example.name, found)
    return found
}

function feudalAt(outcome: SearchOutcome) {
    return outcome.best?.breakdown.ages.find((reached) => reached.age === 2)?.reachedAt
}

describe.each(EXAMPLES)('$name template', (example) => {
    const template = load(example)

    it('has the design directives and the hand search grids', () => {
        expect(template.name).toBe(example.templateName)
        expect(template.durationSeconds).toBe(1200)
        expect(template.score).toEqual({ category: 'military', times: [900, 1200], floatWeight: 4, floatFrom: 480, floatTo: 960 })
        expect(template.constraints).toEqual({ ages: [{ age: 2, by: example.feudalDeadline }], stallSeconds: 120 })
        expect(template.budget).toBe(1500)
        expect(Object.fromEntries(template.holes.map((hole) => [hole.name, hole.values]))).toEqual(example.holes)
    })

    it('starts at the guide values', () => {
        expect(startPoint(template)).toEqual(example.start)
    })

    it('has a hand-best point inside every hole list that the template accepts', () => {
        for (const hole of template.holes) expect(hole.values, hole.name).toContain(example.handBest[hole.name])
        const breakdown = scoreAt(template, example.handBest)
        expect(breakdown.score, JSON.stringify(breakdown.rejection)).toEqual(expect.any(Number))
    })

    it('expands to text the parser accepts at every hole value that writes a count or ends a list', () => {
        const start = startPoint(template)
        for (const hole of template.holes) {
            for (const value of new Set([hole.values[0], hole.values.at(-1)!, ...hole.values.filter((candidate) => candidate === 0)])) {
                const expanded = expandSearchTemplate(template, { ...start, [hole.name]: value })
                expect(expanded.ok, `${hole.name}=${value}`).toBe(true)
                if (expanded.ok) expect(textToBuildOrder(expanded.text, catalog).ok, `${hole.name}=${value}`).toBe(true)
            }
        }
    })

    it('accepts the largest tail within the step limit', () => {
        const largest = { ...startPoint(template), farms: Math.max(...example.holes.farms), barracks: Math.max(...example.holes.barracks) }
        const expanded = expandSearchTemplate(template, largest)
        if (expanded.ok === false) throw new Error(expanded.reason)
        const parsed = textToBuildOrder(expanded.text, catalog)
        expect(parsed.ok ? [] : parsed.issues).toEqual([])
    })

    it('writes the skip suffix on every rebalance move', () => {
        const { text } = simulatedAt(template, startPoint(template))
        const moves = text.split('\n').filter((line) => line.startsWith('when food >= 400 move'))
        expect(moves.length).toBeGreaterThan(0)
        for (const line of moves) expect(line).toMatch(/ skip after \d+s$/)
    })

    it('keeps a tail that outlasts the run at the hand-best point', () => {
        const simulated = simulatedAt(template, example.handBest)
        expect(lastNonReactionStatus(simulated)).not.toBe('completed')
    })

    it('starts below the hand-best point and searches to at least its score', { timeout: SEARCH_TIMEOUT_MS }, () => {
        const hand = scoreAt(template, example.handBest)
        expect(hand.score).toEqual(expect.any(Number))
        const start = scoreAt(template, example.start)
        expect(start.score ?? -Infinity).toBeLessThan(hand.score!)
        const outcome = searchedBest(example)
        expect(outcome.best?.breakdown.score).toBeGreaterThanOrEqual(hand.score!)
    })

    it('keeps a tail that outlasts the run at the search best', { timeout: SEARCH_TIMEOUT_MS }, () => {
        expect(lastNonReactionStatus(searchedBest(example).simulated)).not.toBe('completed')
    })

    it('reaches Feudal by the deadline', { timeout: SEARCH_TIMEOUT_MS }, () => {
        expect(feudalAt(searchedBest(example))).toBeLessThanOrEqual(example.feudalDeadline)
    })
})

function stepTiming({ order, result }: Simulated, matches: (step: Simulated['order']['steps'][number]) => boolean) {
    const timing = result.steps.find((candidate) => matches(order.steps[candidate.source]))
    if (timing === undefined) throw new Error('step not found')
    return timing
}

const peak = (values: number[]) => Math.max(...values)

describe('2TC Abbey of Kings template guide steps', () => {
    const example = EXAMPLES[1]
    const template = load(example)
    const stoneMove = (step: Simulated['order']['steps'][number]) => step.action === 'move' && step.from === 'sheep' && step.to === 'stone'

    it.each(example.holes.S)('makes %i stone miners: one rallied and the rest moved from sheep', (miners) => {
        const simulated = simulatedAt(template, { ...startPoint(template), S: miners })
        const move = simulated.order.steps.find(stoneMove)
        expect(move).toMatchObject({ count: miners - 1 })
        expect(stepTiming(simulated, stoneMove).status).toBe('completed')
        expect(peak(simulated.result.gatherers.stone)).toBe(miners)
    })

    it('keeps the stone-to-wood move in front of the second town center', () => {
        const { text } = simulatedAt(template, startPoint(template))
        const lines = text.split('\n')
        const move = lines.indexOf('when stone >= 300 move all stone to wood')
        expect(move).toBeGreaterThan(-1)
        expect(move).toBeLessThan(lines.findIndex((line) => line.startsWith('build town-center')))
    })

    it('reaches Feudal within 30 s of 4:45', { timeout: SEARCH_TIMEOUT_MS }, () => {
        expect(Math.abs(feudalAt(searchedBest(example))! - 285)).toBeLessThanOrEqual(30)
    })

    const townCenterBuild = (step: Simulated['order']['steps'][number]) => step.action === 'build' && step.building === 'town-center'

    it('places the second town center within 30 s of 4:55', { timeout: SEARCH_TIMEOUT_MS }, () => {
        const placed = stepTiming(searchedBest(example).simulated, townCenterBuild).startedAt!
        expect(Math.abs(placed - 295)).toBeLessThanOrEqual(30)
    })

    it('leaves no stone floating from 30 s after the second town center is placed', { timeout: SEARCH_TIMEOUT_MS }, () => {
        const { simulated } = searchedBest(example)
        const placed = stepTiming(simulated, townCenterBuild).startedAt!
        const { times, floating } = simulated.result
        const after = times.flatMap((time, index) => (time >= placed + 30 ? [floating.stone[index]] : []))
        expect(peak(after)).toBeLessThanOrEqual(50)
    })
})
