import { describe, expect, it } from 'vitest'
import { ABBASID, dataForCiv, ENGLISH } from './test-helpers'

describe('dataForCiv', () => {
    it('returns the English data for english and the Abbasid data for abbasid, the instances the helpers export', () => {
        expect(dataForCiv('english')).toBe(ENGLISH)
        expect(dataForCiv('abbasid')).toBe(ABBASID)
    })

    it('gives the two civs different data: the Abbasid build ids are unknown to English', () => {
        expect(ENGLISH.byBaseId.has('house-of-wisdom')).toBe(false)
        expect(ABBASID.byBaseId.has('house-of-wisdom')).toBe(true)
    })
})
