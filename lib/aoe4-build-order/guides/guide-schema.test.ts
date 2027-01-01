import { describe, expect, it } from 'vitest'
import { guideFileSchema } from './guide-schema'

const URL = 'https://example.com/guide'
const FEUDAL = { id: 'feudal', at: 240, kind: 'age', age: 2 }
const WOOD = { id: 'wood', at: 300, kind: 'gatherers', resource: 'wood', count: 8 }
const CASTLE = { id: 'castle', at: 600, kind: 'age', age: 3 }
const EARLY = { id: 'villagers', at: 140, kind: 'villagers', count: 13 }
const EXCEPTION = { value: 20, cause: 'older-patch', reason: 'written for an older patch' }

function guide(changes: object = {}): object {
    return {
        slug: 'a-guide-2tc',
        title: 'A guide',
        url: URL,
        patch: 'Season 13',
        readAt: '2027-01-01',
        role: 'calibration',
        build: { civ: 'english', name: 'A guide', source: URL, start: { rally: 'sheep' }, steps: [] },
        checkpoints: [EARLY, FEUDAL, WOOD, CASTLE],
        notExpressed: [],
        choices: [],
        ...changes,
    }
}

// The guide with its last checkpoint changed.
const withLast = (changes: object) => guide({ checkpoints: [EARLY, FEUDAL, WOOD, { ...CASTLE, ...changes }] })
const withTolerance = (changes: object) => withLast({ tolerance: { ...EXCEPTION, ...changes } })

describe('guideFileSchema', () => {
    it.each([
        ['only the required fields', guide()],
        ['an aoe4guides.com apiUrl', guide({ apiUrl: 'https://aoe4guides.com/api/builds/reinDv5vkVX6KUny571E' })],
        ['autoHouses', guide({ inputs: { autoHouses: false } })],
        ['a tolerance exception', withTolerance({})],
        ['two checkpoints with equal at', withLast({ at: WOOD.at })],
        ['an at of 3600', withLast({ at: 3600 })],
    ])('accepts a guide with %s', (_, file) => {
        expect(guideFileSchema.safeParse(file).error?.issues ?? []).toEqual([])
    })

    it.each([
        ['an unknown key', guide({ note: 'x' }), ': Unrecognized key: "note"'],
        ['an unknown key on a tolerance', withTolerance({ note: 'x' }), 'checkpoints.3.tolerance: Unrecognized key: "note"'],
        ['an unknown key on inputs', guide({ inputs: { walkSeconds: 4 } }), 'inputs: Unrecognized key: "walkSeconds"'],
        ['a build.source other than its url', guide({ url: `${URL}/2` }), 'build.source: '],
        ['an http url', guide({ url: 'http://a.com', build: { civ: 'english', name: 'x', source: 'http://a.com', steps: [] } }), 'url: '],
        ['an apiUrl on another site', guide({ apiUrl: 'https://example.com/api/builds/abc' }), 'apiUrl: '],
        ['an apiUrl with no id', guide({ apiUrl: 'https://aoe4guides.com/api/builds/' }), 'apiUrl: '],
        ['a slug that is not kebab-case', guide({ slug: 'A_guide' }), 'slug: '],
        ['a readAt that is not YYYY-MM-DD', guide({ readAt: '1/1/2027' }), 'readAt: '],
        ['three checkpoints', guide({ checkpoints: [EARLY, FEUDAL, WOOD] }), 'checkpoints: Too small'],
        ['a checkpoint id that is not kebab-case', withLast({ id: 'Castle Age' }), 'checkpoints.3.id: '],
        ['two checkpoints with one id', withLast({ id: 'wood' }), 'checkpoints: checkpoint ids must be unique'],
        ['a fractional at', withLast({ at: 600.5 }), 'checkpoints.3.at: '],
        ['a negative at', guide({ checkpoints: [{ ...EARLY, at: -1 }, FEUDAL, WOOD, CASTLE] }), 'checkpoints.0.at: '],
        ['an at over 3600', withLast({ at: 3601 }), 'checkpoints.3.at: '],
        ['an at that decreases', withLast({ at: 299 }), 'checkpoints: checkpoints must be in order of at'],
        ['no age 2 checkpoint', guide({ checkpoints: [EARLY, { ...FEUDAL, age: 4 }, WOOD, CASTLE] }), 'checkpoints: exactly one checkpoint must be age 2'],
        ['two age 2 checkpoints', withLast({ age: 2 }), 'checkpoints: exactly one checkpoint must be age 2'],
        ['a tolerance value of 0', withTolerance({ value: 0 }), 'checkpoints.3.tolerance.value: '],
        ['a fractional tolerance value', withTolerance({ value: 1.5 }), 'checkpoints.3.tolerance.value: '],
        ['an empty tolerance reason', withTolerance({ reason: '' }), 'checkpoints.3.tolerance.reason: '],
        ['a tolerance on banked', guide({ checkpoints: [EARLY, FEUDAL, WOOD, { id: 'bank', at: 600, kind: 'banked', resource: 'food', amount: 400, tolerance: EXCEPTION }] }), 'checkpoints.3: Unrecognized key: "tolerance"'],
    ])('rejects %s', (_, file, issue) => {
        const issues = guideFileSchema.safeParse(file).error?.issues ?? []
        expect(issues.map(({ path, message }) => `${path.join('.')}: ${message}`)).toEqual([expect.stringContaining(issue)])
    })

    it.each([
        ['age', { age: 3 }],
        ['building', { building: 'house', event: 'started', instance: 2 }],
        ['tech', { tech: 'wheelbarrow', event: 'completed' }],
        ['unit', { unit: 'spearman', count: 2 }],
        ['villagers', { count: 30 }],
        ['gatherers', { resource: 'gold', count: 2 }],
        ['banked', { resource: 'food', amount: 400 }],
    ])('rejects only the unknown key on a checkpoint of kind %s', (kind, fields) => {
        const last = { id: 'last', at: 600, kind, ...fields, note: 'x' }
        const { error } = guideFileSchema.safeParse(guide({ checkpoints: [EARLY, FEUDAL, WOOD, last] }))
        expect(error?.issues).toMatchObject([{ path: ['checkpoints', 3], message: 'Unrecognized key: "note"' }])
    })
})
