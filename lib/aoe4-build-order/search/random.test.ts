import { afterEach, describe, expect, it, vi } from 'vitest'
import { seededRandom } from './random'

const take = (random: () => number, count: number) => Array.from({ length: count }, () => random())

describe('seededRandom', () => {
    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('gives the mulberry32 sequence of its seed, never reading Math.random', () => {
        const mathRandom = vi.spyOn(Math, 'random')
        expect(take(seededRandom(1), 3)).toStrictEqual([0.6270739405881613, 0.002735721180215478, 0.5274470399599522])
        expect(mathRandom).not.toHaveBeenCalled()
    })

    it('gives the same values for the same seed and different values for another seed', () => {
        const first = take(seededRandom(42), 5)
        expect(take(seededRandom(42), 5)).toStrictEqual(first)
        expect(take(seededRandom(43), 5)).not.toStrictEqual(first)
    })

    it('keeps every value in [0, 1)', () => {
        const values = take(seededRandom(7), 10000)
        expect(Math.min(...values)).toBeGreaterThanOrEqual(0)
        expect(Math.max(...values)).toBeLessThan(1)
    })

    it('makes two streams from one seed that do not affect each other', () => {
        const first = seededRandom(9)
        const second = seededRandom(9)
        const ahead = take(first, 3)
        expect(take(second, 3)).toStrictEqual(ahead)
    })
})
