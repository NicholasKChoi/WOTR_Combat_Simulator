import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { StepWaitDetail } from './model'
import type { BuildingInstance, EngineState } from './simulate'
import { ABBASID, ENGLISH } from './test-helpers'
import { ageWait, buildingWait, busyWait, populationWait, resourceWait, techWait, villagerWait, waitDetailText, waitReasonOf, waitTargetKey } from './wait-detail'

const b = (baseId: string, name: string) => ({ baseId, name })
const barracks = b('barracks', 'Barracks')
const whiteTower = b('the-white-tower', 'The White Tower')

function stateOf(overrides: Partial<EngineState> = {}): EngineState {
    return {
        data: ENGLISH,
        age: 2,
        constructing: [],
        instances: new Map(),
        resources: { food: 0, wood: 0, gold: 0, stone: 0 },
        population: 0,
        supply: 0,
        ...overrides,
    } as unknown as EngineState
}

describe('waitDetailText', () => {
    it.each<[string, StepWaitDetail, string]>([
        ['an age with no landmark', { kind: 'age', age: 3, landmark: null }, 'Castle Age'],
        ['an age with a landmark', { kind: 'age', age: 3, landmark: b('kings-palace', "King's Palace") }, "Castle Age (King's Palace)"],
        ['a building starting with a vowel', { kind: 'building', buildings: [b('archery-range', 'Archery Range')], instance: null }, 'an Archery Range'],
        ...['Elite Hall', 'Inn', 'Outpost', 'University'].map((name): [string, StepWaitDetail, string] => [`a building starting with ${name[0]}`, { kind: 'building', buildings: [b('x', name)], instance: null }, `an ${name}`]),
        ['a building starting with a consonant', { kind: 'building', buildings: [b('blacksmith', 'Blacksmith')], instance: null }, 'a Blacksmith'],
        ['a building named The ...', { kind: 'building', buildings: [whiteTower], instance: null }, 'The White Tower'],
        ['several buildings', { kind: 'building', buildings: [barracks, whiteTower], instance: null }, 'a Barracks or The White Tower'],
        ['one instance of a building', { kind: 'building', buildings: [b('town-center', 'Town Center')], instance: 2 }, 'Town Center 2'],
        ['a free building', { kind: 'building-busy', buildings: [b('archery-range', 'Archery Range')], instance: null, every: false }, 'a free Archery Range'],
        [
            'a free one of several buildings',
            { kind: 'building-busy', buildings: [b('capital-town-center', 'Capital Town Center'), b('town-center', 'Town Center')], instance: null, every: false },
            'a free Capital Town Center or a free Town Center',
        ],
        ['a free building named The ...', { kind: 'building-busy', buildings: [whiteTower], instance: null, every: false }, 'a free White Tower'],
        ['one busy instance', { kind: 'building-busy', buildings: [barracks], instance: 3, every: false }, 'Barracks 3 to be free'],
        ['every busy instance', { kind: 'building-busy', buildings: [barracks], instance: null, every: true }, 'every Barracks to be free'],
        ['a required tech, by its name alone', { kind: 'research', tech: b('military-wing', 'Military Wing') }, 'Military Wing'],
        ['one resource', { kind: 'resources', short: { gold: 50 } }, '50 gold'],
        ['two resources, in resource order', { kind: 'resources', short: { gold: 50, wood: 20 } }, '20 wood and 50 gold'],
        ['three resources', { kind: 'resources', short: { gold: 10, food: 30, wood: 20 } }, '30 food, 20 wood and 10 gold'],
        ['four resources', { kind: 'resources', short: { stone: 5, gold: 10, food: 30, wood: 20 } }, '30 food, 20 wood, 10 gold and 5 stone'],
        ['two more villagers', { kind: 'villagers', node: 'wood', needed: 5, available: 3 }, '2 more villagers at wood'],
        ['one more villager', { kind: 'villagers', node: 'gold#2', needed: 1, available: 0 }, '1 more villager at gold#2'],
        ['population', { kind: 'population', needed: 1, used: 40, supply: 40 }, '1 population space (40/40 used)'],
    ])('words %s', (_, detail, text) => {
        expect(waitDetailText(detail)).toBe(text)
    })
})

describe('waitReasonOf and waitTargetKey', () => {
    it.each<[StepWaitDetail, string, string]>([
        [{ kind: 'age', age: 3, landmark: b('kings-palace', "King's Palace") }, 'prerequisite', 'age:3'],
        [{ kind: 'building', buildings: [barracks], instance: null }, 'prerequisite', 'building:barracks#'],
        [{ kind: 'building', buildings: [barracks, whiteTower], instance: null }, 'prerequisite', 'building:barracks,the-white-tower#'],
        [{ kind: 'building', buildings: [barracks], instance: 2 }, 'prerequisite', 'building:barracks#2'],
        [{ kind: 'building-busy', buildings: [barracks], instance: null, every: true }, 'prerequisite', 'busy:barracks#'],
        [{ kind: 'building-busy', buildings: [barracks], instance: 3, every: false }, 'prerequisite', 'busy:barracks#3'],
        [{ kind: 'research', tech: b('military-wing', 'Military Wing') }, 'prerequisite', 'research:military-wing'],
        [{ kind: 'villagers', node: 'wood', needed: 2, available: 0 }, 'villagers', 'villagers'],
        [{ kind: 'population', needed: 1, used: 10, supply: 10 }, 'population', 'population'],
        [{ kind: 'resources', short: { gold: 5 } }, 'resources', 'resources'],
    ])('%j counts under %s with key %s', (detail, reason, key) => {
        expect(waitReasonOf(detail)).toBe(reason)
        expect(waitTargetKey(detail)).toBe(key)
    })

    it('keys every and instance-free busy waits alike, and only by target', () => {
        const every = waitTargetKey({ kind: 'building-busy', buildings: [barracks], instance: null, every: true })
        expect(waitTargetKey({ kind: 'building-busy', buildings: [barracks], instance: null, every: false })).toBe(every)
        expect(waitTargetKey({ kind: 'resources', short: { food: 1 } })).toBe(waitTargetKey({ kind: 'resources', short: { gold: 9 } }))
        expect(waitTargetKey({ kind: 'age', age: 3, landmark: null })).not.toBe(waitTargetKey({ kind: 'age', age: 4, landmark: null }))
    })

    it('keys research waits by the required tech only, apart from a building wait on the same baseId', () => {
        const wing = waitTargetKey({ kind: 'research', tech: b('military-wing', 'Military Wing') })
        expect(waitTargetKey({ kind: 'research', tech: b('military-wing', 'another name') })).toBe(wing)
        expect(waitTargetKey({ kind: 'research', tech: b('culture-wing', 'Military Wing') })).not.toBe(wing)
        expect(waitTargetKey({ kind: 'building', buildings: [b('x', 'X')], instance: null })).not.toBe(waitTargetKey({ kind: 'research', tech: b('x', 'X') }))
    })
})

describe('detail builders', () => {
    it('names buildings from the snapshot, falling back to the baseId', () => {
        const state = stateOf()
        expect(buildingWait(state, ['archery-range', 'no-such-building'], null)).toEqual({
            kind: 'building',
            buildings: [b('archery-range', 'Archery Range'), b('no-such-building', 'no-such-building')],
            instance: null,
        })
        expect(busyWait(state, ['barracks'], 2, false)).toEqual({ kind: 'building-busy', buildings: [barracks], instance: 2, every: false })
    })

    it('techWait names the required tech from the snapshot, falling back to the baseId', () => {
        const state = stateOf({ data: ABBASID })
        expect(techWait(state, 'military-wing')).toEqual({ kind: 'research', tech: b('military-wing', 'Military Wing') })
        expect(techWait(state, 'no-such-tech')).toEqual({ kind: 'research', tech: b('no-such-tech', 'no-such-tech') })
    })

    it.each([
        ['a fraction of a unit rounds up', { gold: 99.6 }, { gold: 100 }, { gold: 1 }],
        ['a part-unit amount rounds up to the next whole', { food: 100.5 }, { food: 150 }, { food: 50 }],
        ['a covered kind is absent', { food: 200, wood: 10 }, { food: 50, wood: 30 }, { wood: 20 }],
        ['a bank within the tolerance is covered', { stone: 100 - 5e-10, gold: 0 }, { stone: 100, gold: 1 }, { gold: 1 }],
    ])('resourceWait: %s', (_, bank, need, short) => {
        const state = stateOf({ resources: { food: 0, wood: 0, gold: 0, stone: 0, ...bank } })
        expect(resourceWait(state, { food: 0, wood: 0, gold: 0, stone: 0, ...need })).toEqual({ kind: 'resources', short })
    })

    it('takes the population used and the supply from the state', () => {
        expect(populationWait(stateOf({ population: 38, supply: 40 }), 3)).toEqual({ kind: 'population', needed: 3, used: 38, supply: 40 })
        expect(villagerWait('gold#2', 4, 1)).toEqual({ kind: 'villagers', node: 'gold#2', needed: 4, available: 1 })
    })
})

describe('ageWait', () => {
    const kingsPalace = b('kings-palace', "King's Palace")
    const building = (baseId: string, completesAt: number) => ({ baseId, completesAt })

    it.each([
        ['the landmark of the current age that completes first', 2, 3, [building('kings-palace', 300), building('the-white-tower', 200)], whiteTower],
        ['the lower baseId on a tie', 2, 3, [building('the-white-tower', 200), building('kings-palace', 200)], kingsPalace],
        ['no landmark of another age', 2, 3, [building('wynguard-palace', 100), building('council-hall', 50), building('kings-palace', 300)], kingsPalace],
        ['no building that is not a landmark', 2, 3, [building('barracks', 10), building('kings-palace', 300)], kingsPalace],
        ['null with only landmarks of another age', 2, 3, [building('council-hall', 50), building('wynguard-palace', 60)], null],
        ['null with nothing under construction', 2, 3, [], null],
        ['null when the wanted age is not the next one', 2, 4, [building('kings-palace', 300)], null],
    ])('names %s', (_, age, wanted, constructing, landmark) => {
        const state: EngineState = stateOf({ age, constructing })
        expect(ageWait(state, wanted)).toEqual({ kind: 'age', age: wanted, landmark })
    })

    describe('with an age-up tech in research', () => {
        const economicWing = b('economic-wing', 'Economic Wing')
        const abbey = b('abbey-of-kings', 'Abbey of Kings')
        // One House of Wisdom instance whose queue head is the entry, in production until busyUntil.
        const researching = (id: string, busyUntil: number | null): Map<string, BuildingInstance[]> => {
            const entry = ABBASID.byId.get(id)!
            const instance: BuildingInstance = { baseId: 'house-of-wisdom', instance: 1, rally: undefined, order: null, paid: [{ entry, complete: () => {} }], busyUntil }
            return new Map([['house-of-wisdom', [instance]]])
        }

        it.each<[string, number, number, { baseId: string; completesAt: number }[], Map<string, BuildingInstance[]>, ReturnType<typeof b> | null]>([
            ['the wing of the current age in research', 1, 2, [], researching('economic-wing-1', 150), economicWing],
            ['null for a wing queued but not in production', 1, 2, [], researching('economic-wing-1', null), null],
            ['null for a wing of another age', 2, 3, [], researching('economic-wing-1', 150), null],
            ['null for a tech that is not an age-up', 2, 3, [], researching('preservation-of-knowledge-2', 150), null],
            ['null for a wing when the wanted age is not the next one', 1, 3, [], researching('economic-wing-1', 150), null],
            ['the wing when it completes before the landmark', 2, 3, [building('kings-palace', 300)], researching('economic-wing-2', 200), economicWing],
            ['the landmark when it completes before the wing', 2, 3, [building('kings-palace', 200)], researching('economic-wing-2', 300), kingsPalace],
            ['the wing on a tie with a landmark of a higher baseId', 2, 3, [building('kings-palace', 200)], researching('economic-wing-2', 200), economicWing],
            ['the landmark on a tie with a wing of a higher baseId', 1, 2, [building('abbey-of-kings', 200)], researching('economic-wing-1', 200), abbey],
        ])('names %s', (_, age, wanted, constructing, instances, landmark) => {
            expect(ageWait(stateOf({ age, constructing, instances }), wanted)).toEqual({ kind: 'age', age: wanted, landmark })
        })

        it('reads the Economic Wing in the Dark Age as the Feudal Age wait', () => {
            expect(waitDetailText(ageWait(stateOf({ age: 1, instances: researching('economic-wing-1', 150) }), 2))).toBe('Feudal Age (Economic Wing)')
        })
    })
})

describe('wait-detail.ts imports', () => {
    it('value-imports only model.ts, engine-common.ts, landmarks.ts and effects.ts, so the page can load it', () => {
        const src = readFileSync(new URL('./wait-detail.ts', import.meta.url), 'utf8')
        const imports = [...src.matchAll(/^import (type )?[^;]*? from '([^']+)'/gm)]
        expect(imports.length).toBeGreaterThan(0)
        const valueImports = imports.filter((m) => m[1] === undefined).map((m) => m[2])
        expect(valueImports.length).toBeGreaterThan(0)
        expect(valueImports.filter((from) => !['./model', './engine-common', './landmarks', './effects'].includes(from))).toEqual([])
    })
})
