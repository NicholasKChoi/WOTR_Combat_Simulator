import { describe, expect, it } from 'vitest'
import { ENGLISH } from '../test-helpers'
import { parseSearchTemplate } from './template'
import { templateOf } from './test-helpers'

const VALID = '#search hole F 1,2\nstart -> sheep\n#if F\n#end'
const INVALID = '#search hole F 1,2\nstart -> sheep\n#if G\n#end'

describe('templateOf', () => {
    it('returns the template the parser produced for a valid text', () => {
        const parsed = parseSearchTemplate(VALID, ENGLISH)
        if (!parsed.ok) throw new Error('fixture must parse')
        expect(parsed.template.holes.map((hole) => hole.name)).toStrictEqual(['F'])
        expect(templateOf(VALID)).toStrictEqual(parsed.template)
    })

    it('throws with the parse issues as JSON in the message for an invalid text', () => {
        const parsed = parseSearchTemplate(INVALID, ENGLISH)
        if (parsed.ok) throw new Error('fixture must not parse')
        expect(parsed.issues.length).toBeGreaterThan(0)
        expect(() => templateOf(INVALID)).toThrow(JSON.stringify(parsed.issues))
    })
})
