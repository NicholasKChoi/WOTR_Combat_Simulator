import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildOrderCatalog, checkBuildOrder } from '../schema'
import { dataForCiv } from '../test-helpers'
import type { BuildStep } from '../model'
import { compareGuide } from './compare'
import { listGuides } from './guides'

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
// The 22 farms are for the villagers after the page's last count, 78.
const closesThreeFourTc = (step: BuildStep) =>
    step.action === 'pause' ||
    (step.action === 'research' && step.tech === 'military-wing') ||
    (step.action === 'build' && step.building === 'farm' && step.repeat === 22)

describe.each([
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

describe('the Abbasid 3-4 TC guide', () => {
    it('has a step for the Military Wing', () => {
        const { build } = listGuides().find(({ slug }) => slug === 'abbasid-3-4-tc')!
        expect(build.steps).toContainEqual({ action: 'research', tech: 'military-wing' })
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
})
