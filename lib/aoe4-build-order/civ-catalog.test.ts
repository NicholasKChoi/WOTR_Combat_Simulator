import { describe, expect, it } from 'vitest'
import { listBuilds } from './builds'
import { catalogForRequest, civCatalog } from './civ-catalog'
import { CIV_IDS } from './model'
import { checkBuildOrder } from './schema'

describe('civCatalog', () => {
    it('returns one memoized catalog per civ, each built from its own civ data', () => {
        const english = civCatalog('english')
        const abbasid = civCatalog('abbasid')
        expect([english.civ, abbasid.civ]).toEqual(['english', 'abbasid'])
        expect(civCatalog('english')).toBe(english)
        expect(civCatalog('abbasid')).toBe(abbasid)
    })

    it('gives the Abbasid catalog a building English data lacks, and the same game patch', () => {
        expect(civCatalog('english').buildings).not.toContain('house-of-wisdom')
        expect(civCatalog('abbasid').buildings).toContain('house-of-wisdom')
        expect(civCatalog('abbasid').dataPatch).toBe(civCatalog('english').dataPatch)
    })

    it('knows the English unit ids of a shipped build', () => {
        const [build] = listBuilds()
        expect(checkBuildOrder(build, civCatalog('english')).ok).toBe(true)
    })
})

describe('page catalogs', () => {
    it('differ by civ, share one game patch, and survive a JSON round trip', () => {
        expect(civCatalog('abbasid').civ).not.toBe(civCatalog('english').civ)
        for (const id of CIV_IDS) {
            expect(civCatalog(id)).toStrictEqual(JSON.parse(JSON.stringify(civCatalog(id))))
            expect(civCatalog(id).dataPatch).toBe(civCatalog('english').dataPatch)
        }
    })
})

describe('catalogForRequest', () => {
    const withCiv = (civ: unknown) => ({ buildOrder: { civ, name: 'n', steps: [] } })

    it.each([
        ['abbasid', 'abbasid'],
        ['english', 'english'],
    ] as const)('returns the catalog of buildOrder.civ %s', (civ, expected) => {
        expect(catalogForRequest(withCiv(civ))).toBe(civCatalog(expected))
    })

    it.each([
        ['undefined', undefined],
        ['null', null],
        ['an array', [withCiv('abbasid')]],
        ['a string', 'abbasid'],
        ['an empty object', {}],
        ['a non-object buildOrder', { buildOrder: 1 }],
        ['a buildOrder with no civ', { buildOrder: {} }],
        ['a number civ', withCiv(1)],
        ['an unknown civ', withCiv('french')],
        ['an empty civ', withCiv('')],
        ['the inherited name constructor', withCiv('constructor')],
        ['the inherited name __proto__', withCiv('__proto__')],
        ['the inherited name toString', withCiv('toString')],
    ])('returns the default civ catalog for %s', (_, body) => {
        expect(catalogForRequest(body)).toBe(civCatalog('english'))
    })
})
