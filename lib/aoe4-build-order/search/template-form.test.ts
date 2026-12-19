import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ENGLISH } from '../test-helpers'
import { expandSearchTemplate, parseSearchTemplate } from './template'
import type { SearchTemplate, TemplateIssue } from './template'
import { DEFAULT_SEARCH_FORM, bodyIssueMessage, composeSearchTemplate, importSearchDirectives, locateTemplateIssue, searchFormLines } from './template-form'
import type { SearchForm, SearchFormHole, TemplateIssueLocation } from './template-form'
import { templateOf } from './test-helpers'

const SEARCH_DIR = new URL('../../../data/aoe4-build-order/search/', import.meta.url)
const HOLE_F: SearchFormHole = { name: 'F', values: '6..10', start: '' }
const BLANK_HOLE: SearchFormHole = { name: '', values: '', start: '' }
// Uses F only in an #if condition, so the start-point paste check sees nothing but the start line.
const BODY = 'start -> sheep\n#if F\n#end'

const formWith = (patch: Partial<SearchForm>): SearchForm => ({ ...DEFAULT_SEARCH_FORM, holes: [HOLE_F], ...patch })

function parseComposed(form: SearchForm, body: string) {
    const { text, formLines } = composeSearchTemplate(form, body)
    const result = parseSearchTemplate(text, ENGLISH)
    return { formLines, text, result, issues: result.ok ? [] : result.issues }
}

// The first issue of a composed template, which must exist and carry `code`, so a row cannot pass on a template that parses.
function firstIssue(form: SearchForm, body: string, code: TemplateIssue['code']) {
    const { formLines, issues } = parseComposed(form, body)
    expect(issues[0]?.code).toBe(code)
    return { issue: issues[0], formLines }
}

function locate(form: SearchForm, body: string, code: TemplateIssue['code']): TemplateIssueLocation {
    const { issue, formLines } = firstIssue(form, body, code)
    return locateTemplateIssue(issue, formLines, form)
}

function fieldsOf(template: SearchTemplate) {
    const { name, holes, durationSeconds, score, constraints, budget, seed } = template
    return { name, holes, durationSeconds, score, constraints, budget, seed }
}

describe('DEFAULT_SEARCH_FORM', () => {
    it('writes the values the parser uses for a template that omits every such line', () => {
        const composed = templateOf(parseComposed(formWith({}), BODY).text)
        const omitted = templateOf(`#search hole F 6..10\n${BODY}`)
        expect(fieldsOf(composed)).toEqual(fieldsOf(omitted))
        expect(composed.durationSeconds).toBe(1200)
    })
})

describe('searchFormLines', () => {
    it('writes every set field in the fixed order', () => {
        const form = formWith({
            name: 'My search',
            holes: [{ name: 'F', values: '5..10', start: '7' }, { name: 'B', values: '0,240', start: '' }],
            ageBy: { 2: '4:40', 3: '8:00', 4: '12:00' },
        })
        expect(searchFormLines(form)).toEqual([
            '#search name My search',
            '#search hole F 5..10 = 7',
            '#search hole B 0,240',
            '#search duration 20:00',
            '#search score military at 15:00 20:00',
            '#search float weight 4 from 8:00 to 16:00',
            '#search age 2 by 4:40',
            '#search age 3 by 8:00',
            '#search age 4 by 12:00',
            '#search stall 120s',
            '#search budget 1500',
            '#search seed 1',
        ])
    })

    it.each<[string, Partial<SearchForm>, string[]]>([
        ['a hole row with an empty name and values', { holes: [BLANK_HOLE, HOLE_F] }, ['#search hole F 6..10']],
        ['a hole row with only a name', { holes: [{ name: 'F', values: '', start: '' }] }, ['#search hole F']],
        ['a hole row with only values', { holes: [{ name: '', values: '1..3', start: '' }] }, ['#search hole 1..3']],
        ['an age with a time', { ageBy: { 2: '4:00', 3: '', 4: '' } }, ['#search age 2 by 4:00']],
        ['a name', { holes: [], name: 'x' }, ['#search name x']],
    ])('writes the line for %s', (_label, patch, expected) => {
        const lines = searchFormLines(formWith({ holes: [], ...patch })).filter((line) => /#search (hole|age|name)/.test(line))
        expect(lines).toEqual(expected)
    })

    it('writes no age, name or blank-hole line when those fields are empty', () => {
        const lines = searchFormLines(formWith({ holes: [BLANK_HOLE] }))
        expect(lines.filter((line) => /#search (hole|age|name)/.test(line))).toEqual([])
    })

    it('writes the always-written fields even when they are empty', () => {
        const empty = formWith({ holes: [], durationText: '', scoreTimes: '', floatWeight: '', floatFrom: '', floatTo: '', stallSeconds: '', budget: '', seed: '' })
        expect(searchFormLines(empty)).toEqual([
            '#search duration',
            '#search score military at',
            '#search float weight from to',
            '#search stall s',
            '#search budget',
            '#search seed',
        ])
    })

    it('writes score times with single spaces whether the field used spaces or commas, and appends s to the stall', () => {
        const lines = searchFormLines(formWith({ scoreTimes: ' 10:00,15:00 ,  20:00 ', stallSeconds: '90' }))
        expect(lines).toContain('#search score military at 10:00 15:00 20:00')
        expect(lines).toContain('#search stall 90s')
    })

    it('writes a field holding a line break or runs of whitespace as one trimmed line', () => {
        const form = formWith({ name: ' two\nlines\r\n here ', holes: [{ name: 'F', values: '5..10\n step\t2', start: ' 7\n' }], durationText: '20:00\n' })
        const lines = searchFormLines(form)
        expect(lines.slice(0, 3)).toEqual(['#search name two lines here', '#search hole F 5..10 step 2 = 7', '#search duration 20:00'])
        expect(lines.some((line) => /[\r\n]/.test(line))).toBe(false)
    })
})

describe('composeSearchTemplate', () => {
    it('counts the lines it puts before the body, so body line n is template line formLines + n', () => {
        const form = formWith({ name: 'a\nb', ageBy: { 2: '5:00', 3: '', 4: '' } })
        const body = 'start -> sheep\nat 1:00 {F}\n#if F\n#end'
        const { formLines, text, issues } = parseComposed(form, body)
        expect(formLines).toBe(searchFormLines(form).length)
        expect(text.split('\n').slice(formLines)).toEqual(body.split('\n'))
        expect(issues.map(({ code, line }) => [code, line])).toEqual([['paste', formLines + 2]])
    })
})

describe('importSearchDirectives', () => {
    const imported = (body: string, form: SearchForm = DEFAULT_SEARCH_FORM) => importSearchDirectives(form, body)

    it.each<[string, string, Partial<SearchForm>]>([
        ['a hole', '#search hole F 4..24 step 2 = 8', { holes: [{ name: 'F', values: '4..24 step 2', start: '8' }] }],
        ['a comma-listed hole without a start', '#search hole B 0,240,  300', { holes: [{ name: 'B', values: '0,240, 300', start: '' }] }],
        ['a score', '#search score buildings at 5:00 10:00', { category: 'buildings', scoreTimes: '5:00 10:00' }],
        ['a float', '#search float weight 2.5 from 1:00 to 9:00', { floatWeight: '2.5', floatFrom: '1:00', floatTo: '9:00' }],
        ['an age', '#search age 3 by 9:00', { ageBy: { 2: '', 3: '9:00', 4: '' } }],
        ['a stall', '#search stall 90s', { stallSeconds: '90' }],
        ['a duration', '#search duration 15:00', { durationText: '15:00' }],
        ['a budget', '#search budget 20', { budget: '20' }],
        ['a seed', '#search seed 7', { seed: '7' }],
        ['a name with inner spacing', '#search name  My   build ', { name: 'My   build' }],
    ])('reads %s into its field and removes the line from the body', (_label, line, patch) => {
        const result = imported(`start -> sheep\n${line}\nat 1:00 x`)
        expect(result.issues).toEqual([])
        expect(result.body).toBe('start -> sheep\nat 1:00 x')
        expect(result.form).toEqual({ ...DEFAULT_SEARCH_FORM, ...patch })
    })

    it.each([
        ['an unknown category', '#search score gold at 5:00'],
        ['an unknown word', '#search colour red'],
        ['no word', '#search'],
        ['a hole with no values', '#search hole F'],
        ['a hole with no name', '#search hole'],
        ['a start with no token', '#search hole F 1..3 ='],
        ['a start with two tokens', '#search hole F 1..3 = 1 2'],
        ['a stall without the s suffix', '#search stall 120'],
        ['age 5', '#search age 5 by 4:00'],
        ['an age without by', '#search age 2 4:00'],
        ['a score without times', '#search score military at'],
        ['a score without at', '#search score military 5:00'],
        ['a float with a missing token', '#search float weight 4 from 8:00 to'],
        ['a float with an extra token', '#search float weight 4 from 8:00 to 16:00 x'],
        ['a duration with an extra token', '#search duration 20:00 21:00'],
        ['a budget with no token', '#search budget'],
        ['a seed with two tokens', '#search seed 1 2'],
        ['a name with no text', '#search name'],
    ])('leaves %s in the body and reports it at its body line', (_label, line) => {
        const body = `start -> sheep\n\n${line}\nat 1:00 x`
        const result = imported(body)
        expect(result.body).toBe(body)
        expect(result.form).toEqual(DEFAULT_SEARCH_FORM)
        expect(result.issues).toEqual([{ code: 'directive', message: expect.any(String), line: 3 }])
    })

    it.each([
        ['duration', '#search duration 10:00\n#search duration 12:00', { durationText: '12:00' }],
        ['budget', '#search budget 10\n#search budget 12', { budget: '12' }],
        ['seed', '#search seed 10\n#search seed 12', { seed: '12' }],
        ['name', '#search name first\n#search name second', { name: 'second' }],
        ['stall', '#search stall 10s\n#search stall 12s', { stallSeconds: '12' }],
    ])('keeps the later of two %s lines', (_field, lines, patch) => {
        const result = imported(`${lines}\nstart -> sheep`)
        expect(result.body).toBe('start -> sheep')
        expect(result.form).toEqual({ ...DEFAULT_SEARCH_FORM, ...patch })
    })

    it('reports an unreadable line while still moving the readable lines around it', () => {
        const result = imported('#search seed 4\nstart -> sheep\n#search age 5 by 1:00\n#search budget 9')
        expect(result.body).toBe('start -> sheep\n#search age 5 by 1:00')
        expect(result.issues.map((issue) => issue.line)).toEqual([3])
        expect([result.form.seed, result.form.budget]).toEqual(['4', '9'])
    })

    it('replaces a hole whose name is already in the form in place and appends a new name', () => {
        const form = formWith({ holes: [{ name: 'A', values: '1..2', start: '' }, { name: 'B', values: '1..2', start: '' }, { name: 'C', values: '1..2', start: '' }] })
        const result = imported('#search hole B 5..6 = 6\n#search hole D 7..8\n#search hole D 7..9\n#search hole A 3..4', form)
        expect(result.form.holes).toEqual([
            { name: 'A', values: '3..4', start: '' },
            { name: 'B', values: '5..6', start: '6' },
            { name: 'C', values: '1..2', start: '' },
            { name: 'D', values: '7..9', start: '' },
        ])
        expect(form.holes).toHaveLength(3)
    })

    it('leaves a field no body line mentions unchanged and does not change the form passed in', () => {
        const form = formWith({ name: 'keep', ageBy: { 2: '4:00', 3: '', 4: '' } })
        const before = structuredClone(form)
        const result = imported('#search age 3 by 9:00\nstart -> sheep', form)
        expect(result.form).toEqual({ ...form, ageBy: { 2: '4:00', 3: '9:00', 4: '' } })
        expect(form).toEqual(before)
    })

    describe('the shipped example templates', () => {
        const files = readdirSync(SEARCH_DIR).filter((file) => file.endsWith('.search.txt'))

        it('lists at least one example file', () => {
            expect(files.length).toBeGreaterThan(0)
        })

        it.each(files)('round-trips %s through the form and body', (file) => {
            const text = readFileSync(new URL(file, SEARCH_DIR), 'utf8')
            const result = imported(text)
            expect(result.issues).toEqual([])
            expect(result.body.split('\n').some((line) => line.trim().startsWith('#search'))).toBe(false)
            const direct = templateOf(text)
            const rebuilt = templateOf(composeSearchTemplate(result.form, result.body).text)
            expect(direct.holes.length).toBeGreaterThan(1)
            expect(fieldsOf(rebuilt)).toEqual(fieldsOf(direct))
            const start = Object.fromEntries(direct.holes.map((hole) => [hole.name, hole.start]))
            const expandedText = (source: SearchTemplate) => {
                const expanded = expandSearchTemplate(source, start)
                return expanded.ok ? expanded.text : expanded.reason
            }
            expect(expandedText(direct)).toContain('start')
            expect(expandedText(rebuilt)).toBe(expandedText(direct))
        })
    })
})

describe('locateTemplateIssue', () => {
    const fieldAt = (field: keyof SearchForm | 'hole', hole?: number): TemplateIssueLocation =>
        hole === undefined ? { where: 'form', field } : { where: 'form', field, hole }

    it.each<[string, Partial<SearchForm>, TemplateIssue['code'], TemplateIssueLocation]>([
        ['a bad duration', { durationText: 'x' }, 'directive', fieldAt('durationText')],
        ['a bad stall', { stallSeconds: 'x' }, 'directive', fieldAt('stallSeconds')],
        ['a bad budget', { budget: '0' }, 'directive', fieldAt('budget')],
        ['a bad seed', { seed: 'x' }, 'directive', fieldAt('seed')],
        ['a bad hole start', { holes: [{ name: 'F', values: '1..2', start: 'x' }] }, 'directive', fieldAt('hole', 0)],
        ['a score time', { scoreTimes: '' }, 'directive', fieldAt('scoreTimes')],
        ['a score time past the duration', { durationText: '10:00', scoreTimes: '12:00' }, 'directive', fieldAt('scoreTimes')],
        ['an age time', { ageBy: { 2: 'zz', 3: '', 4: '' } }, 'directive', fieldAt('ageBy')],
        ['a bad hole', { holes: [{ name: 'F', values: 'x', start: '' }] }, 'directive', fieldAt('hole', 0)],
        ['a bad second hole after a blank row', { holes: [BLANK_HOLE, HOLE_F, { name: 'G', values: 'x', start: '' }] }, 'directive', fieldAt('hole', 2)],
    ])('locates %s at its form field', (_label, patch, code, expected) => {
        expect(locate(formWith(patch), BODY, code)).toEqual(expected)
    })

    it('locates the name line at name', () => {
        const form = formWith({ name: 'ok', seed: 'x' })
        const { issue, formLines } = firstIssue(form, BODY, 'directive')
        expect(searchFormLines(form)[issue.line - 1]).toBe('#search seed x')
        expect(locateTemplateIssue({ ...issue, line: 1 }, formLines, form)).toEqual(fieldAt('name'))
    })

    it('locates an unused hole at its row index in form.holes even when an earlier blank row was skipped', () => {
        const form = formWith({ holes: [BLANK_HOLE, HOLE_F] })
        const { issue } = firstIssue(form, 'start -> sheep', 'hole')
        expect(issue.line).toBe(1)
        expect(locate(form, 'start -> sheep', 'hole')).toEqual(fieldAt('hole', 1))
    })

    it('locates a duplicate hole at the later row', () => {
        const form = formWith({ holes: [HOLE_F, { ...HOLE_F }] })
        expect(locate(form, BODY, 'directive')).toEqual(fieldAt('hole', 1))
    })

    it.each<[string, string, TemplateIssue['code']]>([
        ['an undeclared hole name', 'start -> sheep\nat 1:00 {G}\n#if F\n#end', 'hole'],
        ['a bad expression', 'start -> sheep\nat 1:00 {F +}\n#if F\n#end', 'expr'],
        ['a stray block end', 'start -> sheep\n#end\n#if F\n#end', 'block'],
        ['a bad build line', 'start -> sheep\nat 1:00 nonsense stuff\n#if F\n#end', 'paste'],
    ])('locates %s at its body line', (_label, body, code) => {
        const line = body.split('\n').findIndex((text) => /\{G\}|\{F \+\}|^#end|nonsense/.test(text)) + 1
        expect(locate(formWith({ ageBy: { 2: '', 3: '', 4: '9:00' } }), body, code)).toEqual({ where: 'body', line })
    })

    it('locates an issue with no holes at holes', () => {
        const form = formWith({ name: 'a', holes: [] })
        expect(firstIssue(form, 'start -> sheep', 'empty').issue.line).toBe(1)
        expect(locate(form, 'start -> sheep', 'empty')).toEqual(fieldAt('holes'))
    })

    it('locates a start-point paste issue with no build line at holes, even when line 1 is a written name line', () => {
        const form = formWith({ name: 'a' })
        expect(searchFormLines(form)[0]).toBe('#search name a')
        expect(locate(form, '#if F\n#end', 'paste')).toEqual(fieldAt('holes'))
    })

    describe('on the float line', () => {
        it.each<[string, Partial<SearchForm>, keyof SearchForm]>([
            ['an empty floatFrom', { floatFrom: '' }, 'floatFrom'],
            ['an empty floatWeight', { floatWeight: '' }, 'floatWeight'],
            ['an empty floatTo', { floatTo: '' }, 'floatTo'],
            ['a window that does not end after it starts', { floatFrom: '16:00', floatTo: '8:00' }, 'floatTo'],
            ['a window end past the duration', { durationText: '10:00', scoreTimes: '5:00', floatTo: '12:00' }, 'floatTo'],
            ['a weight that is not a number', { floatWeight: 'abc' }, 'floatWeight'],
            ['a malformed floatFrom time', { floatFrom: '8-00' }, 'floatFrom'],
            ['a malformed floatTo time', { floatTo: '16' }, 'floatTo'],
            ['the same malformed token in both', { floatFrom: 'zz', floatTo: 'zz' }, 'floatFrom'],
            ['a second token in floatFrom', { floatFrom: '8:00 9:00' }, 'floatFrom'],
            ['a safe-integer overflow in floatTo', { floatTo: '99999999999999999999:00' }, 'floatTo'],
            ['an extra token in floatWeight', { floatWeight: '4 5' }, 'floatWeight'],
            ['an extra token in floatTo', { floatTo: '16:00 17:00' }, 'floatTo'],
        ])('locates %s at %s', (_label, patch, field) => {
            expect(locate(formWith(patch), BODY, 'directive')).toEqual(fieldAt(field))
        })

        it('reads the float line, not another line, when the form has name and age lines before and after it', () => {
            const form = formWith({ name: 'n', ageBy: { 2: '4:00', 3: '', 4: '' }, floatFrom: '8-00' })
            const { issue } = firstIssue(form, BODY, 'directive')
            expect(searchFormLines(form)[issue.line - 1]).toMatch(/^#search float/)
            expect(locateTemplateIssue(issue, searchFormLines(form).length, form)).toEqual(fieldAt('floatFrom'))
        })
    })
})

describe('bodyIssueMessage', () => {
    const repeatHole: SearchFormHole = { name: 'N', values: '-1,5', start: '-1' }

    it('shows the body line of a paste issue on a body line', () => {
        const form = formWith({ name: 'a', ageBy: { 2: '', 3: '', 4: '9:00' } })
        const { issue, formLines } = firstIssue(form, 'start -> sheep\nat 1:00 nonsense stuff\n#if F\n#end', 'paste')
        expect(issue.message).toContain(`line ${formLines + 2}:`)
        expect(bodyIssueMessage(issue, formLines)).toBe(issue.message.replace(`line ${formLines + 2}`, 'line 2'))
        expect(bodyIssueMessage(issue, formLines)).toContain('line 2:')
    })

    it.each([
        ['a #repeat count outside its range', '#repeat N\nstart -> sheep\n#end', 1, '#repeat count -1 on line'],
        ['a negative time', 'start -> sheep\nat @{N} vils', 2, 'time -1 on line'],
    ])('rewrites the body line in a start-point failure located at holes: %s', (_label, body, bodyLine, prefix) => {
        const form = formWith({ holes: [repeatHole], name: 'a' })
        const { issue, formLines } = firstIssue(form, body, 'paste')
        expect(issue.line).toBe(1)
        expect(locateTemplateIssue(issue, formLines, form)).toEqual({ where: 'form', field: 'holes' })
        expect(issue.message).toContain(`${prefix} ${formLines + bodyLine}`)
        expect(bodyIssueMessage(issue, formLines)).toContain(`${prefix} ${bodyLine}`)
    })

    it('keeps a form line number, such as the earlier hole of a duplicate name', () => {
        const form = formWith({ holes: [HOLE_F, { ...HOLE_F }] })
        const { issue, formLines } = firstIssue(form, BODY, 'directive')
        expect(issue.message).toContain('line 1')
        expect(bodyIssueMessage(issue, formLines)).toBe(issue.message)
    })

    it('leaves a message with no line number as written', () => {
        const issue: TemplateIssue = { code: 'hole', message: "hole 'F' is used nowhere", line: 1 }
        expect(bodyIssueMessage(issue, 3)).toBe(issue.message)
    })
})
