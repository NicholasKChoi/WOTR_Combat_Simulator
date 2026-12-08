import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { listBuilds } from './builds'
import { loadGameData } from './data'
import { nodeKindOf } from './model'
import type { BuildOrder, BuildStep, NodeRef } from './model'
import { formatBuildOrderText, parseBuildOrderText } from './parse-text'
import { PRODUCTION_FLOORS, productionChecks } from './production-floors'
import { buildOrderCatalog, checkBuildOrder, resolveSimInputs } from './schema'
import { simulateBuildOrder } from './simulate'
import { countAt, ENGLISH, inputsFor, sampleIndex } from './test-helpers'

const BUILDS_DIR = new URL('../../data/aoe4-build-order/builds/', import.meta.url)
const OWNER_BUILD_SOURCE = 'https://aoe4guides.com/builds/reinDv5vkVX6KUny571E'

const data = loadGameData('english')

const movesAll = (step: BuildStep): step is Extract<BuildStep, { action: 'move' }> => step.reaction === true && step.action === 'move' && step.count === 'all'
const hasReaction = (build: BuildOrder, test: (step: BuildStep) => boolean) => build.steps.some((step) => step.reaction === true && test(step))
const movesAllGold = (build: BuildOrder) => build.steps.some((step) => movesAll(step) && step.from === 'gold' && step.to === 'gold#2')
const movesOffNode = (build: BuildOrder, node: string) => hasReaction(build, (step) => step.action === 'move' && step.from === node)

const CHECKS = {
    'whenever-line print': movesAllGold,
    'first gold deposit runs dry': movesAllGold,
    'second gold deposit stays stocked': (build: BuildOrder) => movesAllGold(build) && !movesOffNode(build, 'gold#2'),
    'blacksmith techs after the palace': (build: BuildOrder) => build.steps.some((step) => step.action === 'build' && step.building === 'kings-palace'),
    'several gold deposits run dry': (build: BuildOrder) =>
        build.steps.filter((step) => movesAll(step) && nodeKindOf(step.from) === 'gold' && nodeKindOf(step.to) === 'gold').length > 1,
    'sheep gatherers move off at run-out': (build: BuildOrder) => movesOffNode(build, 'sheep'),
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

describe('build check predicates', () => {
    it.each(Object.entries(CHECKS))('%s applies to at least one prebuilt build', (check, applies) => {
        expect(listBuilds().some(applies), `no prebuilt build selected by the "${check}" check`).toBe(true)
    })
})

describe.each(listBuilds().map((build) => [build.name, build] as const))('prebuilt build %s', (_, build) => {
    it('is an English build with a source and a start rally', () => {
        expect(build.civ).toBe('english')
        expect(build.source).toBeTruthy()
        expect(build.start?.rally).toBeTruthy()
    })

    it('round-trips through the paste format', () => {
        const parsed = parseBuildOrderText(formatBuildOrderText(build))
        expect(parsed.ok).toBe(true)
        if (parsed.ok) {
            expect(parsed.order.start).toStrictEqual(build.start)
            expect(parsed.order.steps).toStrictEqual(build.steps)
        }
    })

    it.runIf(CHECKS['whenever-line print'](build))('prints its gold reaction as a whenever line', () => {
        expect(formatBuildOrderText(build).split('\n')).toContain('whenever gold runs out move all gold to gold#2')
    })

    it('validates', () => {
        const result = checkBuildOrder(build, buildOrderCatalog(ENGLISH))
        expect(result.ok === false ? result.issues : []).toEqual([])
    })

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

    it.runIf(CHECKS['first gold deposit runs dry'](build))('runs its first gold deposit dry by 3600 s and moves off it at that instant', () => {
        const result = simulateTo(3600)
        const gold = result.depletions.find((d) => d.node === 'gold')
        const reactionIndex = build.steps.findIndex((step) => step.reaction)
        expect(gold?.depletedAt).not.toBeNull()
        expect(result.steps[reactionIndex].startedAt).toBe(gold?.depletedAt)
    })

    it.runIf(CHECKS['second gold deposit stays stocked'](build))('keeps its second gold deposit stocked at 3600 s', () => {
        const second = simulateTo(3600).depletions.find((d) => d.node === 'gold#2')
        expect(second?.depletedAt).toBeNull()
    })

    it.runIf(CHECKS['blacksmith techs after the palace'](build))('researches its blacksmith techs after the King\'s Palace starts', () => {
        const techs = ['steeled-arrow', 'fitted-leatherwork', 'bloomery', 'iron-undermesh']
        const palace = build.steps.findIndex((step) => step.action === 'build' && step.building === 'kings-palace')
        const researches = techs.map((tech) => build.steps.findIndex((step) => step.action === 'research' && step.tech === tech))
        const result = simulateTo(3600)
        expect(palace).toBeGreaterThanOrEqual(0)
        for (const index of researches) {
            expect(index).toBeGreaterThan(palace)
            expect(result.steps[index].startedAt).toBeGreaterThanOrEqual(result.steps[palace].startedAt ?? Infinity)
        }
    })

    it.runIf(CHECKS['sheep gatherers move off at run-out'](build))('leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out', () => {
        const result = simulateTo(1800)
        expect(result.warnings.filter((w) => w.code === 'idle-arrival' || w.code === 'step-stuck')).toEqual([])
        expect(result.steps.filter((s) => s.status === 'waiting')).toEqual([])
        expect(result.warnings.filter((w) => w.code === 'node-depleted').map((w) => w.node)).toContain('sheep')
        const reactionIndex = build.steps.findIndex((step) => step.reaction && step.action === 'move' && step.from === 'sheep')
        expect(reactionIndex).toBeGreaterThanOrEqual(0)
        expect(result.steps[reactionIndex].startedAt).toBe(result.depletions.find((d) => d.node === 'sheep')?.depletedAt)
    })

    it('leaves no villager idle at any node run-out through 1800 s', () => {
        const depleted = simulateTo(1800).warnings.filter((w) => w.code === 'node-depleted')
        for (const warning of depleted) {
            expect(warning.idleVillagers, `${warning.node} at ${warning.at}`).toBe(0)
        }
    })

    it.runIf(CHECKS['several gold deposits run dry'](build))('runs several gold deposits dry by 3600 s', () => {
        const dry = simulateTo(3600).depletions.filter((d) => nodeKindOf(d.node) === 'gold' && d.depletedAt !== null)
        expect(dry.length).toBeGreaterThan(1)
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
