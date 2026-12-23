import { describe, expect, it } from 'vitest'
import { settleSearchMarks, shownSearchMarks } from './search-mark-state'
import type { PageSearchMarks } from './search-mark-state'

const MARKS: PageSearchMarks = { key: 'named:new', text: 'start -> sheep', lines: [{ uses: [{ name: 'N', value: 3, values: '1..4' }] }] }

describe('shownSearchMarks', () => {
    it.each([
        ['the key and the text both match', true, 'named:new', 'start -> sheep'],
        ['another entry is selected', false, 'named:other', 'start -> sheep'],
        ['the text differs', false, 'named:new', 'start -> sheep\n'],
    ])('when %s the marks shown are the lines: %s', (_label, shown, selected, text) => {
        expect(shownSearchMarks(MARKS, selected, text)).toStrictEqual(shown ? MARKS.lines : null)
    })

    it('shows nothing without marks', () => {
        expect(shownSearchMarks(null, 'named:new', 'start -> sheep')).toBeNull()
    })
})

describe('settleSearchMarks', () => {
    it('arms the marks the first time they show', () => {
        expect(settleSearchMarks(MARKS, false, 'named:new', 'start -> sheep')).toStrictEqual({ marks: MARKS, armed: true })
    })

    it.each([
        ['an edit of the text held when Add to set ran', 'named:old', 'edited'],
        ['selecting other entries before the new build', 'named:other', 'start -> sheep'],
    ])('keeps marks that have not shown yet through %s', (_label, selected, text) => {
        expect(settleSearchMarks(MARKS, false, selected, text)).toStrictEqual({ marks: MARKS, armed: false })
    })

    it.each([
        ['a first edit of the text', 'named:new', 'start -> sheep!'],
        ['selecting another entry', 'named:other', 'start -> sheep'],
    ])('drops marks that have shown on %s', (_label, selected, text) => {
        expect(settleSearchMarks(MARKS, true, selected, text)).toStrictEqual({ marks: null, armed: false })
    })

    it('keeps shown marks while the key and text still match', () => {
        expect(settleSearchMarks(MARKS, true, 'named:new', 'start -> sheep')).toStrictEqual({ marks: MARKS, armed: true })
    })
})
