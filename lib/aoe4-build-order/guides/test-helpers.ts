import type { BuildStep } from '../model'
import { ENGLISH, buildOrder } from '../test-helpers'
import { compareGuide } from './compare'
import type { CheckpointResult, GuideComparison } from './compare'
import type { Checkpoint, Guide } from './guide-schema'

export type Step<A extends BuildStep['action']> = Extract<BuildStep, { action: A }>
export type Of<K extends Checkpoint['kind']> = Extract<Checkpoint, { kind: K }>

export const FEUDAL: Of<'age'> = { id: 'feudal', at: 240, kind: 'age', age: 2 }

// Most guides here hold only the checkpoint under test beside the age 2 one every guide has.
export function guideOf(steps: BuildStep[], checkpoints: Checkpoint[] = [], changes: Partial<Guide> = {}): Guide {
    const url = 'https://example.com/guide'
    return {
        slug: 'test-guide',
        title: 'Test guide',
        url,
        patch: 'any',
        readAt: '2027-01-01',
        role: 'calibration',
        build: { ...buildOrder(steps), source: url },
        checkpoints: [...checkpoints, ...(checkpoints.some((checkpoint) => checkpoint.kind === 'age' && checkpoint.age === 2) ? [] : [FEUDAL])],
        notExpressed: [],
        choices: [],
        ...changes,
    }
}

export const house = (changes: Partial<Step<'build'>> = {}): Step<'build'> => ({ action: 'build', building: 'house', from: 'sheep', ...changes })

/** A checkpoint result with chosen values, for what reads comparisons without running a guide. */
export function resultOf(checkpoint: Checkpoint, guideValue: number, simValue: number | null, status: CheckpointResult['status']): CheckpointResult {
    return { checkpoint, guideValue, simValue, difference: simValue === null ? null : simValue - guideValue, tolerance: null, status }
}

const ANY_RUN = compareGuide(guideOf([]), ENGLISH).result

export function comparisonOf(checkpoints: CheckpointResult[], changes: Partial<Guide> = {}, problems: string[] = []): GuideComparison {
    return { guide: guideOf([], checkpoints.map(({ checkpoint }) => checkpoint), changes), result: ANY_RUN, checkpoints, problems }
}
