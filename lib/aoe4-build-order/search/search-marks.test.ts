import { describe, expect, it } from 'vitest'
import { searchLineMarks } from './search-marks'
import type { SearchLineMark } from './search-marks'
import { expandSearchTemplate, holeUses } from './template'
import type { SearchPoint } from './template'
import { composeSearchTemplate, DEFAULT_SEARCH_FORM } from './template-form'
import { templateOf } from './test-helpers'

type Row = { name: string; values: string }

const WORK = 'at 9 vils rally capital-town-center -> gold'
const START = 'start -> sheep'

// The body is composed with the form's lines, parsed and expanded at the point, so `lineMap` is the engine's own.
function marked(body: string, rows: Row[], point: SearchPoint) {
    const form = { ...DEFAULT_SEARCH_FORM, holes: rows.map(({ name, values }) => ({ name, values, start: '' })) }
    const composed = composeSearchTemplate(form, body)
    const expanded = expandSearchTemplate(templateOf(composed.text), point)
    if (!expanded.ok) throw new Error(expanded.reason)
    const marks = searchLineMarks({ body, formLines: composed.formLines, lineMap: expanded.lineMap, point, holes: rows })
    return { marks, lineMap: expanded.lineMap, formLines: composed.formLines }
}

const use = (name: string, value: number, values: string) => ({ name, value, values })
const mark = (...uses: SearchLineMark['uses']): SearchLineMark => ({ uses })

const N: Row = { name: 'N', values: '1..4' }
const M: Row = { name: 'M', values: '2,6' }
const B: Row = { name: 'B', values: '0,1' }
const useN = use('N', 3, '1..4')
const useM = use('M', 2, '2,6')
const useB = use('B', 1, '0,1')

describe('searchLineMarks', () => {
    it.each<[string, string, Row[], SearchPoint, (SearchLineMark | null)[]]>([
        ['a hole on a plain line marks only that line', `${START}\nat {N} vils rally capital-town-center -> gold\n${WORK}`, [N], { N: 3 }, [null, mark(useN), null]],
        ['a line in a #repeat body marks every copy', `${START}\n#repeat 2\nat {N} vils rally capital-town-center -> gold\n#end\n${WORK}`, [N], { N: 3 }, [null, mark(useN), mark(useN), null]],
        [
            'a false #if writes no line, so the lines after it keep their own marks',
            `${START}\n#if B\n${WORK}\n#end\nat {N} vils rally capital-town-center -> gold`,
            [B, N],
            { B: 0, N: 3 },
            [null, mark(useN)],
        ],
        [
            'a hole used only in an enclosing expression marks every line written inside its block, and a closed block marks nothing after it',
            `${START}\n#repeat M\n#if B\n${WORK}\n#end\n${WORK}\n#end\n${WORK}`,
            [B, M],
            { B: 1, M: 2 },
            [null, mark(useB, useM), mark(useM), mark(useB, useM), mark(useM), null],
        ],
        [
            'a hole used on a line and in its enclosing block is listed once',
            `${START}\n#repeat M\nat {M} vils rally capital-town-center -> gold\n#end`,
            [M],
            { M: 2 },
            [null, mark(useM), mark(useM)],
        ],
        [
            'several holes on one line are listed in code-unit name order whatever their order in the line or the rows',
            `${START}\nat {Zed + a + Mid} vils rally capital-town-center -> gold`,
            [
                { name: 'Mid', values: '1' },
                { name: 'a', values: '2' },
                { name: 'Zed', values: '3' },
            ],
            { Mid: 1, a: 2, Zed: 3 },
            [null, mark(use('Mid', 1, '1'), use('Zed', 3, '3'), use('a', 2, '2'))],
        ],
    ])('%s', (_label, body, rows, point, expected) => {
        expect(marked(body, rows, point).marks).toStrictEqual(expected)
    })

    it('gives the value from the point and the values text as the row wrote it, under the trimmed row name', () => {
        const point = { N: 120 }
        const holes = [{ name: ' N ', values: '0..300 step 60' }]
        const body = 'at {N} vils rally capital-town-center -> gold'
        expect(searchLineMarks({ body, formLines: 4, lineMap: [5], point, holes })).toStrictEqual([mark(use('N', 120, '0..300 step 60'))])
    })

    it('lists only names that have a holes row', () => {
        const body = 'at {N} vils {X}\nat {X} vils'
        expect(searchLineMarks({ body, formLines: 0, lineMap: [1, 2], point: { N: 1, X: 2 }, holes: [{ name: 'N', values: '1' }] })).toStrictEqual([mark(use('N', 1, '1')), null])
    })

    it.each([-3, 0, 1, 99, 4.5, Number.NaN])('gives null and does not throw for a lineMap number of %s outside a 2 line body at formLines 3', (number) => {
        const input = { body: '{N}\n{N}', formLines: 3, point: { N: 1 }, holes: [{ name: 'N', values: '1' }] }
        expect(searchLineMarks({ ...input, lineMap: [4, number, 5] })).toStrictEqual([mark(use('N', 1, '1')), null, mark(use('N', 1, '1'))])
    })

    it('marks the body lines holeUses lists, directly or through an enclosing block, and names nothing else', () => {
        const rows = [
            { name: 'A', values: '1..3' },
            { name: 'B', values: '0,1' },
            { name: 'N', values: '1..2' },
        ]
        const body = [START, '#if A > 1 and B or N', 'at {A + 0} vils rally capital-town-center -> gold', '#repeat N * 2', '#if B', WORK, '#end', '#end', '#end', WORK, '# A or B or N: a comment names holes in plain words'].join('\n')
        const { marks, lineMap, formLines } = marked(body, rows, { A: 2, B: 1, N: 2 })
        const uses = holeUses(body)
        const bodyLines = lineMap.map((line) => line - formLines)
        const names = new Set(marks.flatMap((entry) => entry?.uses.map((u) => u.name) ?? []))
        expect([...names].sort()).toStrictEqual([...uses.keys()].sort())
        const markedLines = bodyLines.filter((_, at) => marks[at] !== null)
        expect(markedLines).toStrictEqual(bodyLines.filter((line) => line >= 3 && line <= 6))
    })
})
