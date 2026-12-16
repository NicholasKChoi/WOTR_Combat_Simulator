import { describe, expect, it } from 'vitest'
import { DEFAULT_SITE, candidateLine, noBestLines, parseCliArguments, rejectionTally, saveName, saveNamedBuild, summaryLines } from './cli-format'
import type { CliOptions, FetchLike } from './cli-format'
import type { SearchCandidate, SearchOutcome } from './optimize'
import type { ScoreBreakdown } from './score'
import { parseSearchTemplate } from './template'
import type { SearchTemplate } from './template'
import { ENGLISH } from '../test-helpers'

const defaults: CliOptions = { templatePath: 't.txt', seed: undefined, budget: undefined, save: null, site: DEFAULT_SITE, quiet: false }

const NAMED = ['#search name Fast boom', '#search hole F 1..3', '#search duration 3:00', '#search score buildings at 3:00', '#search float weight 1 from 1:00 to 2:00', '#search age 2 by 3:00', 'start -> wood', 'build house from wood then wood x{F}']
const UNNAMED = NAMED.filter((line) => !line.startsWith('#search name'))

function template(lines: string[]): SearchTemplate {
    const result = parseSearchTemplate(lines.join('\n'), ENGLISH)
    if (!result.ok) throw new Error(JSON.stringify(result.issues))
    return result.template
}

const breakdown = (over: Partial<ScoreBreakdown> = {}): ScoreBreakdown => ({
    score: 137.66,
    rejection: null,
    spendTerms: [{ at: 180, spent: 150 }],
    floatAverages: { food: 0, wood: 0, gold: 0, stone: 0 },
    floatPenalty: 12.34,
    endFloat: { food: 0, wood: 0, gold: 0, stone: 0 },
    ages: [{ age: 2, reachedAt: 272 }],
    ...over,
})

const candidate = (index: number, over: Partial<ScoreBreakdown> = {}): SearchCandidate => ({ index, point: { F: 3 }, phase: 'sweep', breakdown: breakdown(over), improved: false })

describe('parseCliArguments', () => {
    it.each<[string, string[], Partial<CliOptions>]>([
        ['the template path alone', ['t.txt'], {}],
        ['--seed', ['t.txt', '--seed', '7'], { seed: 7 }],
        ['a negative --seed', ['t.txt', '--seed', '-3'], { seed: -3 }],
        ['--budget at the lower bound', ['t.txt', '--budget', '1'], { budget: 1 }],
        ['--budget at the upper bound', ['--budget', '20000', 't.txt'], { budget: 20000 }],
        ['--quiet', ['t.txt', '--quiet'], { quiet: true }],
        ['--save with no name at the end', ['t.txt', '--save'], { save: { name: null } }],
        ['--save followed by a flag', ['t.txt', '--save', '--quiet'], { save: { name: null }, quiet: true }],
        ['--save followed by a plain token', ['t.txt', '--save', 'My build'], { save: { name: 'My build' } }],
        ['a --save name with surrounding spaces', ['t.txt', '--save', '  My build '], { save: { name: 'My build' } }],
        ['a --save name of 100 characters', ['t.txt', '--save', 'n'.repeat(100)], { save: { name: 'n'.repeat(100) } }],
        ['--site', ['t.txt', '--site', 'http://localhost:3000'], { site: 'http://localhost:3000' }],
        ['--site with a trailing slash', ['t.txt', '--site', 'http://localhost:3000//'], { site: 'http://localhost:3000' }],
    ])('reads %s', (_label, argv, expected) => {
        expect(parseCliArguments(argv)).toEqual({ ok: true, options: { ...defaults, ...expected } })
    })

    it.each<[string, string[], string]>([
        ['no positional', [], 'missing template file'],
        ['only flags', ['--quiet'], 'missing template file'],
        ['two positionals', ['a.txt', 'b.txt'], 'expected one template file, got 2'],
        ['an unknown flag', ['t.txt', '--nope'], 'unknown flag --nope'],
        ['--seed with no value', ['t.txt', '--seed'], '--seed needs a value'],
        ['--seed followed by a flag', ['t.txt', '--seed', '--quiet'], '--seed needs a value'],
        ['--budget with no value', ['t.txt', '--budget'], '--budget needs a value'],
        ['--site with no value', ['t.txt', '--site'], '--site needs a value'],
        ['a fractional --seed', ['t.txt', '--seed', '1.5'], '--seed must be an integer'],
        ['a --seed with trailing letters', ['t.txt', '--seed', '12abc'], '--seed must be an integer'],
        ['a non-numeric --budget', ['t.txt', '--budget', '1e3'], '--budget must be an integer'],
        ['--budget 0', ['t.txt', '--budget', '0'], '--budget must be 1..20000'],
        ['--budget 20001', ['t.txt', '--budget', '20001'], '--budget must be 1..20000'],
        ['a blank --save name', ['t.txt', '--save', '   '], '--save name must not be blank'],
        ['a --save name of 101 characters', ['t.txt', '--save', 'n'.repeat(101)], '--save name is 101 characters, more than 100'],
    ])('rejects %s', (_label, argv, message) => {
        expect(parseCliArguments(argv)).toEqual({ ok: false, message: expect.stringContaining(message) })
    })
})

describe('candidateLine', () => {
    const t = template(NAMED)

    it('writes the index, phase, every hole in declaration order and the score terms', () => {
        const two = template(['#search hole B 0..1', '#search hole A 0..1', '#search duration 3:00', '#search score buildings at 3:00', '#search float weight 1 from 1:00 to 2:00', 'start -> wood', '#repeat A + B', 'build house from wood then wood', '#end'])
        const line = candidateLine({ ...candidate(4, { spendTerms: [{ at: 900, spent: 100 }, { at: 1200, spent: 50.25 }] }), point: { A: 1, B: 0 }, phase: 'pair' }, two)
        expect(line).toBe('#4 pair B=0 A=1 | score 137.7 (buildings 100+50.3, float -12.3)')
    })

    it.each<[string, Partial<ScoreBreakdown>, string]>([
        ['invalid', { score: null, rejection: { kind: 'invalid', reason: 'bad repeat' } }, 'rejected invalid: bad repeat'],
        ['age reached late', { score: null, rejection: { kind: 'age', age: 2, reachedAt: 300, deadline: 280 } }, 'rejected age 2: reached 5:00, deadline 4:40'],
        ['age never reached', { score: null, rejection: { kind: 'age', age: 3, reachedAt: null, deadline: 600 } }, 'rejected age 3: not reached, deadline 10:00'],
        ['stall', { score: null, rejection: { kind: 'stall', step: 41, waitingOn: 'villagers', armedAt: 700 } }, 'rejected stall step 41 armed 11:40 waiting on villagers'],
        ['stall with no wait reason', { score: null, rejection: { kind: 'stall', step: 2, waitingOn: null, armedAt: 5 } }, 'rejected stall step 2 armed 0:05 waiting on unknown'],
    ])('names the rejection of a %s candidate', (_label, over, text) => {
        expect(candidateLine(candidate(0, over), t)).toBe(`#0 sweep F=3 | ${text}`)
    })
})

describe('rejectionTally', () => {
    it('counts each kind, most common first', () => {
        const reject = (kind: 'invalid' | 'age' | 'stall') =>
            candidate(0, { score: null, rejection: kind === 'invalid' ? { kind, reason: 'r' } : kind === 'age' ? { kind, age: 2, reachedAt: null, deadline: 1 } : { kind, step: 0, waitingOn: null, armedAt: 0 } })
        const candidates = [reject('invalid'), reject('stall'), reject('age'), reject('stall'), candidate(1), reject('age'), reject('stall')]
        expect(rejectionTally(candidates)).toEqual([
            { kind: 'stall', count: 3 },
            { kind: 'age', count: 2 },
            { kind: 'invalid', count: 1 },
        ])
    })
})

describe('summaryLines', () => {
    const named = template(NAMED)
    const outcome = (best: SearchCandidate): SearchOutcome & { best: SearchCandidate; bestText: string } => ({ best, bestText: 'start -> wood', evaluated: 9, stoppedBy: 'budget', candidates: [best] })

    it('lists the best point, spend terms, float penalty, each age, the evaluated count, the stop reason and the best text', () => {
        const best = candidate(2, { ages: [{ age: 2, reachedAt: 272 }, { age: 3, reachedAt: null }] })
        expect(summaryLines(outcome(best), named)).toEqual([
            'template: Fast boom',
            'best point (#2): F=3',
            'score: 137.7',
            '  buildings at 3:00: 150',
            '  float penalty: 12.3',
            'age 2: 4:32',
            'age 3: not reached',
            'evaluated: 9',
            'stopped by: budget',
            'best build:',
            'start -> wood',
        ])
    })

    it('leaves out the template line when the template has no name', () => {
        expect(summaryLines(outcome(candidate(0)), template(UNNAMED))[0]).toBe('best point (#0): F=3')
    })

    it('lists the rejection kinds of a search with no best', () => {
        const rejected = candidate(0, { score: null, rejection: { kind: 'invalid', reason: 'r' } })
        expect(noBestLines({ best: null, bestText: null, evaluated: 1, stoppedBy: 'exhausted', candidates: [rejected] })).toEqual([
            'no candidate passed the constraints',
            'evaluated: 1',
            'stopped by: exhausted',
            '  invalid: 1',
        ])
    })
})

describe('saveName', () => {
    const named = template(NAMED)
    const unnamed = template(UNNAMED)

    it.each<[string, string | null, SearchTemplate, string, string]>([
        ['the explicit name over the template name', 'Mine', named, 'dir/t.txt', 'Mine'],
        ['the template name with no explicit name', null, named, 'dir/t.txt', 'Fast boom'],
        ['the last segment of the path with no template name', null, unnamed, 'a/b/boom.search.txt', 'boom.search.txt'],
        ['the whole path with no directory', null, unnamed, 'boom.search.txt', 'boom.search.txt'],
        ['a default name cut to 100 characters', null, unnamed, `dir/${'n'.repeat(120)}`, 'n'.repeat(100)],
    ])('uses %s', (_label, explicit, from, path, expected) => {
        expect(saveName(explicit, from, path)).toBe(expected)
    })
})

describe('saveNamedBuild', () => {
    const created = { id: 'abcdefghijk', path: '/apps/aoe4-build-order?n=abcdefghijk', editSecret: 'secret', revision: 1, updatedAt: '2026-12-15T00:00:00.000Z' }
    const reply = (status: number, body: string, headers: Record<string, string> = {}): ReturnType<FetchLike> =>
        Promise.resolve({ status, text: () => Promise.resolve(body), headers: { get: (name: string) => headers[name] ?? null } })

    it('posts the body as JSON once to the named-builds route and reports the link and the edit secret', async () => {
        const calls: Parameters<FetchLike>[] = []
        const result = await saveNamedBuild((url, init) => (calls.push([url, init]), reply(201, JSON.stringify(created))), 'http://site', { a: 1 })
        expect(calls).toEqual([['http://site/api/aoe4-build-order/named-builds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"a":1}' }]])
        expect(result).toEqual({ ok: true, lines: ['saved: http://site/apps/aoe4-build-order?n=abcdefghijk', 'edit secret: secret'] })
    })

    it.each<[string, () => ReturnType<FetchLike>, string[]]>([
        ['a 200', () => reply(200, JSON.stringify(created)), ['save failed: HTTP 200', JSON.stringify(created)]],
        ['a 400', () => reply(400, '{"issues":[]}'), ['save failed: HTTP 400', '{"issues":[]}']],
        ['a 429 with Retry-After', () => reply(429, 'slow down', { 'Retry-After': '30' }), ['save failed: HTTP 429', 'Retry-After: 30', 'slow down']],
        ['a 201 without editSecret', () => reply(201, JSON.stringify({ ...created, editSecret: undefined })), ['save failed: HTTP 201']],
        ['a 201 without id', () => reply(201, JSON.stringify({ ...created, id: undefined })), ['save failed: HTTP 201']],
        ['a 201 without path', () => reply(201, JSON.stringify({ ...created, path: undefined })), ['save failed: HTTP 201']],
        ['a 201 without updatedAt', () => reply(201, JSON.stringify({ ...created, updatedAt: undefined })), ['save failed: HTTP 201']],
        ['a 201 whose revision is not a number', () => reply(201, JSON.stringify({ ...created, revision: '1' })), ['save failed: HTTP 201']],
        ['a 201 that is not JSON', () => reply(201, 'not json'), ['save failed: HTTP 201', 'not json']],
        ['a 201 whose body is null', () => reply(201, 'null'), ['save failed: HTTP 201', 'null']],
        ['a rejected fetch', () => Promise.reject(new Error('connect ECONNREFUSED')), ['save failed: connect ECONNREFUSED']],
        ['a rejection that is not an Error', () => Promise.reject('offline'), ['save failed: offline']],
    ])('fails on %s', async (_label, response, lines) => {
        const result = await saveNamedBuild(response, 'http://site', {})
        expect(result.ok).toBe(false)
        expect(result.lines).toEqual(expect.arrayContaining(lines))
    })
})
