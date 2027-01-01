import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import summary from '../../../data/aoe4-build-order/guides/summary.json'
import type { BaseRules } from '../data'
import { GATHER_NODES } from '../model'
import type { BuildStep, GatherNodeId } from '../model'
import { buildOrderCatalog, checkBuildOrder } from '../schema'
import { ENGLISH, dataForCiv, digest, handValues } from '../test-helpers'
import { UNITS, compareGuide } from './compare'
import { listGuides } from './guides'
import { summarizeGuides } from './summary'

const GUIDES_DIR = new URL('../../../data/aoe4-build-order/guides/', import.meta.url)

describe('listGuides', () => {
    it('lists every guide file once, under its slug', () => {
        const files = readdirSync(GUIDES_DIR).filter((file) => file.endsWith('.json') && file !== 'summary.json')
        expect(listGuides().map(({ slug }) => `${slug}.json`).sort()).toEqual(files.sort())
    })

    it('returns a fresh array each call', () => {
        const first = listGuides()
        first.pop()
        expect(listGuides()).toHaveLength(first.length + 1)
    })

    it('includes the ENG 1TC calibration guide, whose run reaches Feudal', () => {
        const guide = listGuides().find(({ slug }) => slug === 'english-1tc')!
        expect(guide).toMatchObject({
            role: 'calibration',
            checkpoints: [
                { at: 140, kind: 'villagers', count: 13 },
                { at: 230, kind: 'villagers', count: 17 },
                { at: 230, kind: 'gatherers', resource: 'gold', count: 2 },
                { at: 240, kind: 'age', age: 2 },
                { at: 315, kind: 'villagers', count: 21 },
                { at: 360, kind: 'villagers', count: 26 },
                { at: 420, kind: 'villagers', count: 27 },
            ],
        })
        const feudal = compareGuide(guide, dataForCiv(guide.build.civ)).checkpoints.find(({ checkpoint }) => checkpoint.kind === 'age')
        expect(feudal?.simValue).toEqual(expect.any(Number))
    })
})

const townCenter = (at: number, instance: number, event: 'started' | 'completed') => ({ at, kind: 'building', building: 'town-center', instance, event })

// The 3-4 TC page's closing line, villagers up to 100 and then the Military Wing, can fall after the run ends.
const closesThreeFourTc = (step: BuildStep) =>
    step.action === 'pause' ||
    (step.action === 'research' && step.tech === 'military-wing')

describe.each([
    {
        slug: 'english-2tc',
        page: { role: 'calibration', patch: '17.0', url: 'https://macromindgg.com/build-orders/english-2-tc/' },
        autoHouses: false,
        checkpoints: [
            { at: 135, kind: 'building', building: 'abbey-of-kings', event: 'started' },
            { at: 135, kind: 'banked', resource: 'food', amount: 400 },
            { at: 135, kind: 'banked', resource: 'gold', amount: 200 },
            { at: 260, kind: 'gatherers', resource: 'stone', count: 4 },
            { at: 260, kind: 'gatherers', resource: 'wood', count: 9 },
            { at: 285, kind: 'age', age: 2 },
            { at: 285, kind: 'villagers', count: 20 },
            { at: 290, kind: 'banked', resource: 'stone', amount: 300 },
            { at: 360, kind: 'building', building: 'town-center', event: 'completed' },
            { at: 360, kind: 'villagers', count: 24 },
            { at: 480, kind: 'gatherers', resource: 'food', count: 20 },
            { at: 480, kind: 'gatherers', resource: 'gold', count: 10 },
            { at: 575, kind: 'building', building: 'the-white-tower', event: 'started' },
            { at: 575, kind: 'villagers', count: 43 },
            { at: 620, kind: 'age', age: 3 },
            { at: 620, kind: 'villagers', count: 47 },
            { at: 660, kind: 'villagers', count: 50 },
        ],
        mayNotStart: () => false,
    },
    {
        slug: 'english-1tc-council-hall',
        page: { role: 'holdout', patch: '7.0.5861 (Season 5)', url: 'https://www.aoeivbuilds.com/build_orders/259' },
        autoHouses: true,
        checkpoints: [
            { at: 150, kind: 'building', building: 'council-hall', event: 'started' },
            { at: 150, kind: 'villagers', count: 13 },
            { at: 269, kind: 'age', age: 2 },
            { at: 269, kind: 'villagers', count: 19 },
            { at: 269, kind: 'gatherers', resource: 'gold', count: 3 },
            { at: 390, kind: 'villagers', count: 25 },
            { at: 450, kind: 'villagers', count: 28 },
        ],
        mayNotStart: () => false,
    },
    {
        slug: 'abbasid-eco-wing-2tc',
        page: {
            role: 'calibration',
            patch: 'Season 11',
            url: 'https://aoe4guides.com/builds/IChzRjEYxp0swT1dkdFM',
            apiUrl: 'https://aoe4guides.com/api/builds/IChzRjEYxp0swT1dkdFM',
        },
        autoHouses: true,
        checkpoints: [
            { at: 130, kind: 'tech', tech: 'economic-wing', event: 'started' },
            { at: 236, kind: 'age', age: 2 },
            { at: 236, kind: 'villagers', count: 17 },
            { at: 236, kind: 'gatherers', resource: 'stone', count: 5 },
            { at: 275, kind: 'building', building: 'town-center', event: 'started' },
            { at: 275, kind: 'villagers', count: 21 },
        ],
        mayNotStart: () => false,
    },
    {
        slug: 'abbasid-3-4-tc',
        page: { role: 'holdout', patch: '17.0', url: 'https://macromindgg.com/build-orders/abbasid-3-4-town-center-boom/' },
        autoHouses: false,
        checkpoints: [
            { at: 140, kind: 'tech', tech: 'economic-wing', event: 'started' },
            { at: 240, kind: 'age', age: 2 },
            { at: 240, kind: 'villagers', count: 18 },
            { at: 240, kind: 'gatherers', resource: 'stone', count: 4 },
            townCenter(300, 1, 'started'),
            townCenter(330, 1, 'completed'),
            townCenter(435, 2, 'completed'),
            { at: 435, kind: 'villagers', count: 29 },
            townCenter(520, 3, 'completed'),
            { at: 520, kind: 'villagers', count: 44 },
            { at: 600, kind: 'villagers', count: 58 },
            { at: 600, kind: 'tech', tech: 'culture-wing', event: 'started' },
            { at: 700, kind: 'age', age: 3 },
            { at: 700, kind: 'villagers', count: 78 },
        ],
        mayNotStart: closesThreeFourTc,
    },
])('published guide $slug', ({ slug, page, autoHouses, checkpoints, mayNotStart }) => {
    const listed = () => listGuides().find((guide) => guide.slug === slug)!

    it('is listed with its role, patch, addresses, house setting and checkpoints', () => {
        expect(listGuides().map((guide) => guide.slug)).toContain(slug)
        const { role, patch, url, apiUrl, inputs } = listed()
        expect({ role, patch, url, apiUrl }).toEqual(page)
        expect(inputs?.autoHouses ?? true).toBe(autoHouses)
        // Tolerance exceptions are not something the page says.
        expect(listed().checkpoints.map(({ id: _id, ...said }) => ({ ...said, tolerance: undefined }))).toEqual(checkpoints)
    })

    it('reaches every checkpoint and starts every step it has to', () => {
        const guide = listed()
        const run = compareGuide(guide, dataForCiv(guide.build.civ))
        expect(run.checkpoints.filter(({ status }) => status === 'not-reached').map(({ checkpoint }) => checkpoint.id)).toEqual([])
        const unstarted = run.result.steps.filter(({ source, startedAt }) => startedAt === null && !mayNotStart(guide.build.steps[source]))
        expect(unstarted.map(({ source, copy }) => `step ${source + 1}, copy ${copy}`)).toEqual([])
    })
})

describe('the English 2 TC guide', () => {
    it('has at least its 50 villagers at 11:00, so no missing house blocks them', () => {
        const guide = listGuides().find(({ slug }) => slug === 'english-2tc')!
        const { checkpoints } = compareGuide(guide, dataForCiv(guide.build.civ))
        const last = checkpoints.find(({ checkpoint }) => checkpoint.kind === 'villagers' && checkpoint.at === 660)!
        expect(last.simValue).toBeGreaterThanOrEqual(50)
    })

    it('starts the White Tower with at most 44 villagers', () => {
        const guide = listGuides().find(({ slug }) => slug === 'english-2tc')!
        const data = dataForCiv(guide.build.civ)
        const { result } = compareGuide(guide, data)
        const tower = guide.build.steps.findIndex((step) => step.action === 'build' && step.building === 'the-white-tower')
        const { startedAt } = result.steps.find(({ source }) => source === tower)!
        expect(startedAt).toEqual(expect.any(Number))
        const sample = result.times.findLastIndex((time) => time <= startedAt!)
        const produced = result.unitsProduced.filter(({ baseId }) => baseId === 'villager').reduce((sum, { counts }) => sum + counts[sample], 0)
        expect(buildOrderCatalog(data).startVillagerTotal + produced).toBeLessThanOrEqual(44)
    })
})

describe('the Abbasid 3-4 TC guide', () => {
    it('has a step for the Military Wing', () => {
        const { build } = listGuides().find(({ slug }) => slug === 'abbasid-3-4-tc')!
        expect(build.steps).toContainEqual({ action: 'research', tech: 'military-wing' })
    })
})

const compareAll = () => listGuides().map((guide) => compareGuide(guide, dataForCiv(guide.build.civ)))

describe('the set of guides', () => {
    it('has 4 to 6 guides', () => {
        expect(listGuides().length).toBeGreaterThanOrEqual(4)
        expect(listGuides().length).toBeLessThanOrEqual(6)
    })

    it.each([
        ['english-2tc', 'https://macromindgg.com/build-orders/english-2-tc/', 'calibration'],
        ['english-1tc', 'https://aoe4guides.com/builds/reinDv5vkVX6KUny571E', 'calibration'],
        ['abbasid-eco-wing-2tc', 'https://aoe4guides.com/builds/IChzRjEYxp0swT1dkdFM', 'calibration'],
        ['english-1tc-council-hall', 'https://www.aoeivbuilds.com/build_orders/259', 'holdout'],
        ['abbasid-3-4-tc', 'https://macromindgg.com/build-orders/abbasid-3-4-town-center-boom/', 'holdout'],
    ])('has %s, from %s, as a %s guide', (slug, url, role) => {
        expect(listGuides()).toContainEqual(expect.objectContaining({ slug, url, role }))
    })

    it('has at least two holdout guides', () => {
        expect(listGuides().filter(({ role }) => role === 'holdout').length).toBeGreaterThanOrEqual(2)
    })

    it('has a guide with a Castle Age checkpoint', () => {
        expect(listGuides().flatMap(({ checkpoints }) => checkpoints)).toContainEqual(expect.objectContaining({ kind: 'age', age: 3 }))
    })

    // A build changes only when its transcription was wrong, never to bring a checkpoint closer.
    it('keeps the build and inputs each guide was transcribed with', () => {
        expect(Object.fromEntries(listGuides().map(({ slug, build, inputs }) => [slug, digest({ build, inputs })]))).toEqual({
            'english-1tc': 'd92e0ef4886db088',
            'english-2tc': '58eae094bd96bbeb',
            'english-1tc-council-hall': '44748fd19f64cc72',
            'abbasid-eco-wing-2tc': 'd54cb11d7e37a114',
            'abbasid-3-4-tc': 'd360d3ee276d9f50',
        })
    })

    it('has the committed summary', () => {
        expect(summary).toEqual(summarizeGuides(compareAll(), ENGLISH.source.patch))
    })
})

// A miss as an exception states it: seconds rounded up to a multiple of 5, villagers as they are.
const exceptionValue = (difference: number, unit: 'seconds' | 'villagers') =>
    unit === 'seconds' ? Math.ceil(Math.abs(difference) / 5) * 5 : Math.abs(difference)

describe('tolerance exceptions', () => {
    it.each([
        ['a late miss between two multiples of 5 up', 33, 'seconds', 35],
        ['an early miss up in size', -16, 'seconds', 20],
        ['a miss on a multiple of 5 to itself', 40, 'seconds', 40],
        ['a villager miss to itself', -3, 'villagers', 3],
    ] as const)('round %s', (_, difference, unit, value) => {
        expect(exceptionValue(difference, unit)).toBe(value)
    })

    it('are each the size of their miss', () => {
        const excepted = compareAll().flatMap(({ guide, checkpoints }) =>
            checkpoints.flatMap(({ checkpoint, difference }) => {
                const value = checkpoint.kind === 'banked' ? undefined : checkpoint.tolerance?.value
                return value === undefined ? [] : [{ name: `${guide.slug}/${checkpoint.id}`, value, rounded: exceptionValue(difference!, UNITS[checkpoint.kind]!) }]
            }),
        )
        expect(excepted).not.toEqual([])
        expect(excepted.filter(({ value, rounded }) => value !== rounded)).toEqual([])
    })
})

// The gather and walk numbers before any was fitted to guides. Every drop-off was 0.
const UNFITTED_WALK = 5
const UNFITTED_NODES: Record<GatherNodeId, { rate: number; capacity: number; walk: number }> = {
    sheep: { rate: 0.75, capacity: 10, walk: 2.86 },
    berry: { rate: 0.69, capacity: 10, walk: 3.73 },
    deer: { rate: 0.825, capacity: 25, walk: 5.67 },
    boar: { rate: 0.9, capacity: 25, walk: 5.67 },
    farm: { rate: 0.75, capacity: 10, walk: 3.01 },
    wood: { rate: 0.75, capacity: 10, walk: 6.02 },
    gold: { rate: 0.75, capacity: 10, walk: 2.88 },
    stone: { rate: 0.75, capacity: 10, walk: 2.88 },
}
const GUIDE_FIT = /^guide fit \d{4}-\d{2}-\d{2}, patch \S+: ([a-z0-9-]+(?:, [a-z0-9-]+)*); was (\d+(?:\.\d+)?); \S.*$/

// What is wrong with the gather and walk numbers as a record of what was fitted to guides and what was not, one line per case.
function fitProblems(base: BaseRules): string[] {
    const fitted = ({ source }: { source: string }) => source.includes('guide fit')
    const places = [
        { path: 'base.walkSeconds', number: base.walkSeconds, old: UNFITTED_WALK, rateChanged: false },
        ...GATHER_NODES.flatMap((node) => {
            const { rate, capacity, trip } = base.gatherNodes[node]
            const old = UNFITTED_NODES[node]
            const rateChanged =
                rate.value !== old.rate || capacity.value !== old.capacity || trip.walkSecondsTownCenter.value !== old.walk || trip.dropOffSeconds.value !== 0
            return (['walkSecondsCamp', 'walkSecondsTownCenter', 'dropOffSeconds'] as const).map((field) => ({
                path: `base.gatherNodes.${node}.trip.${field}`,
                number: trip[field],
                old: field === 'dropOffSeconds' ? 0 : old.walk,
                rateChanged,
            }))
        }),
    ]
    const ofPlaces = places.flatMap(({ path, number, old, rateChanged }) => {
        if (!fitted(number)) {
            return [
                ...(number.value === old ? [] : [`${path}: changed without a guide fit`]),
                ...(rateChanged && number.source.includes('reproduces the calculator rate') ? [`${path}: claims the calculator rate`] : []),
            ]
        }
        const match = GUIDE_FIT.exec(number.source)
        if (!match) return [`${path}: source is not in the guide fit format`]
        const slugs = match[1].split(', ')
        const steps = Math.abs(number.value - Number(match[2])) * 10
        const calibration = listGuides().filter(({ role }) => role === 'calibration').map(({ slug }) => slug)
        return [
            ...(number.unverified ? [] : [`${path}: marked as verified`]),
            ...(new Set(slugs).size >= 2 ? [] : [`${path}: fewer than two guides`]),
            ...slugs.filter((slug) => !calibration.includes(slug)).map((slug) => `${path}: ${slug} is not a calibration guide`),
            ...(Math.round(steps) >= 1 && Math.abs(steps - Math.round(steps)) < 1e-6 ? [] : [`${path}: not whole steps of 0.1 s from ${match[2]}`]),
        ]
    })
    const mayBeFitted = new Set(places.map(({ path }) => path))
    return [
        ...ofPlaces,
        ...GATHER_NODES.filter((node) => base.gatherNodes[node].trip.walkSecondsCamp.value !== base.gatherNodes[node].trip.walkSecondsTownCenter.value).map(
            (node) => `base.gatherNodes.${node}: camp and Town Center walk differ`,
        ),
        ...handValues(base, 'base')
            .filter(({ path, value }) => !mayBeFitted.has(path) && fitted(value as { source: string }))
            .map(({ path }) => `${path}: may not be fitted to guides`),
    ]
}

describe('the gather and walk numbers', () => {
    const fit = (was: number, guides = 'english-1tc, english-2tc') => `guide fit 2027-01-01, patch 17.1.12388: ${guides}; was ${was}; both miss late`
    const edited = (edit: (base: BaseRules) => void) => {
        const base = structuredClone(ENGLISH.base)
        edit(base)
        return fitProblems(base)
    }
    const fitWalk = (base: BaseRules, value: number, source: string) => Object.assign(base.walkSeconds, { value, source })

    const fitWoodWalk = (base: BaseRules) => {
        const { walkSecondsCamp, walkSecondsTownCenter } = base.gatherNodes.wood.trip
        for (const number of [walkSecondsCamp, walkSecondsTownCenter]) Object.assign(number, { value: 6.32, source: fit(6.02) })
    }

    it('equal their values before any fit, or say which guides they were fitted to', () => {
        expect(fitProblems(ENGLISH.base)).toEqual([])
    })

    it('may be fitted to two calibration guides, in whole steps of 0.1 s', () => {
        const problems = edited((base) => {
            fitWalk(base, 4.7, fit(5))
            fitWoodWalk(base)
            base.gatherNodes.wood.trip.dropOffSeconds.source = 'no source; 0 because the walk holds the whole overhead'
        })
        expect(problems).toEqual([])
    })

    const walk = 'base.walkSeconds'
    const wood = 'base.gatherNodes.wood.trip'
    const calculatorClaims = ['walkSecondsCamp', 'walkSecondsTownCenter', 'dropOffSeconds'].map((field) => `${wood}.${field}: claims the calculator rate`)
    it.each<[string, (base: BaseRules) => void, string[]]>([
        ['a source with no old value', (base) => fitWalk(base, 4.9, 'guide fit 2027-01-01, patch 17.1.12388: english-1tc, english-2tc; both miss late'), [`${walk}: source is not in the guide fit format`]],
        ['a source with no reason', (base) => fitWalk(base, 4.9, fit(5).replace('; both miss late', '')), [`${walk}: source is not in the guide fit format`]],
        ['a fit marked as verified', (base) => (fitWalk(base, 4.9, fit(5)), (base.walkSeconds.unverified = false)), [`${walk}: marked as verified`]],
        ['one guide, named twice', (base) => fitWalk(base, 4.9, fit(5, 'english-1tc, english-1tc')), [`${walk}: fewer than two guides`]],
        ['a holdout guide', (base) => fitWalk(base, 4.9, fit(5, 'english-1tc, english-2tc, abbasid-3-4-tc')), [`${walk}: abbasid-3-4-tc is not a calibration guide`]],
        ['a guide that is not stored', (base) => fitWalk(base, 4.9, fit(5, 'english-1tc, english-3tc')), [`${walk}: english-3tc is not a calibration guide`]],
        ['one and a half steps', (base) => fitWalk(base, 4.85, fit(5)), [`${walk}: not whole steps of 0.1 s from 5`]],
        ['a fit that changed nothing', (base) => fitWalk(base, 5, fit(5)), [`${walk}: not whole steps of 0.1 s from 5`]],
        ['a changed base walk with no fit', (base) => void (base.walkSeconds.value = 4.9), [`${walk}: changed without a guide fit`]],
        ['a fitted capacity', (base) => void (base.gatherNodes.gold.capacity.source = fit(9)), ['base.gatherNodes.gold.capacity: may not be fitted to guides']],
        [
            'a walk fitted to the camp alone',
            (base) => void Object.assign(base.gatherNodes.wood.trip.walkSecondsCamp, { value: 5.92, source: fit(6.02) }),
            ['base.gatherNodes.wood: camp and Town Center walk differ'],
        ],
        [
            'a calculator claim beside a fitted drop-off',
            (base) => void Object.assign(base.gatherNodes.wood.trip.dropOffSeconds, { value: 0.1, source: fit(0) }),
            calculatorClaims.slice(0, 2),
        ],
        ['a calculator claim beside a fitted walk', fitWoodWalk, [`${wood}.dropOffSeconds: claims the calculator rate`]],
        ['a calculator claim beside a changed raw rate', (base) => void (base.gatherNodes.wood.rate.value = 0.8), calculatorClaims],
        ['a calculator claim beside a changed capacity', (base) => void (base.gatherNodes.wood.capacity.value = 12), calculatorClaims],
    ])('may not have %s', (_, edit, problems) => {
        expect(edited(edit)).toEqual(problems)
    })
})

describe.each(listGuides().map((guide) => [guide.slug, guide] as const))('guide %s', (slug, guide) => {
    const data = dataForCiv(guide.build.civ)
    // The file itself: parsing a guide drops unknown step keys, which would hide a misspelled one.
    const readFile = () => JSON.parse(readFileSync(new URL(`${slug}.json`, GUIDES_DIR), 'utf8'))

    it('has its url as the source of its build', () => {
        const file = readFile()
        expect(file.build.source).toBe(file.url)
    })

    it('has a build its civ can play, with no key the build format lacks', () => {
        const { build } = readFile()
        expect(checkBuildOrder(build, buildOrderCatalog(data))).toEqual({ ok: true, order: build })
    })

    it('is free of problems', () => {
        expect(compareGuide(guide, data).problems).toEqual([])
    })

    it('has every enforced checkpoint reached and within its tolerance', () => {
        const missed = compareGuide(guide, data).checkpoints.filter(({ status }) => status === 'outside' || status === 'not-reached')
        expect(missed.map(({ checkpoint, difference, status }) => `${checkpoint.id}: ${difference}, ${status}`)).toEqual([])
    })
})
