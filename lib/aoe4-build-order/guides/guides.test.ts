import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildOrderCatalog, checkBuildOrder } from '../schema'
import { dataForCiv } from '../test-helpers'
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
