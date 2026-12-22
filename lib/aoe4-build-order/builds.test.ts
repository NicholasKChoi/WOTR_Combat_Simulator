import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { listBuilds } from './builds'
import { loadGameData } from './data'
import { isLandmark } from './landmarks'
import { CIV_IDS, nodeKindOf } from './model'
import type { BuildOrder, SimulationResult } from './model'
import type { NodeRef } from './model'
import { formatBuildOrderText, parseBuildOrderText } from './parse-text'
import { PRODUCTION_FLOORS, productionChecks } from './production-floors'
import { buildOrderCatalog, checkBuildOrder, resolveSimInputs } from './schema'
import { simulateBuildOrder } from './simulate'
import { ABBASID, countAt, dataForCiv, ENGLISH, inputsFor, sampleIndex, series } from './test-helpers'

const BUILDS_DIR = new URL('../../data/aoe4-build-order/builds/', import.meta.url)
const OWNER_BUILD_SOURCE = 'https://aoe4guides.com/builds/reinDv5vkVX6KUny571E'

const data = loadGameData('english')
const ENGLISH_NAMES = ['ENG 1TC', 'ENG Spear/Longbow into MAA/Crossbow', "ENG Knight/Longbow (King's Palace)", 'ENG 1TC Council Hall']
const englishBuilds = (): BuildOrder[] => listBuilds().filter((b) => b.civ === 'english')
const ABBASID_NAME = 'Abbasid Dark Age opening'
const ECO_WING_NAME = 'Abbasid Eco Wing 2TC'

function numbersIn(value: unknown): number[] {
    if (typeof value === 'number') {
        return [value]
    }
    return value !== null && typeof value === 'object' ? Object.values(value).flatMap(numbersIn) : []
}

function expectAllStartedNoneStuck(result: SimulationResult, order: BuildOrder): void {
    expect(result.steps).toHaveLength(order.steps.length)
    expect(result.steps.filter((s) => s.status === 'waiting')).toEqual([])
    expect(result.steps.filter((s) => !order.steps[s.step].reaction && s.startedAt === null)).toEqual([])
    expect(result.warnings.filter((w) => w.code === 'step-stuck')).toEqual([])
}

describe('listBuilds', () => {
    it('lists every JSON file in the builds folder', () => {
        const files = readdirSync(BUILDS_DIR).filter((f) => f.endsWith('.json'))
        expect(files.length).toBeGreaterThan(0)
        expect(listBuilds()).toHaveLength(files.length)
    })

    it('includes the owner build', () => {
        expect(listBuilds().map((b) => b.source)).toContain(OWNER_BUILD_SOURCE)
    })

    it('returns a fresh array each call', () => {
        const first = listBuilds()
        first.pop()
        expect(listBuilds()).toHaveLength(first.length + 1)
    })
})

describe.each(listBuilds().map((build) => [build.name, build] as const))('prebuilt build %s', (_, build) => {
    it('has a civ, a source and a start rally', () => {
        expect(CIV_IDS).toContain(build.civ)
        expect(build.source).toBeTruthy()
        expect(build.start?.rally).toBeTruthy()
    })

    it('round-trips through the paste format with its civ', () => {
        const parsed = parseBuildOrderText(formatBuildOrderText(build))
        expect(parsed.ok).toBe(true)
        if (parsed.ok) {
            expect(parsed.order.civ).toBe(build.civ)
            expect(parsed.order.start).toStrictEqual(build.start)
            expect(parsed.order.steps).toStrictEqual(build.steps)
        }
    })

    it('validates against the catalog of its own civ', () => {
        const result = checkBuildOrder(build, buildOrderCatalog(dataForCiv(build.civ)))
        expect(result.ok === false ? result.issues : []).toEqual([])
    })
})

describe('English prebuilt builds on the long-horizon bars', () => {
    it('are the four English builds, listed first and in order', () => {
        expect(englishBuilds().map((b) => b.name)).toEqual(ENGLISH_NAMES)
        expect(listBuilds().slice(0, ENGLISH_NAMES.length).map((b) => b.name)).toEqual(ENGLISH_NAMES)
    })
})

describe.each(englishBuilds().map((build) => [build.name, build] as const))('English prebuilt build %s', (_, build) => {
    function simulateTo(durationSeconds: number) {
        const resolved = resolveSimInputs({ durationSeconds }, data)
        if (resolved.ok === false) {
            throw new Error(JSON.stringify(resolved.issues))
        }
        return simulateBuildOrder(build, data, resolved.inputs)
    }

    it.each([1200, 3600])('starts every non-reaction step and leaves no step waiting by %i s', (horizon) => {
        const result = simulateTo(horizon)
        expect(result.steps).toHaveLength(build.steps.length)
        expect(result.steps.filter((s) => s.status === 'waiting')).toEqual([])
        expect(result.steps.filter((s) => !build.steps[s.step].reaction && s.startedAt === null)).toEqual([])
        expect(result.steps.filter((s) => s.status === 'not-reached' && s.waitingOn !== 'trigger')).toEqual([])
    })

    it('meets its production floors and keeps its floating resources under the cap at 1200 s', () => {
        const floors = PRODUCTION_FLOORS[build.name]
        expect(floors, 'production floors for the build').toBeDefined()
        const result = simulateTo(1200)
        const { atLeast, atMost } = productionChecks(floors, result, sampleIndex(result, 1200), (unit) => countAt(result, unit, 1200))
        for (const [label, actual, floor] of atLeast) expect(actual, label).toBeGreaterThanOrEqual(floor)
        for (const [label, actual, cap] of atMost) expect(actual, label).toBeLessThanOrEqual(cap)
    })

    it.each([1200, 1800, 3600])('leaves no villager waiting for a farm by %i s', (horizon) => {
        expect(simulateTo(horizon).warnings.filter((w) => w.code === 'farm-idle')).toEqual([])
    })

    it.each([1200, 3600])('moves every gatherer off a gold deposit at its run-out by %i s, with no gold warning', (horizon) => {
        const result = simulateTo(horizon)
        const gold = (node: string) => nodeKindOf(node as NodeRef) === 'gold'
        for (const { node, depletedAt } of result.depletions.filter((d) => gold(d.node) && d.depletedAt !== null)) {
            const leaving = build.steps.flatMap((step, i) => (step.reaction && step.action === 'move' && step.count === 'all' && step.from === node ? [result.steps[i]] : []))
            expect(leaving.some((s) => s.startedAt === depletedAt), node).toBe(true)
        }
        const goldWarnings = result.warnings.filter((w) => 'node' in w && gold(w.node))
        expect(goldWarnings.filter((w) => w.severity === 'warning')).toEqual([])
    })

    it('leaves no villager idle at any node run-out through 1800 s', () => {
        const depleted = simulateTo(1800).warnings.filter((w) => w.code === 'node-depleted')
        for (const warning of depleted) {
            expect(warning.idleVillagers, `${warning.node} at ${warning.at}`).toBe(0)
        }
    })
})

describe('ENG Spear/Longbow into MAA/Crossbow', () => {
    const build = listBuilds().find((b) => b.name === 'ENG Spear/Longbow into MAA/Crossbow')

    it('reaches Castle, with the opening army before the Castle landmark and the transition after it', () => {
        if (build === undefined) {
            throw new Error('build missing')
        }
        const result = simulateBuildOrder(build, data, inputsFor(data, { durationSeconds: 1200 }))
        const indexOf = (action: string, key: 'building' | 'unit', id: string) =>
            build.steps.findIndex((s) => s.action === action && (s as Record<string, unknown>)[key] === id)
        const palace = indexOf('build', 'building', 'kings-palace')
        expect(indexOf('build', 'building', 'council-hall')).toBeGreaterThanOrEqual(0)
        expect(palace).toBeGreaterThan(indexOf('build', 'building', 'council-hall'))
        for (const unit of ['spearman', 'longbowman']) {
            expect(indexOf('produce', 'unit', unit), unit).toBeGreaterThanOrEqual(0)
            expect(indexOf('produce', 'unit', unit), unit).toBeLessThan(palace)
        }
        expect(result.ages.map((a) => a.age)).toContain(3)
        for (const unit of ['spearman', 'longbowman', 'man-at-arms', 'crossbowman']) {
            expect(countAt(result, unit, 1200), unit).toBeGreaterThan(0)
        }
        const palaceDone = result.steps[palace].completedAt
        expect(palaceDone).not.toBeNull()
        for (const unit of ['man-at-arms', 'crossbowman']) {
            const step = indexOf('produce', 'unit', unit)
            expect(step, unit).toBeGreaterThan(palace)
            expect(result.steps[step].startedAt ?? -1, unit).toBeGreaterThanOrEqual(palaceDone ?? Infinity)
        }
        const menAtArms = indexOf('produce', 'unit', 'man-at-arms')
        const trigger = build.steps[menAtArms].trigger
        const castle = result.ages.find((a) => a.age === 3)?.reachedAt ?? Infinity
        expect(trigger?.kind === 'time' ? trigger.seconds : null).toBeGreaterThanOrEqual(castle)
        expect(result.steps[menAtArms].armedAt).toBe(trigger?.kind === 'time' ? trigger.seconds : null)
        expect(result.steps[menAtArms].startedAt ?? -1).toBeGreaterThanOrEqual(castle)
    })

    it('leaves no villager arriving at an empty resource and no stuck step through 1800 s', () => {
        if (build === undefined) {
            throw new Error('build missing')
        }
        const result = simulateBuildOrder(build, data, inputsFor(data, { durationSeconds: 1800 }))
        expect(result.warnings.filter((w) => w.code === 'idle-arrival' || w.code === 'step-stuck')).toEqual([])
    })
    it('runs its first gold deposit dry at a pinned time by 1800 s and keeps the second and third stocked', () => {
        if (build === undefined) {
            throw new Error('build missing')
        }
        const { depletions } = simulateBuildOrder(build, data, inputsFor(data, { durationSeconds: 1800 }))
        expect(depletions.find((d) => d.node === 'gold')?.depletedAt).toBe(1206.874034229912)
        expect(depletions.find((d) => d.node === 'gold#2')?.depletedAt).toBeNull()
        expect(depletions.find((d) => d.node === 'gold#3')?.depletedAt).toBeNull()
    })
})

describe('Abbasid Dark Age build', () => {
    const build = listBuilds().find((b) => b.name === ABBASID_NAME)

    function fixture(): BuildOrder {
        if (build === undefined) {
            throw new Error('build missing')
        }
        return build
    }

    function simulateTo150() {
        return simulateBuildOrder(fixture(), ABBASID, inputsFor(ABBASID, { durationSeconds: 150 }))
    }

    it('is the first Abbasid build, listed before the Eco Wing 2TC and behind the English builds in order', () => {
        const names = listBuilds().map((b) => b.name)
        expect(names).toEqual([...ENGLISH_NAMES, ABBASID_NAME, ECO_WING_NAME])
    })

    it('holds villager production, the House of Wisdom at time 0, a house, a mill on berries and a wood or gold step', () => {
        const { steps } = fixture()
        expect(steps.some((s) => s.action === 'produce' && s.producer === 'capital-town-center' && s.unit === 'villager')).toBe(true)
        expect(steps.some((s) => s.action === 'build' && s.building === 'house-of-wisdom' && s.trigger?.kind === 'time' && s.trigger.seconds === 0)).toBe(true)
        expect(steps.some((s) => s.action === 'build' && s.building === 'house')).toBe(true)
        expect(steps.some((s) => s.action === 'build' && s.building === 'mill' && s.then === 'berry')).toBe(true)
        expect(steps.some((s) => (s.action === 'rally' && (s.to === 'wood' || s.to === 'gold')) || (s.action === 'build' && (s.then === 'wood' || s.then === 'gold')))).toBe(true)
    })

    it('has a source, a start rally, no research step and only non-negative integers', () => {
        const order = fixture()
        expect(order.source).toBeTruthy()
        expect(order.start?.rally).toBeTruthy()
        expect(order.steps.filter((s) => s.action === 'research')).toEqual([])
        const numbers = numbersIn(order)
        expect(numbers.length).toBeGreaterThan(0)
        for (const n of numbers) expect(Number.isInteger(n) && n >= 0, String(n)).toBe(true)
    })

    it('is rejected by the English catalog with an unknown-id issue, also as an English order, and valid on Abbasid data', () => {
        const english = checkBuildOrder(fixture(), buildOrderCatalog(ENGLISH))
        expect(english.ok === false ? english.issues.map((i) => i.code) : []).toContain('unknown-id')
        const asEnglish = checkBuildOrder({ ...fixture(), civ: 'english' }, buildOrderCatalog(ENGLISH))
        expect(asEnglish.ok === false ? asEnglish.issues.filter((i) => i.code === 'unknown-id').map((i) => i.message) : []).toEqual(expect.arrayContaining([expect.stringContaining('house-of-wisdom')]))
        expect(checkBuildOrder(fixture(), buildOrderCatalog(ABBASID)).ok).toBe(true)
    })

    it('starts with the civ line in its paste text', () => {
        expect(formatBuildOrderText(fixture()).split('\n')[0]).toBe('civ: abbasid')
    })

    it('starts every non-reaction step and leaves no step waiting or stuck by 150 s', () => {
        const result = simulateTo150()
        expectAllStartedNoneStuck(result, fixture())
    })

    it('completes the House of Wisdom within 150 s without advancing the age', () => {
        const result = simulateTo150()
        const index = fixture().steps.findIndex((s) => s.action === 'build' && s.building === 'house-of-wisdom')
        expect(index).toBeGreaterThanOrEqual(0)
        expect(result.steps[index].status).toBe('completed')
        expect(result.steps[index].completedAt).toBeLessThanOrEqual(150)
        expect(result.ages).toEqual([{ age: 1, reachedAt: 0 }])
        expect(result.markers.filter((m) => m.kind === 'age-up')).toEqual([])
    })

    it('has no production-floors row', () => {
        expect(Object.keys(PRODUCTION_FLOORS)).not.toContain(ABBASID_NAME)
        expect(Object.keys(PRODUCTION_FLOORS).sort()).toEqual([...ENGLISH_NAMES].sort())
    })

    describe('House of Wisdom data', () => {
        const inById = [...ABBASID.byId.values()].filter((e) => e.baseId === 'house-of-wisdom')
        const inByBaseId = ABBASID.byBaseId.get('house-of-wisdom') ?? []

        it('is at age 1 and a landmark by class only, in byId and byBaseId', () => {
            expect(inById.length).toBeGreaterThan(0)
            expect(inByBaseId.length).toBeGreaterThan(0)
            for (const entry of [...inById, ...inByBaseId]) {
                expect(entry.classes, `${entry.id} classes`).toContain('landmark')
                expect(entry.age, `${entry.id} age`).toBe(1)
                expect(isLandmark(entry), `${entry.id} isLandmark`).toBe(false)
            }
        })

        it('is not in the Abbasid catalog landmarks', () => {
            expect(buildOrderCatalog(ABBASID).landmarks).not.toContain('house-of-wisdom')
        })
    })
})

describe('Abbasid Eco Wing 2TC build', () => {
    const FEUDAL_REFERENCE_SECONDS = 236
    const VILLAGERS_AT_FEUDAL = 17
    const build = listBuilds().find((b) => b.name === ECO_WING_NAME)

    function fixture(): BuildOrder {
        if (build === undefined) {
            throw new Error('build missing')
        }
        return build
    }

    function simulateTo(durationSeconds: number) {
        return simulateBuildOrder(fixture(), ABBASID, inputsFor(ABBASID, { durationSeconds }))
    }

    function villagersAt(result: SimulationResult, t: number): number {
        const started = Object.values(fixture().start?.villagers ?? {}).reduce((sum, n) => sum + n, 0)
        return started + series(result, 'villager')[result.times.filter((time) => time <= t).length - 1]
    }

    const wingIndex = () => fixture().steps.findIndex((s) => s.action === 'research' && s.tech === 'economic-wing')

    it('has the guide URL as its source, a start rally and only non-negative integers', () => {
        const order = fixture()
        expect(order.civ).toBe('abbasid')
        expect(order.source).toBe('https://aoe4guides.com/builds/IChzRjEYxp0swT1dkdFM')
        expect(order.start?.rally).toBeTruthy()
        const numbers = numbersIn(order)
        for (const n of numbers) expect(Number.isInteger(n) && n >= 0, String(n)).toBe(true)
    })

    it('is valid on Abbasid data, rejected by the English catalog with an unknown-id issue, and starts with the civ line', () => {
        expect(checkBuildOrder(fixture(), buildOrderCatalog(ABBASID)).ok).toBe(true)
        const english = checkBuildOrder(fixture(), buildOrderCatalog(ENGLISH))
        expect(english.ok === false ? english.issues.map((i) => i.code) : []).toContain('unknown-id')
        expect(formatBuildOrderText(fixture()).split('\n')[0]).toBe('civ: abbasid')
    })

    it('reaches Feudal within 15 s of the guide time with the guide villager count within 1', () => {
        const result = simulateTo(420)
        const feudal = result.ages.find((a) => a.age === 2)
        expect(feudal, 'Feudal age entry').toBeDefined()
        const reachedAt = feudal?.reachedAt ?? Infinity
        expect(Math.abs(reachedAt - FEUDAL_REFERENCE_SECONDS)).toBeLessThanOrEqual(15)
        expect(Math.abs(villagersAt(result, reachedAt) - VILLAGERS_AT_FEUDAL)).toBeLessThanOrEqual(1)
    })

    it('starts every non-reaction step, leaves no step waiting, and completes the second town center by 420 s', () => {
        const result = simulateTo(420)
        expectAllStartedNoneStuck(result, fixture())
        const index = fixture().steps.findIndex((s) => s.action === 'build' && s.building === 'town-center')
        expect(index).toBeGreaterThanOrEqual(0)
        expect(result.steps[index].completedAt).toBeLessThan(420)
    })

    it('has the Economic Wing research step produce the Feudal age entry and the age-up marker', () => {
        const result = simulateTo(420)
        const index = wingIndex()
        expect(index).toBeGreaterThanOrEqual(0)
        const reachedAt = result.ages.find((a) => a.age === 2)?.reachedAt
        expect(reachedAt).toBeDefined()
        expect(result.steps[index].completedAt).toBe(reachedAt)
        expect(result.markers.filter((m) => m.kind === 'age-up').map((m) => m.at)).toEqual([reachedAt])
    })

    it('builds a mill from berry, returning to berry, right after the house step', () => {
        const steps = fixture().steps
        const house = steps.findIndex((s) => s.action === 'build' && s.building === 'house')
        expect(house).toBeGreaterThanOrEqual(0)
        expect(steps[house + 1]).toMatchObject({ action: 'build', building: 'mill', from: 'berry', then: 'berry' })
    })

    it('has no production-floors row', () => {
        expect(Object.keys(PRODUCTION_FLOORS)).not.toContain(ECO_WING_NAME)
        expect(Object.keys(PRODUCTION_FLOORS).sort()).toEqual([...ENGLISH_NAMES].sort())
    })
})
