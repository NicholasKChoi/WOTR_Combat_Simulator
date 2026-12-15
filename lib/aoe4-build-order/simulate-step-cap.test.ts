import { describe, expect, it } from 'vitest'
import { costlySimulateBuild } from './cap-test-helpers'
import type { BuildOrder } from './model'
import { expandedStepCount } from './repeat'
import { SIM_INPUT_BOUNDS, buildOrderCatalog, checkBuildOrder } from './schema'
import { simulateBuildOrder } from './simulate'
import { ENGLISH, inputsFor, noneNegative } from './test-helpers'

const STEP_CAP = SIM_INPUT_BOUNDS.steps.max
const CUT = 200
const RUNS = 5
const catalog = buildOrderCatalog(ENGLISH)
const inputs = inputsFor(ENGLISH, { durationSeconds: SIM_INPUT_BOUNDS.durationSeconds.max })
const full = costlySimulateBuild(STEP_CAP)
const cut = costlySimulateBuild(CUT)

// The fastest of several runs after a warm-up run, so one slow run does not decide it.
function fastestMs(order: BuildOrder): number {
    simulateBuildOrder(order, ENGLISH, inputs)
    let fastest = Infinity
    for (let run = 0; run < RUNS; run += 1) {
        const started = performance.now()
        simulateBuildOrder(order, ENGLISH, inputs)
        fastest = Math.min(fastest, performance.now() - started)
    }
    return fastest
}

describe('the costly build at the step cap', () => {
    it.each([
        ['the full build', full, STEP_CAP],
        ['the cut', cut, CUT],
    ])('%s passes the check with its steps after repeats and holds reaction, repeated build and produce steps', (_label, order, expanded) => {
        expect(expandedStepCount(order.steps)).toBe(expanded)
        expect(checkBuildOrder(order, catalog).ok).toBe(true)
        expect(order.steps.some((step) => step.reaction === true)).toBe(true)
        expect(order.steps.some((step) => step.action === 'build' && (step.repeat ?? 1) > 1)).toBe(true)
        expect(order.steps.some((step) => step.action === 'produce')).toBe(true)
    })

    it(`takes at most ${STEP_CAP / CUT} times as long as its ${CUT}-step cut, the step ratio`, () => {
        const ratio = fastestMs(full) / fastestMs(cut)
        expect(ratio).toBeLessThanOrEqual(STEP_CAP / CUT)
    }, 60_000)

    it('gives the same result twice and never a negative stock', () => {
        const first = simulateBuildOrder(full, ENGLISH, inputs)
        expect(simulateBuildOrder(full, ENGLISH, inputs)).toStrictEqual(first)
        noneNegative(first)
    }, 60_000)
})
