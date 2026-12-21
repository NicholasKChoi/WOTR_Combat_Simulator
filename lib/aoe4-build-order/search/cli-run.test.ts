import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { GameData } from '../data'
import type { CivId } from '../model'
import { buildOrderCatalog } from '../schema'
import { ABBASID, editGameData, ENGLISH } from '../test-helpers'
import { textToBuildOrder } from '../text-to-build'
import { DEFAULT_SITE, USAGE } from './cli-format'
import type { FetchLike } from './cli-format'
import { runBuildSearch } from './cli-run'
import { searchBuilds } from './optimize'
import type { SearchOutcome } from './optimize'
import { templateOf } from './test-helpers'

const searchState = vi.hoisted(() => ({ returned: false, calls: 0 }))

vi.mock('./optimize', async (importOriginal) => {
    const actual = await importOriginal<typeof import('./optimize')>()
    return {
        ...actual,
        searchBuilds: (...args: Parameters<typeof actual.searchBuilds>) => {
            searchState.calls += 1
            searchState.returned = false
            const outcome = actual.searchBuilds(...args)
            searchState.returned = true
            return outcome
        },
    }
})

// Two holes: B = 1 stalls on a step that never starts, so the grid has rejected points beside scored ones.
const SMALL = [
    '#search name small',
    '#search hole F 1..3',
    '#search hole B 0..1',
    '#search duration 3:00',
    '#search score buildings at 3:00',
    '#search float weight 1 from 1:00 to 2:00',
    'start -> wood',
    '#repeat F',
    'build house from wood then wood',
    '#end',
    '#if B',
    'produce spearman from barracks',
    '#end',
].join('\n')

// 36 points, so a budget of 20 ends the search on random restarts.
const GRID = ['#search hole A 0..5', '#search hole B 0..5', '#search duration 3:00', '#search score buildings at 3:00', '#search float weight 1 from 1:00 to 2:00', 'start -> wood', '#repeat A + B', 'build house from wood then wood', '#end']

// F = 1 expands past the 200 repeat limit (invalid), every other point stalls; invalid is first evaluated, stall is more common.
const NO_BEST = [
    '#search hole F 1..4 = 2',
    '#search duration 3:00',
    '#search score buildings at 3:00',
    '#search float weight 1 from 1:00 to 2:00',
    'start -> wood',
    '#if F == 1',
    '#repeat 201',
    'build house from wood then wood',
    '#end',
    '#end',
    '#if F > 1',
    'produce spearman from barracks',
    '#end',
]

interface Reply {
    status: number
    body: string
    headers?: Record<string, string>
}

interface Run {
    code: number
    lines: string[]
    fetchCalls: Parameters<FetchLike>[]
    reads: string[]
    returnedAtWrite: boolean[]
    searches: number
    // The civ of each data load.
    loads: CivId[]
}

interface RunOptions {
    files?: Record<string, string | Error>
    data?: GameData
    reply?: Reply | Error
}

const CREATED = { id: 'abcdefghijk', path: '/apps/aoe4-build-order?n=abcdefghijk', editSecret: 'the-secret', revision: 1, updatedAt: '2026-12-15T00:00:00.000Z' }

async function run(argv: string[], options: RunOptions = {}): Promise<Run> {
    const files = options.files ?? { 'small.search.txt': SMALL }
    const result: Run = { code: -1, lines: [], fetchCalls: [], reads: [], returnedAtWrite: [], searches: 0, loads: [] }
    searchState.calls = 0
    const reply = options.reply ?? { status: 201, body: JSON.stringify(CREATED) }
    result.code = await runBuildSearch(
        argv,
        {
            readFile: (file) => {
                result.reads.push(file)
                const found = files[file]
                if (found === undefined) throw new Error(`ENOENT: no such file or directory, open '${file}'`)
                if (found instanceof Error) throw found
                return found
            },
            write: (line) => {
                result.lines.push(line)
                result.returnedAtWrite.push(searchState.returned)
            },
            fetch: (url, init) => {
                result.fetchCalls.push([url, init])
                if (reply instanceof Error) return Promise.reject(reply)
                return Promise.resolve({ status: reply.status, text: () => Promise.resolve(reply.body), headers: { get: (name: string) => reply.headers?.[name] ?? null } })
            },
        },
        (civ) => {
            result.loads.push(civ)
            return options.data ?? (civ === 'abbasid' ? ABBASID : ENGLISH)
        },
    )
    result.searches = searchState.calls
    return result
}

function outcomeOf(text: string, options: { seed?: number; budget?: number } = {}): SearchOutcome {
    return searchBuilds(templateOf(text), ENGLISH, options)
}

describe('usage errors', () => {
    it.each<[string, string[]]>([
        ['no positional', []],
        ['two positionals', ['small.search.txt', 'other.txt']],
        ['an unknown flag', ['small.search.txt', '--verbose']],
        ['--seed with no value', ['small.search.txt', '--seed']],
        ['a non-integer --seed', ['small.search.txt', '--seed', '1.5']],
        ['--budget with no value', ['small.search.txt', '--budget']],
        ['a non-integer --budget', ['small.search.txt', '--budget', 'many']],
        ['--budget 0', ['small.search.txt', '--budget', '0']],
        ['--budget 20001', ['small.search.txt', '--budget', '20001']],
        ['a blank --save name', ['small.search.txt', '--save', ' ']],
        ['a --save name over 100 characters', ['small.search.txt', '--save', 'n'.repeat(101)]],
    ])('exits 2 with the usage for %s and reads no file', async (_label, argv) => {
        const result = await run(argv)
        expect(result.code).toBe(2)
        expect(result.lines.at(-1)).toBe(USAGE)
        expect(result.lines.length).toBe(2)
        expect(result.reads).toEqual([])
        expect(result.searches).toBe(0)
    })

    it.each<[string, string[]]>([
        ['--budget 1', ['small.search.txt', '--budget', '1']],
        ['--budget 20000', ['small.search.txt', '--budget', '20000']],
    ])('accepts %s', async (_label, argv) => {
        expect((await run(argv)).code).toBe(0)
    })

    it('accepts --site without --save and uses it for nothing', async () => {
        const result = await run(['small.search.txt', '--site', 'http://elsewhere'])
        expect(result.code).toBe(0)
        expect(result.fetchCalls).toEqual([])
    })
})

describe('template file', () => {
    it.each<[string, string, string | Error]>([
        ['a missing path', 'gone.search.txt', new Error("ENOENT: no such file or directory, open 'gone.search.txt'")],
        ['a directory', 'some/dir', new Error("EISDIR: illegal operation on a directory, read 'some/dir'")],
        ['an unreadable file', 'secret.search.txt', new Error("EACCES: permission denied, open 'secret.search.txt'")],
    ])('exits 2 naming the path for %s and runs no search', async (_label, file, error) => {
        const result = await run([file], { files: { [file]: error } })
        expect(result.code).toBe(2)
        expect(result.lines).toEqual([`cannot read ${file}: ${(error as Error).message}`])
        expect(result.searches).toBe(0)
        expect(result.fetchCalls).toEqual([])
    })

    it('exits 1 with one `line N: message` per issue and runs no search', async () => {
        const text = ['#search hole F 1..3', '#search budget 0', 'start -> wood', 'build house from wood then wood x{G}', '#repeat F', 'build house from wood then wood', '#end'].join('\n')
        const result = await run(['bad.search.txt'], { files: { 'bad.search.txt': text } })
        const issues = result.lines.map((line) => /^line (\d+): .+/.exec(line)?.[1])
        expect(result.code).toBe(1)
        expect(issues).toEqual(['2', '4'])
        expect(result.searches).toBe(0)
    })
})

describe('game data', () => {
    // A building that exists only in the injected data: the parse, the search and the save catalog must all use it.
    const custom = editGameData((parts) => {
        const house = parts.snapshot.buildings.find((entry) => entry.baseId === 'house')!
        parts.snapshot.buildings.push({ ...structuredClone(house), id: 'zzhut-1', baseId: 'zzhut' })
    })
    const text = ['#search hole N 1..2', '#search duration 4:00', '#search score buildings at 4:00', '#search float weight 0 from 0:00 to 4:00', 'start -> wood', '#repeat N', 'build zzhut from wood then wood', '#end'].join('\n')

    it('searches and saves with the injected data, which the unmodified data cannot parse', async () => {
        const injected = await run(['t.txt', '--save', 'hut'], { files: { 't.txt': text }, data: custom })
        const unmodified = await run(['t.txt'], { files: { 't.txt': text } })
        expect(unmodified.code).toBe(1)
        expect(unmodified.lines.join('\n')).toContain('zzhut')
        expect(injected.code).toBe(0)
        expect(injected.lines.join('\n')).toContain('build zzhut from wood then wood')
        const sent = JSON.parse(injected.fetchCalls[0][1].body) as { buildOrder: { steps: { building: string }[] } }
        expect(sent.buildOrder.steps.map((step) => step.building)).toEqual(['zzhut', 'zzhut'])
    })

    it.each<[string, string, CivId]>([
        ['civ: abbasid', `civ: abbasid\n${SMALL}`, 'abbasid'],
        ['no civ line', SMALL, 'english'],
        ['an unknown civ id', `civ: french\n${SMALL}`, 'english'],
    ])('loads the data of the template civ for a template with %s', async (_label, text, civ) => {
        const result = await run(['t.txt'], { files: { 't.txt': text } })
        expect(result.loads).toEqual([civ])
    })

    it('searches an Abbasid template on the Abbasid data and prints a best build that starts with the civ line', async () => {
        const result = await run(['t.txt'], { files: { 't.txt': `civ: abbasid\n${SMALL}` } })
        expect(result.code).toBe(0)
        expect(result.lines[result.lines.indexOf('best build:') + 1]).toMatch(/^civ: abbasid\nstart /)
    })
})

describe('output', () => {
    it('writes one log line per candidate in order, each with its index, phase, holes and rejection kind', async () => {
        const outcome = outcomeOf(SMALL)
        const result = await run(['small.search.txt'])
        const logged = result.lines.slice(0, outcome.candidates.length)
        expect(outcome.candidates.length).toBe(6)
        expect(outcome.candidates.some((candidate) => candidate.breakdown.rejection?.kind === 'stall')).toBe(true)
        outcome.candidates.forEach((candidate, index) => {
            const { rejection } = candidate.breakdown
            expect(logged[index].startsWith(`#${index} ${candidate.phase} F=${candidate.point.F} B=${candidate.point.B} | `)).toBe(true)
            expect(logged[index]).toContain(rejection === null ? 'score ' : `rejected ${rejection.kind}`)
        })
        expect(result.lines.slice(outcome.candidates.length).some((line) => line.startsWith('#'))).toBe(false)
    })

    it('writes each log line while the search runs, before it returns', async () => {
        const result = await run(['small.search.txt'])
        const logCount = result.lines.filter((line) => line.startsWith('#')).length
        expect(logCount).toBeGreaterThan(1)
        expect(result.returnedAtWrite.slice(0, logCount)).toEqual(Array<boolean>(logCount).fill(false))
    })

    it('prints the best point, spend terms, float penalty, evaluated count, stop reason and best text in the summary', async () => {
        const outcome = outcomeOf(SMALL)
        const best = outcome.best!
        const result = await run(['small.search.txt'])
        const summary = result.lines.filter((line) => !line.startsWith('#'))
        expect(result.code).toBe(0)
        expect(summary).toContain(`best point (#${best.index}): F=${best.point.F} B=${best.point.B}`)
        expect(summary).toContain(`score: ${Math.round(best.breakdown.score! * 10) / 10}`)
        expect(summary).toContain(`  buildings at 3:00: ${best.breakdown.spendTerms[0].spent}`)
        expect(summary).toContain(`  float penalty: ${Math.round(best.breakdown.floatPenalty * 10) / 10}`)
        expect(summary).toContain(`evaluated: ${outcome.evaluated}`)
        expect(summary).toContain(`stopped by: ${outcome.stoppedBy}`)
        expect(summary.join('\n')).toContain(outcome.bestText!)
        expect(summary).toContain('template: small')
    })

    it('with --quiet writes no log line and still the summary', async () => {
        const loud = await run(['small.search.txt'])
        const quiet = await run(['small.search.txt', '--quiet'])
        expect(loud.lines.filter((line) => line.startsWith('#')).length).toBeGreaterThan(0)
        expect(quiet.lines.some((line) => line.startsWith('#'))).toBe(false)
        expect(quiet.lines).toEqual(loud.lines.filter((line) => !line.startsWith('#')))
        expect(quiet.lines).toContain('best build:')
        expect(quiet.code).toBe(0)
    })
})

describe('determinism', () => {
    const grid = GRID.join('\n')
    const withSeedAndBudget = (seed: number, budget: number) => [`#search seed ${seed}`, `#search budget ${budget}`, ...GRID].join('\n')

    it('writes the same text for the same template, seed and budget', async () => {
        const first = await run(['g.txt', '--seed', '3', '--budget', '20'], { files: { 'g.txt': grid } })
        const second = await run(['g.txt', '--seed', '3', '--budget', '20'], { files: { 'g.txt': grid } })
        expect(first.lines.length).toBeGreaterThan(20)
        expect(second.lines).toEqual(first.lines)
    })

    it('writes different text for a different --seed when the optimizer makes random choices', async () => {
        const seeds = await Promise.all([1, 2].map((seed) => run(['g.txt', '--seed', String(seed), '--budget', '20'], { files: { 'g.txt': grid } })))
        expect(outcomeOf(grid, { seed: 1, budget: 20 }).candidates.some((candidate) => candidate.phase === 'restart')).toBe(true)
        expect(seeds[1].lines).not.toEqual(seeds[0].lines)
    })

    it('lets --seed and --budget override the template, not the other way round', async () => {
        const flagged = await run(['g.txt', '--seed', '2', '--budget', '20'], { files: { 'g.txt': withSeedAndBudget(1, 5) } })
        const written = await run(['g.txt'], { files: { 'g.txt': withSeedAndBudget(2, 20) } })
        const templateWins = await run(['g.txt'], { files: { 'g.txt': withSeedAndBudget(1, 5) } })
        expect(templateWins.lines).toContain('evaluated: 5')
        expect(flagged.lines).toContain('evaluated: 20')
        expect(flagged.lines).toEqual(written.lines)
    })
})

describe('no best', () => {
    const files = { 'none.search.txt': NO_BEST.join('\n') }

    it('exits 3 with the rejection kinds and their counts, most common first, and no best text', async () => {
        const result = await run(['none.search.txt', '--save'], { files })
        const summary = result.lines.filter((line) => !line.startsWith('#'))
        expect(result.code).toBe(3)
        expect(summary).toEqual(['no candidate passed the constraints', 'evaluated: 4', 'stopped by: exhausted', '  stall: 3', '  invalid: 1'])
    })

    it('makes no fetch call with --save', async () => {
        expect((await run(['none.search.txt', '--save'], { files })).fetchCalls).toEqual([])
    })
})

describe('--save request', () => {
    it('posts once to the default site with a JSON body of the best build and the template duration', async () => {
        const result = await run(['small.search.txt', '--save'])
        const best = outcomeOf(SMALL).bestText!
        const converted = textToBuildOrder(best, buildOrderCatalog(ENGLISH))
        if (!converted.ok) throw new Error('best text does not convert')
        expect(result.fetchCalls.length).toBe(1)
        const [url, init] = result.fetchCalls[0]
        expect(url).toBe(`${DEFAULT_SITE}/api/aoe4-build-order/named-builds`)
        expect(init.method).toBe('POST')
        expect(init.headers['Content-Type']).toBe('application/json')
        expect(JSON.parse(init.body)).toEqual({ buildOrder: { ...converted.order, name: 'small' }, durationSeconds: 180 })
    })

    it.each<[string, string, string]>([
        ['a trailing slash dropped', 'http://localhost:3000/', 'http://localhost:3000/api/aoe4-build-order/named-builds'],
        ['no trailing slash', 'http://localhost:3000', 'http://localhost:3000/api/aoe4-build-order/named-builds'],
    ])('posts to the --site with %s', async (_label, site, expected) => {
        const result = await run(['small.search.txt', '--save', '--site', site])
        expect(result.fetchCalls.map(([url]) => url)).toEqual([expected])
    })

    const unnamed = SMALL.replace('#search name small\n', '')
    const longName = 'x'.repeat(150)
    it.each<[string, string, string[], string, string]>([
        ['the --save name over the template name', 'dir/small.search.txt', ['--save', 'Mine'], SMALL, 'Mine'],
        ['the template name with a bare --save', 'dir/small.search.txt', ['--save'], SMALL, 'small'],
        ['the file name with no template name', 'dir/small.search.txt', ['--save'], unnamed, 'small.search.txt'],
        ['a template name cut to 100 characters', 'dir/small.search.txt', ['--save'], SMALL.replace('small', longName), 'x'.repeat(100)],
        ['a file name cut to 100 characters', `dir/${'y'.repeat(120)}`, ['--save'], unnamed, 'y'.repeat(100)],
    ])('names the build with %s', async (_label, file, flags, text, expected) => {
        const result = await run([file, ...flags], { files: { [file]: text } })
        expect((JSON.parse(result.fetchCalls[0][1].body) as { buildOrder: { name: string } }).buildOrder.name).toBe(expected)
    })
})

describe('--save reply', () => {
    it('prints the link and the edit secret for a 201 and exits 0', async () => {
        const result = await run(['small.search.txt', '--save', '--site', 'http://site/'])
        expect(result.code).toBe(0)
        expect(result.lines.slice(-2)).toEqual([`saved: http://site${CREATED.path}`, 'edit secret: the-secret'])
    })

    it.each<[string, Reply | Error, string[]]>([
        ['a 200', { status: 200, body: JSON.stringify(CREATED) }, ['save failed: HTTP 200']],
        ['a 400', { status: 400, body: '{"error":"bad name"}' }, ['save failed: HTTP 400', '{"error":"bad name"}']],
        ['a 413', { status: 413, body: 'too large' }, ['save failed: HTTP 413', 'too large']],
        ['a 429 with Retry-After', { status: 429, body: 'slow down', headers: { 'Retry-After': '45' } }, ['save failed: HTTP 429', 'Retry-After: 45', 'slow down']],
        ['a 503', { status: 503, body: 'storage down' }, ['save failed: HTTP 503', 'storage down']],
        ['a 201 without editSecret', { status: 201, body: JSON.stringify({ ...CREATED, editSecret: undefined }) }, ['save failed: HTTP 201']],
        ['a rejected fetch', new Error('getaddrinfo ENOTFOUND site'), ['save failed: getaddrinfo ENOTFOUND site']],
    ])('exits 4 after the summary for %s', async (_label, reply, expected) => {
        const result = await run(['small.search.txt', '--save'], { reply })
        const summaryEnd = result.lines.indexOf('best build:')
        expect(result.code).toBe(4)
        expect(summaryEnd).toBeGreaterThan(-1)
        expected.forEach((line) => expect(result.lines.indexOf(line)).toBeGreaterThan(summaryEnd))
        expect(result.lines.some((line) => line.startsWith('saved:'))).toBe(false)
        expect(result.fetchCalls.length).toBe(1)
    })

    it('exits 0 without --save whether or not a site is reachable', async () => {
        const result = await run(['small.search.txt'], { reply: new Error('offline') })
        expect(result.code).toBe(0)
        expect(result.fetchCalls).toEqual([])
    })
})

describe('entry point', () => {
    const root = path.resolve(import.meta.dirname, '../../..')
    let directory = ''
    let file = ''
    beforeAll(() => {
        directory = mkdtempSync(path.join(tmpdir(), 'build-search-'))
        file = path.join(directory, 'tiny.search.txt')
        writeFileSync(file, SMALL)
    })
    afterAll(() => {
        rmSync(directory, { recursive: true, force: true })
    })
    // `node --import tsx` is what the tsx binary starts; the binary itself also opens a socket in the temp directory.
    const entry = (...args: string[]) => spawnSync(process.execPath, ['--import', 'tsx', 'scripts/build-search.ts', ...args], { cwd: root, encoding: 'utf8', timeout: 60_000 })

    it('exits 0 and prints the best build on stdout through the script', () => {
        const result = entry(file, '--quiet')
        expect(result.status).toBe(0)
        expect(result.stdout).toContain(outcomeOf(SMALL).bestText)
    }, 60_000)

    it('exits 2 for a missing path', () => {
        const missing = path.join(directory, 'missing.search.txt')
        const result = entry(missing)
        expect(result.status).toBe(2)
        expect(result.stdout).toContain(missing)
    }, 60_000)
})
