import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { GameData } from '../data'
import { formatBuildOrderText, parseBuildOrderText } from '../parse-text'
import { SIM_INPUT_BOUNDS, buildOrderCatalog } from '../schema'
import { ABBASID, ENGLISH } from '../test-helpers'
import { textToBuildOrder } from '../text-to-build'
import { combinationCount, expandSearchTemplate, holeUses, holeValueCount, parseSearchTemplate, parseTemplateSeconds, readSearchDirectives } from './template'
import type { SearchPoint, SearchTemplate } from './template'
import { templateIssues, templateOf } from './test-helpers'

const SEARCH_DIR = new URL('../../../data/aoe4-build-order/search/', import.meta.url)
const HOLE = '#search hole F 6..10'
// Uses F only in an #if condition, so the start-point paste check sees nothing but the start line.
const BODY = 'start -> sheep\n#if F\n#end'

function expanded(source: SearchTemplate, point: SearchPoint) {
    const result = expandSearchTemplate(source, point)
    if (!result.ok) throw new Error(`expected text, got ${result.reason}`)
    return result
}

// Lines inside `#if T` are dropped at the start point (T = 0), so they may hold text the paste check rejects.
function probeText(body: string, holes: string[] = []): string {
    return ['#search hole T 0,1', ...holes, '#if T', body, '#end', 'start -> sheep'].join('\n')
}

function probe(body: string, holes: string[] = []): SearchTemplate {
    return templateOf(probeText(body, holes))
}

// The lines `body` writes (the trailing start line dropped), or the failure reason as the only line.
function probeLines(body: string, holes: string[], point: Record<string, number>): string[] {
    const result = expandSearchTemplate(probe(body, holes), { T: 1, ...point })
    return result.ok ? result.text.split('\n').slice(0, -1) : [result.reason]
}

function deepFreeze<T>(value: T): T {
    if (typeof value === 'object' && value !== null) {
        Object.values(value as object).forEach(deepFreeze)
        Object.freeze(value)
    }
    return value
}

function holesUsedInIf(count: number): string {
    const names = Array.from({ length: count }, (_, index) => `H${index + 1}`)
    return [...names.map((name) => `#search hole ${name} 1..2`), 'start -> sheep', `#if ${names.join(' + ')}`, '#end'].join('\n')
}

const SUM_20000 = `#if ${Array(20000).fill('N').join(' + ')}`
const WORK_REASON = `expansion work passes ${10 * SIM_INPUT_BOUNDS.textChars.max} (template lines visited plus expression items evaluated)`

function repeat200(depth: number, body: string[]): string[] {
    return [...Array(depth).fill('#repeat 200'), ...body, ...Array(depth).fill('#end')]
}

// The outer count is the hole N, so a start point of N = 0 writes no copies.
function repeatNText(inner: string[], start: number): string {
    return [`#search hole N 0,200 = ${start}`, 'start -> sheep', '#repeat N', ...inner, '#end'].join('\n')
}

const ONE_TC = [
    '#search name English 1TC Council Hall (aoeivbuilds 259)',
    '#search hole F 6..10 = 8',
    '#search hole W 12..20 step 2 = 16',
    '#search hole B 0,180,240,300 = 240',
    '#search hole R 0..8 step 2 = 6',
    '#search hole farms 2..6 = 4',
    '#search hole barracks 0..2 = 1',
    '#search duration 20:00',
    '#search score military at 15:00 20:00',
    '#search float weight 4 from 8:00 to 16:00',
    '#search age 2 by 4:40',
    '#search stall 120s',
    '#search budget 1500',
    'start -> sheep',
    'at {F} vils rally capital-town-center -> gold',
    'at {F+1} vils build mining-camp from gold then gold',
    'at {W} vils rally capital-town-center -> wood',
    '#if B > 0',
    '@{B} build barracks from wood then wood',
    'produce spearman from barracks',
    '#end',
    '#repeat 40',
    '#repeat barracks',
    'when wood >= 150 build barracks from wood then wood',
    'produce spearman from barracks',
    '#end',
    'when wood >= {farms*37} build farm from wood then farm x{farms}',
    '#end',
    '#if R > 0',
    'when food >= 400 move {R} sheep to wood',
    '#end',
].join('\n')

describe('parseSearchTemplate', () => {
    it('fills every field the template does not set with the design default', () => {
        const parsed = templateOf(`${HOLE}\n#search hole G 1,2,3 = 2\nstart -> sheep\n#if F + G\n#end`)
        const { lines: _lines, ...fields } = parsed
        expect(fields).toStrictEqual({
            name: '',
            holes: [
                { name: 'F', values: [6, 7, 8, 9, 10], start: 6 },
                { name: 'G', values: [1, 2, 3], start: 2 },
            ],
            durationSeconds: 1200,
            score: { category: 'military', times: [900, 1200], floatWeight: 4, floatFrom: 480, floatTo: 960 },
            constraints: { ages: [], stallSeconds: 120 },
            budget: 1500,
            seed: 1,
        })
    })

    it.each<[string, string, (parsed: SearchTemplate) => unknown, unknown]>([
        ['a range', '#search hole F 6..10', (t) => t.holes[0].values, [6, 7, 8, 9, 10]],
        ['a range with step', '#search hole F 12..20 step 2', (t) => t.holes[0].values, [12, 14, 16, 18, 20]],
        ['a range whose last step overshoots', '#search hole F 1..10 step 4', (t) => t.holes[0].values, [1, 5, 9]],
        ['an explicit list in written order', '#search hole F 300,0,240,180', (t) => t.holes[0].values, [300, 0, 240, 180]],
        ['an explicit list with a space after each comma', '#search hole F 6, 8', (t) => t.holes[0].values, [6, 8]],
        ['an = v start', '#search hole F 6..10 = 8', (t) => t.holes[0].start, 8],
        ['100 values', '#search hole F 1..100', (t) => t.holes[0].values.length, 100],
        ['duration', `${HOLE}\n#search duration 25:30`, (t) => t.durationSeconds, 1530],
        ['duration 1:00', `${HOLE}\n#search duration 1:00\n#search score military at 1:00\n#search float weight 4 from 0:00 to 1:00`, (t) => t.durationSeconds, 60],
        ['duration 60:00', `${HOLE}\n#search duration 60:00`, (t) => t.durationSeconds, 3600],
        ['score with one time', `${HOLE}\n#search score research at 10:00`, (t) => [t.score.category, t.score.times], ['research', [600]]],
        ['score with several times', `${HOLE}\n#search score villagers at 12:00 5:00 8:30`, (t) => [t.score.category, t.score.times], ['villagers', [720, 300, 510]]],
        ['8 score times', `${HOLE}\n#search score military at 1:00 2:00 3:00 4:00 5:00 6:00 7:00 8:00`, (t) => t.score.times.length, 8],
        ['float', `${HOLE}\n#search float weight 2 from 5:00 to 10:00`, (t) => [t.score.floatWeight, t.score.floatFrom, t.score.floatTo], [2, 300, 600]],
        ['float weight 0', `${HOLE}\n#search float weight 0 from 5:00 to 10:00`, (t) => t.score.floatWeight, 0],
        ['float weight 2.5', `${HOLE}\n#search float weight 2.5 from 5:00 to 10:00`, (t) => t.score.floatWeight, 2.5],
        [
            'age lines in any order',
            `${HOLE}\n#search age 4 by 18:00\n#search age 2 by 4:40\n#search age 3 by 10:00`,
            (t) => t.constraints.ages,
            [{ age: 2, by: 280 }, { age: 3, by: 600 }, { age: 4, by: 1080 }],
        ],
        ['stall 0s', `${HOLE}\n#search stall 0s`, (t) => t.constraints.stallSeconds, 0],
        ['budget', `${HOLE}\n#search budget 250`, (t) => t.budget, 250],
        ['budget 1', `${HOLE}\n#search budget 1`, (t) => t.budget, 1],
        ['budget 20000', `${HOLE}\n#search budget 20000`, (t) => t.budget, 20000],
        ['seed', `${HOLE}\n#search seed 42`, (t) => t.seed, 42],
        ['name with spaces', `${HOLE}\n#search name English 1TC  Council Hall`, (t) => t.name, 'English 1TC  Council Hall'],
    ])('reads %s', (_label, header, field, expected) => {
        expect(field(templateOf(`${header}\n${BODY}`))).toStrictEqual(expected)
    })

    it('accepts 16 holes', () => {
        const result = parseSearchTemplate(holesUsedInIf(16), ENGLISH)
        expect(result.ok ? result.template.holes.length : result.issues).toBe(16)
    })

    it.each([
        ['an unknown #search word', '#search colour red', 2, "unknown '#search' word 'colour'"],
        ['a time with one seconds digit', '#search duration 4:7', 2, 'expected a time as m:ss'],
        ['a time with seconds past 59', '#search duration 4:75', 2, 'expected a time as m:ss'],
        ['a bad number', '#search budget 1e3', 2, 'budget must be an integer'],
        ['a duplicate hole name', '#search hole F 1..2', 2, "hole 'F' is already declared on line 1"],
        ['a duplicate age', '#search age 2 by 4:00\n#search age 2 by 5:00', 3, 'age 2 already has a deadline on line 2'],
        ['a start value not in the list', '#search hole G 1..5 = 9', 2, "start value 9 is not one of the values of 'G'"],
        ['a range with b < a', '#search hole G 5..1', 2, 'range 5..1 ends before it starts'],
        ['a range with step 0', '#search hole G 1..5 step 0', 2, 'range step 0 must be above 0'],
        ['a range with a negative step', '#search hole G 1..5 step -1', 2, 'range step -1 must be above 0'],
        ['a second duration line', '#search duration 20:00\n#search duration 20:00', 3, "second '#search duration' line; the first is on line 2"],
        ['a second score line', '#search score military at 1:00\n#search score military at 1:00', 3, "second '#search score' line"],
        ['a second float line', '#search float weight 1 from 1:00 to 2:00\n#search float weight 1 from 1:00 to 2:00', 3, "second '#search float' line"],
        ['a second stall line', '#search stall 0s\n#search stall 0s', 3, "second '#search stall' line"],
        ['a second budget line', '#search budget 5\n#search budget 5', 3, "second '#search budget' line"],
        ['a second seed line', '#search seed 5\n#search seed 5', 3, "second '#search seed' line"],
        ['a second name line', '#search name a\n#search name a', 3, "second '#search name' line"],
        ['a hole named and', '#search hole and 1..2', 2, "hole name 'and' must be a letter then letters or digits, and not 'and' or 'or'"],
        ['a hole named or', '#search hole or 1..2', 2, "hole name 'or' must be"],
        ['a hole name with a leading digit', '#search hole 1G 1..2', 2, "hole name '1G' must be"],
        ['a hole name with a character outside letters and digits', '#search hole G_1 1..2', 2, "hole name 'G_1' must be"],
        ['a duplicate value in a list', '#search hole G 1,2,1', 2, 'value 1 is listed twice'],
        ['a list with values separated by spaces', '#search hole G 1 2', 2, "a hole value must be an integer, got '1 2'"],
        ['101 values', '#search hole G 0..100', 2, '101 values, more than 100'],
        ['101 listed values', `#search hole G ${Array.from({ length: 101 }, (_, index) => index).join(',')}`, 2, '101 values, more than 100'],
        ['budget 0', '#search budget 0', 2, 'budget 0 is outside 1..20000'],
        ['budget 20001', '#search budget 20001', 2, 'budget 20001 is outside 1..20000'],
        ['duration 0:59', '#search duration 0:59', 2, 'duration 59 is outside 60..3600'],
        ['duration 60:01', '#search duration 60:01', 2, 'duration 3601 is outside 60..3600'],
        ['9 score times', '#search score military at 1:00 2:00 3:00 4:00 5:00 6:00 7:00 8:00 9:00', 2, '9 score times, expected 1..8'],
        ['a score time past the duration', '#search score military at 20:01', 2, 'score time 20:01 is past the duration 20:00'],
        ['a default score time past a short duration', '#search duration 15:59\n#search float weight 4 from 1:00 to 2:00', 2, 'default score time 20:00 is past the duration 15:59'],
        ['a default float window past a short duration', '#search duration 15:00\n#search score military at 10:00', 2, 'default float window end 16:00 is past the duration 15:00'],
        ['a float window with from equal to to', '#search float weight 4 from 8:00 to 8:00', 2, 'float window must end after it starts, got 8:00 to 8:00'],
        ['a float window with from after to', '#search float weight 4 from 9:00 to 8:00', 2, 'float window must end after it starts, got 9:00 to 8:00'],
        ['a float end past a duration before it', '#search duration 15:00\n#search score military at 10:00\n#search float weight 4 from 8:00 to 15:01', 4, 'float window end 15:01 is past the duration 15:00'],
        ['a float end past a duration after it', '#search score military at 10:00\n#search float weight 4 from 8:00 to 15:01\n#search duration 15:00', 3, 'float window end 15:01 is past the duration 15:00'],
        ['a negative float weight', '#search float weight -1 from 8:00 to 9:00', 2, "float weight must be a number of at least 0, got '-1'"],
        ['age 1', '#search age 1 by 4:00', 2, 'age 1 must be 2, 3 or 4'],
        ['age 5', '#search age 5 by 4:00', 2, 'age 5 must be 2, 3 or 4'],
        ['a float weight too long to be finite', `#search float weight ${'9'.repeat(400)} from 8:00 to 9:00`, 2, 'float weight must be a number of at least 0'],
        ['an age time past the safe integer range', `#search age 2 by ${'9'.repeat(20)}:00`, 2, 'is past the safe integer range'],
        ['a token longer than the quote cap, shortened', `#search ${'x'.repeat(60)}`, 2, `unknown '#search' word '${'x'.repeat(40)}...'`],
    ])('reports %s as a directive issue on its line', (_label, directives, line, message) => {
        expect(templateIssues(`${HOLE}\n${directives}\n${BODY}`)).toStrictEqual([{ code: 'directive', message: expect.stringContaining(message), line }])
    })

    it('rejects a 17th hole on its line', () => {
        expect(templateIssues(holesUsedInIf(17))).toStrictEqual([{ code: 'directive', message: 'more than 16 holes', line: 17 }])
    })

    it.each([
        ['a body hole naming no declared hole', `${HOLE}\n${BODY}\nat {X} vils research wheelbarrow`, [['hole', 5]]],
        ['an #if expression naming no declared hole', `${HOLE}\n${BODY}\n#if X\n#end`, [['hole', 5]]],
        ['a #repeat expression naming no declared hole', `${HOLE}\n${BODY}\n#repeat X\n#end`, [['hole', 5]]],
        ['a hole used nowhere, on its declaration line', `${HOLE}\n#search hole G 1..2\n${BODY}`, [['hole', 2]]],
        ['a lowercase use of an uppercase hole', `${HOLE}\n${BODY}\nat {f} vils research wheelbarrow`, [['hole', 5]]],
    ])('reports %s as a hole issue', (_label, text, expected) => {
        expect(templateIssues(text).map((found) => [found.code, found.line])).toStrictEqual(expected)
    })

    it.each([
        ['used only in an #if condition', `${HOLE}\n${BODY}`],
        ['declared after the line that uses it', `start -> sheep\n#if F\n#end\n${HOLE}`],
    ])('accepts a hole %s', (_label, text) => {
        const result = parseSearchTemplate(text, ENGLISH)
        expect(result.ok ? result.template.holes.map((hole) => hole.name) : result.issues).toStrictEqual(['F'])
    })

    it.each([
        ['{F+}', 'at {F+} vils', 'expression ends early'],
        ['an unopened parenthesis', 'at {(F+1} vils', "unbalanced '('"],
        ['an unclosed parenthesis', 'at {F+1)} vils', "unbalanced ')'"],
        ['a comparison inside {}', 'at {F == 1} vils', "'==' is only allowed in #if"],
        ['and inside {}', 'at {F and 1} vils', "'and' is only allowed in #if"],
        ['a comparison inside #repeat', '#repeat F > 1\n#end', "'>' is only allowed in #if"],
        ['an unclosed {', 'at {F vils', "unclosed '{'"],
        ['#if with no expression', '#if\n#end', 'missing expression'],
        ['#repeat with no expression', '#repeat  \n#end', 'missing expression'],
    ])('reports %s as an expr issue', (_label, line, message) => {
        expect(templateIssues(`${HOLE}\n${BODY}\n${line}`)).toStrictEqual([{ code: 'expr', message: expect.stringContaining(message), line: 5 }])
    })

    const nested = (depth: number) => Array.from({ length: depth }, (_, index) => (index % 2 === 0 ? '#if F' : '#repeat 1'))

    it.each([
        ['#end with no open block', `${HOLE}\n${BODY}\n#end`, 5, "'#end' with no open block"],
        ['a block left open, on its opening line', `${HOLE}\n#repeat 2\n${BODY}`, 2, "#repeat block is never closed with '#end'"],
        ['nesting 9 deep, #if and #repeat counted together', [HOLE, ...nested(9), ...Array(9).fill('#end'), BODY].join('\n'), 10, 'blocks nest more than 8 deep'],
    ])('reports %s as a block issue', (_label, text, line, message) => {
        expect(templateIssues(text)).toStrictEqual([{ code: 'block', message, line }])
    })

    it('accepts blocks nested 8 deep', () => {
        expect(templateIssues([HOLE, ...nested(8), ...Array(8).fill('#end'), BODY].join('\n'))).toStrictEqual([])
    })

    it.each([
        ['an empty file', '', [['empty', 1]]],
        ['a file of comments only', '# one\n# two', [['empty', 1]]],
        ['a body hole with no hole declared', 'start -> sheep\nat {F} vils research wheelbarrow', [['empty', 1], ['hole', 2]]],
    ])('reports %s as an empty issue', (_label, text, expected) => {
        expect(templateIssues(text).map((found) => [found.code, found.line])).toStrictEqual(expected)
    })

    it('returns every issue sorted by line and skips the paste check while any exists', () => {
        const text = [HOLE, '#if F', '#search budget 0', 'at {X} vils produce knigt from stable', '#search hole G 5..1', 'start -> sheep'].join('\n')
        expect(templateIssues(text).map((found) => [found.code, found.line])).toStrictEqual([
            ['block', 2],
            ['directive', 3],
            ['hole', 4],
            ['directive', 5],
        ])
    })

    it('reports a paste issue on the template line of the offending text', () => {
        const text = `${HOLE}\n# knights\nstart -> sheep\nat {F} vils produce knigt from stable`
        expect(templateIssues(text)).toStrictEqual([{ code: 'paste', message: 'at start point: line 4: unknown unit "knigt"', line: 4 }])
    })

    it('names template lines only in a paste issue that cites an earlier step', () => {
        const text = `${HOLE}\n# eco\nstart -> sheep\nat {F} vils research wheelbarrow\nresearch wheelbarrow`
        expect(templateIssues(text)).toStrictEqual([{ code: 'paste', message: 'at start point: line 5: wheelbarrow is already researched by line 4', line: 5 }])
    })

    it('reports more than 1000 written-out steps as a paste issue on line 1', () => {
        const text = `${HOLE}\n${BODY}\n#repeat 40\n#repeat 30\npause capital-town-center\n#end\n#end`
        expect(templateIssues(text)).toStrictEqual([{ code: 'paste', message: 'at start point: steps: 1200 steps, more than 1000', line: 1 }])
    })

    it('reports a start point whose expansion fails as a paste issue on line 1', () => {
        expect(templateIssues(`${HOLE}\n${BODY}\nat {F/0} vils research wheelbarrow`)).toStrictEqual([{ code: 'paste', message: 'at start point: division by zero', line: 1 }])
    })

    it('reports a start point that passes the expansion work bound as a paste issue on line 1', () => {
        expect(templateIssues(repeatNText(repeat200(3, [SUM_20000, '#end']), 200))).toStrictEqual([
            { code: 'paste', message: expect.stringMatching(/^at start point: expansion work passes/), line: 1 },
        ])
    })

    it('gives deeply equal results for the same text', () => {
        expect(parseSearchTemplate(ONE_TC, ENGLISH)).toStrictEqual(parseSearchTemplate(ONE_TC, ENGLISH))
    })
})

describe('expandSearchTemplate', () => {
    const comparisons = ['==', '!=', '<', '<=', '>', '>='].flatMap((op) =>
        [
            [1, 1],
            [1, 2],
            [2, 1],
        ].map(([A, B]) => {
            const kept = { '==': A === B, '!=': A !== B, '<': A < B, '<=': A <= B, '>': A > B, '>=': A >= B }[op]
            return [`A ${op} B with A = ${A}, B = ${B}`, `#if A ${op} B\nkept\n#end`, { A, B }, kept ? ['kept'] : []] as const
        }),
    )
    const AB = ['#search hole A 0..2', '#search hole B -2..3']
    const ABC = [...AB, '#search hole C 0..3']

    it.each<readonly [string, string, Record<string, number>, readonly string[]]>([
        ['* before +', '{2+3*4} {(2+3)*4}', {}, ['14 20']],
        ['- left to right', '{10-4-3}', {}, ['3']],
        ['/ left to right', '{8/2/2}', {}, ['2']],
        ['/ toward zero', '{7/2} {(0-7)/2}', {}, ['3 -3']],
        ['and before or', '#if A == 1 or B == 2 and C == 3\nkept\n#end', { A: 1, B: 0, C: 0 }, ['kept']],
        ['comparisons as 1 or 0', '#if (A == A) + (B < 3) == 2\nkept\n#end', { A: 0, B: 0, C: 0 }, ['kept']],
        ...comparisons.map(([label, body, point, lines]) => [label, body, { ...point, C: 0 }, lines] as const),
        ['a bare #if B for B = 3', '#if B\nkept\n#end', { A: 0, B: 3, C: 0 }, ['kept']],
        ['a bare #if B for B = -2', '#if B\nkept\n#end', { A: 0, B: -2, C: 0 }, ['kept']],
        ['a bare #if B for B = 0', '#if B\nkept\n#end', { A: 0, B: 0, C: 0 }, []],
        ['#if per copy inside #repeat', '#repeat B\n#if A\nx\n#end\ny\n#end', { A: 1, B: 2, C: 0 }, ['x', 'y', 'x', 'y']],
        ['#if false inside #repeat', '#repeat B\n#if A\nx\n#end\ny\n#end', { A: 0, B: 2, C: 0 }, ['y', 'y']],
        ['#repeat inside #if', '#if A\n#repeat B\nx\n#end\n#end', { A: 1, B: 3, C: 0 }, ['x', 'x', 'x']],
    ])('evaluates %s', (_label, body, point, lines) => {
        const usesHoles = Object.keys(point).length > 0
        expect(probeLines(usesHoles ? `${body}\n#if A + B + C\n#end` : body, usesHoles ? ABC : [], point)).toStrictEqual(lines)
    })

    it.each<[string, string, Record<string, number>, string]>([
        ['an offset hole', 'at {F+1} vils', { F: 8 }, 'at 9 vils'],
        ['a count hole', 'x{F}', { F: 4 }, 'x4'],
        ['a product hole', 'wood >= {F*37}', { F: 4 }, 'wood >= 148'],
        ['two holes on one line', '{F} and {G}', { F: 8, G: 3 }, '8 and 3'],
        ['@{B} as m:ss for 240', '@{F}', { F: 240 }, '@4:00'],
        ['@{B} as m:ss for 65', '@{F}', { F: 65 }, '@1:05'],
        ['@{B} as m:ss for 0', '@{F}', { F: 0 }, '@0:00'],
        ['@{B} as m:ss for 3600', '@{F}', { F: 3600 }, '@60:00'],
        ['a count hole of 65 as an integer', 'at {F} vils', { F: 65 }, 'at 65 vils'],
    ])('writes %s', (_label, body, point, line) => {
        const holes = ['#search hole F 0,3,4,8,65,240,3600', '#search hole G 3']
        expect(probeLines(`${body}\n#if F + G\n#end`, holes, { G: 3, ...point })).toStrictEqual([line])
    })

    it('keeps a comment line verbatim without reading its holes', () => {
        const result = parseSearchTemplate(probeText('#  at {F}  or {X} vils\n{F}', ['#search hole F 8']), ENGLISH)
        expect(result.ok ? expandSearchTemplate(result.template, { T: 1, F: 8 }) : result.issues).toStrictEqual({
            ok: true,
            text: '#  at {F}  or {X} vils\n8\nstart -> sheep',
            lineMap: [4, 5, 7],
        })
    })

    it.each([0, 200])('writes a #repeat of %i as that many copies', (count) => {
        expect(probeLines('#repeat N\nx\n#end', ['#search hole N 0,200'], { N: count })).toStrictEqual(Array(count).fill('x'))
    })

    it('multiplies nested repeats', () => {
        expect(probeLines('#repeat 3\n#repeat N\nx\n#end\n#end', ['#search hole N 4'], { N: 4 })).toHaveLength(12)
    })

    it('maps each output line to its template line, without directive lines', () => {
        const text = '#search hole N 1..3\n# note\nstart -> sheep\n#repeat N\npause capital-town-center\n#end\n#if N > 1\nresearch wheelbarrow\n#end'
        expect(expanded(templateOf(text), { N: 2 })).toStrictEqual({
            ok: true,
            text: '# note\nstart -> sheep\npause capital-town-center\npause capital-town-center\nresearch wheelbarrow',
            lineMap: [2, 3, 5, 5, 8],
        })
    })

    it.each<[string, string[], string]>([
        ['eight nested #repeat 200 with a body line', repeat200(7, ['x']), `expanded text passes ${SIM_INPUT_BOUNDS.textChars.max} characters`],
        ['eight nested #repeat 200 with a body that writes nothing', repeat200(7, []), WORK_REASON],
        ['an #if summing 20000 hole terms in #repeat N and three #repeat 200', repeat200(3, [SUM_20000, '#end']), WORK_REASON],
        ['an #if summing 20000 hole terms evaluated 200 times, counting its expression items', [SUM_20000, '#end'], WORK_REASON],
    ])('returns a reason for %s', (_label, inner, reason) => {
        expect(expandSearchTemplate(templateOf(repeatNText(inner, 0)), { N: 200 })).toStrictEqual({ ok: false, reason })
    })

    it.each<[string, string, string[], Record<string, number>, string]>([
        ['division by zero', '{F/(F-F)}', ['#search hole F 1'], { F: 1 }, 'division by zero'],
        ['a #repeat count of -1', '#repeat N\n#end', ['#search hole N -1,201'], { N: -1 }, '#repeat count -1 on line 4 is outside 0..200'],
        ['a #repeat count of 201', '#repeat N\n#end', ['#search hole N -1,201'], { N: 201 }, '#repeat count 201 on line 4 is outside 0..200'],
        ['a negative time', '@{0-F}', ['#search hole F 1'], { F: 1 }, 'time -1 on line 4 is negative'],
        ['a value past the safe integer range', '{F*9007199254740991}', ['#search hole F 2'], { F: 2 }, 'value 18014398509481982 is past the safe integer range'],
    ])('returns a reason for %s', (_label, body, holes, point, reason) => {
        expect(expandSearchTemplate(probe(body, holes), { T: 1, ...point })).toStrictEqual({ ok: false, reason })
    })

    it('gives the same text and lineMap for the same point', () => {
        const source = templateOf(ONE_TC)
        expect(expandSearchTemplate(source, point)).toStrictEqual(expandSearchTemplate(source, point))
    })

    it.each<[string, SearchPoint]>([
        ['a point missing a declared hole', { T: 1 }],
        ['a point whose value is not in the list', { T: 1, F: 7 }],
    ])('throws for %s', (_label, point) => {
        const source = probe('{F}', ['#search hole F 6,8'])
        expect(() => expandSearchTemplate(source, { T: 1, F: 8 })).not.toThrow()
        expect(() => expandSearchTemplate(source, point)).toThrow(/F = /)
    })

    const point = { F: 9, W: 14, B: 300, R: 2, farms: 5, barracks: 2 }

    it('expands a structuredClone of a template to the same text', () => {
        const source = templateOf(ONE_TC)
        expect(expandSearchTemplate(structuredClone(source), point)).toStrictEqual(expandSearchTemplate(source, point))
    })

    it('expands a deeply frozen template to the same text', () => {
        const source = templateOf(ONE_TC)
        expect(expandSearchTemplate(deepFreeze(structuredClone(source)), point)).toStrictEqual(expandSearchTemplate(source, point))
    })

    it('leaves the template unchanged when it expands', () => {
        const source = templateOf(ONE_TC)
        const before = structuredClone(source)
        expandSearchTemplate(source, point)
        expect(source).toStrictEqual(before)
    })
})

describe('the template civ', () => {
    const ABBASID_TEMPLATE = `${HOLE}\nciv: abbasid\n${BODY}`
    const mismatch = (civ: string, data: string, line: number) => ({ code: 'paste', message: `template civ "${civ}" does not match the search data "${data}"`, line })
    const issuesFor = (text: string, data: GameData) => {
        const result = parseSearchTemplate(text, data)
        return result.ok ? [] : result.issues
    }

    it.each<[string, string, GameData, ReturnType<typeof mismatch>]>([
        ['an Abbasid template against English data, on the civ line', ABBASID_TEMPLATE, ENGLISH, mismatch('abbasid', 'english', 2)],
        ['an English template against Abbasid data, on line 1', `${HOLE}\n${BODY}`, ABBASID, mismatch('english', 'abbasid', 1)],
        ['an unknown first civ line against Abbasid data, on that line', `${HOLE}\nciv: french\n${BODY}`, ABBASID, mismatch('english', 'abbasid', 2)],
    ])('reports one mismatch issue for %s', (_label, text, data, expected) => {
        expect(issuesFor(text, data)).toStrictEqual([expected])
    })

    it('reports the mismatch together with the other issues', () => {
        const text = `${HOLE}\n#search budget 0\nciv: abbasid\n${BODY}`
        expect(issuesFor(text, ENGLISH)).toStrictEqual([
            { code: 'directive', message: 'budget 0 is outside 1..20000', line: 2 },
            mismatch('abbasid', 'english', 3),
        ])
    })

    // The start-point paste check rejects an expansion that loses or moves the civ line, so a parsed template keeps it first.
    it('parses an Abbasid template with Abbasid data, the expanded civ line mapped to its template line', () => {
        const source = parseSearchTemplate(ABBASID_TEMPLATE, ABBASID)
        expect(source.ok).toBe(true)
        if (!source.ok) return
        expect(expanded(source.template, { F: 6 }).lineMap[0]).toBe(2)
    })

    it('fails with a paste issue when the only civ line sits in an #if block the start point skips', () => {
        const text = ['#search hole T 0,1', '#if T', 'civ: abbasid', '#end', 'start -> sheep'].join('\n')
        expect(issuesFor(text, ABBASID)).toStrictEqual([{ code: 'paste', message: 'at start point: civ: unknown civ "english"', line: 1 }])
    })

    const SHIPPED = readdirSync(SEARCH_DIR).filter((file) => file.endsWith('.search.txt'))

    it('has shipped templates', () => {
        expect(SHIPPED.length).toBeGreaterThan(0)
    })

    // templateOf runs the start-point paste check against English data, so the expansion already parses as English.
    it.each(SHIPPED)('expands %s at its start point to text with no civ line, parsed or formatted', (file) => {
        const text = readFileSync(new URL(file, SEARCH_DIR), 'utf8')
        const source = templateOf(text)
        const start = Object.fromEntries(source.holes.map((hole) => [hole.name, hole.start]))
        const result = parseBuildOrderText(expanded(source, start).text)
        if (!result.ok) throw new Error(`expected the start point to parse, got ${JSON.stringify(result.issues)}`)
        expect('civ' in result.lines).toBe(false)
        expect(formatBuildOrderText(result.order).split('\n').some((line) => line.startsWith('civ:'))).toBe(false)
    })
})

describe('the 1TC example template', () => {
    const startOf = (source: SearchTemplate) => Object.fromEntries(source.holes.map((hole) => [hole.name, hole.start]))

    it('parses with the start point its = values name', () => {
        const source = templateOf(ONE_TC)
        expect(source.name).toBe('English 1TC Council Hall (aoeivbuilds 259)')
        expect(startOf(source)).toStrictEqual({ F: 8, W: 16, B: 240, R: 6, farms: 4, barracks: 1 })
    })

    it('expands at its start point to text the paste check accepts', () => {
        const source = templateOf(ONE_TC)
        expect(textToBuildOrder(expanded(source, startOf(source)).text, buildOrderCatalog(ENGLISH)).ok).toBe(true)
    })

    it.each<[string, SearchPoint, [string, string][]]>([
        ['B', { B: 300 }, [['@4:00 build barracks', '@5:00 build barracks']]],
        ['F', { F: 9 }, [['at 8 vils rally', 'at 9 vils rally'], ['at 9 vils build mining-camp', 'at 10 vils build mining-camp']]],
        ['farms', { farms: 2 }, [['>= 148 build farm from wood then farm x4', '>= 74 build farm from wood then farm x2']]],
    ])('changes the lines of %s when it moves', (_label, moved, replacements) => {
        const source = templateOf(ONE_TC)
        const start = startOf(source)
        const startText = expanded(source, start).text
        let text = startText
        for (const [from, to] of replacements) {
            expect(text).toContain(from)
            text = text.split(from).join(to)
        }
        expect(expanded(source, { ...start, ...moved }).text).toBe(text)
    })
})

describe('readSearchDirectives', () => {
    it('returns each #search line with its line, word and argument text, and every other line in order', () => {
        const text = ['start -> sheep', '  #search hole F 6..10 = 7  ', '#if F', '#search   name   My   build ', '#end', '#search', '  at 1:00 x #search not a directive  '].join('\n')
        expect(readSearchDirectives(text)).toEqual({
            directives: [
                { line: 2, word: 'hole', args: 'F 6..10 = 7' },
                { line: 4, word: 'name', args: 'My   build' },
                { line: 6, word: '', args: '' },
            ],
            rest: ['start -> sheep', '#if F', '#end', '  at 1:00 x #search not a directive  '],
        })
    })

    it('finds a #search line after body text and returns no directives for a text without one', () => {
        expect(readSearchDirectives('start -> sheep\n#search seed 3').directives).toEqual([{ line: 2, word: 'seed', args: '3' }])
        const plain = 'start -> sheep\n\n#searching x\n#if F'
        expect(readSearchDirectives(plain)).toEqual({ directives: [], rest: plain.split('\n') })
    })

    it('keeps template issue lines as the original lines for #search lines after body text and inside a block', () => {
        const text = ['start -> sheep', '#search hole F 6..10', '#if F', '#search duration xx', '#end', 'at 1:00 {F}', '#search budget 0'].join('\n')
        expect(templateIssues(text).map(({ code, line }) => [code, line])).toEqual([['directive', 4], ['directive', 7]])
    })
})

describe('parseTemplateSeconds', () => {
    const withDuration = (time: string) => [HOLE, '#search score military at 1:00', '#search float weight 4 from 0:10 to 0:50', `#search duration ${time}`, BODY].join('\n')

    it.each([['15:30'], ['60:00']])('gives the seconds parseSearchTemplate gives for the duration %j', (time) => {
        expect(parseTemplateSeconds(time)).toBe(templateOf(withDuration(time)).durationSeconds)
    })

    it.each([['10:60'], ['abc'], ['']])('gives null for %j, a time the parser rejects with a time issue', (time) => {
        expect(parseTemplateSeconds(time)).toBeNull()
        expect(templateIssues(withDuration(time)).map(({ code, line }) => [code, line])).toEqual([['directive', 4]])
    })
})

describe('holeUses', () => {
    const uses = (body: string) => Object.fromEntries(holeUses(body))

    it.each<[string, string, Record<string, { lines: number[]; count: number }>]>([
        ['an empty body', '', {}],
        ['two uses on one line count 2 and list the line once', 'a {N} b {N}', { N: { lines: [1], count: 2 } }],
        ['{N*N} counts 2', 'x {N*N}', { N: { lines: [1], count: 2 } }],
        ['@{T} is a use of T', 'at @{T} vils', { T: { lines: [1], count: 1 } }],
        ['an #if expression counts on its own line and so does a line inside the block', '#if A and B\n{A}\n#end', { A: { lines: [1, 2], count: 2 }, B: { lines: [1], count: 1 } }],
        ['a #repeat expression counts on its own line', '#repeat N + 1\nx\n#end', { N: { lines: [1], count: 1 } }],
        ['a line in a #repeat is listed once however many copies it writes', '#repeat 3\n{X}\n#end', { X: { lines: [2], count: 1 } }],
        ['a #search line contributes nothing', '#search name {Q}', {}],
        ['an #end line contributes nothing', '#end {Q}', {}],
        ['another # line contributes nothing', '#comment {Q}', {}],
        ['a name used on several lines lists them ascending', '{A}\nplain\n{B}\n{A}', { A: { lines: [1, 4], count: 2 }, B: { lines: [3], count: 1 } }],
        ['a keyword and a number are not names', '#if 1 and 2 or Z', { Z: { lines: [1], count: 1 } }],
        ['an unclosed { drops its line, including a use before the {', '{A} then {B\n{C}\n{D} ok', { C: { lines: [2], count: 1 }, D: { lines: [3], count: 1 } }],
        ['a line with a bad expression drops its earlier uses', '{A} {B +}\n{A}', { A: { lines: [2], count: 1 } }],
        ['an #if with no expression drops only itself', '#if\n{A}\n#end', { A: { lines: [2], count: 1 } }],
    ])('%s', (_name, body, expected) => {
        expect(uses(body)).toEqual(expected)
    })

    it('lists lines in ascending order whatever the map insertion order', () => {
        expect(holeUses('{B}\n{A}\n{B}').get('B')?.lines).toEqual([1, 3])
    })

    it('counts every name the parser records, for a body that parses', () => {
        const holes = ['#search hole A 1..3', '#search hole B 0,1', '#search hole N 1..2']
        const body = ['start -> sheep', '#if A > 1 and B or N', '@{A + 0} build barracks from wood then wood', '#repeat N * N', '#if B', '#end', '#end', '#end'].join('\n')
        const template = templateOf([...holes, body].join('\n'))
        const parsed = new Map<string, number>()
        const walk = (nodes: SearchTemplate['lines']) => {
            for (const node of nodes) {
                const exprs = node.kind === 'text' ? node.parts.flatMap((part) => (typeof part === 'string' ? [] : [part.expr])) : [node.expr]
                for (const item of exprs.flat()) if ('name' in item) parsed.set(item.name, (parsed.get(item.name) ?? 0) + 1)
                if (node.kind !== 'text') walk(node.body)
            }
        }
        walk(template.lines)
        expect(parsed.size).toBe(3)
        expect(Object.fromEntries([...holeUses(body)].map(([name, { count }]) => [name, count]))).toEqual(Object.fromEntries(parsed))
    })
})

describe('holeValueCount', () => {
    it.each<[string, number]>([
        ['6..25', 20],
        ['0..300 step 60', 6],
        ['0,240,300', 3],
        ['0, 240, 300', 3],
        ['1..100', 100],
    ])('%j gives %i, the number of values the parser builds for the same text', (text, count) => {
        const parsed = templateOf(`#search hole F ${text}\nstart -> sheep\n#if F\n#end`).holes[0].values.length
        expect(parsed).toBe(count)
        expect(holeValueCount(text)).toBe(parsed)
    })

    it.each([['10..5'], ['5..5 step 0'], ['1,2,1'], ['1.5,2'], ['abc'], ['1..101'], [''], ['   ']])('%j gives null', (text) => {
        expect(holeValueCount(text)).toBeNull()
    })
})

describe('combinationCount', () => {
    it.each<[string, string[], number | null]>([
        ['no rows', [], 1],
        ['one row', ['6..25'], 20],
        ['several rows', ['6..25', '0,240,300', '1..2'], 120],
        ['a null row first', ['', '1..2'], null],
        ['a null row in the middle', ['1..2', '1..5 step 0', '1..2'], null],
        ['a null row last', ['1..2', '1..2', 'abc'], null],
        ['a product above 1e15', Array(8).fill('1..100'), 1e16],
    ])('%s gives %s', (_name, texts, expected) => {
        expect(combinationCount(texts)).toBe(expected)
    })
})
