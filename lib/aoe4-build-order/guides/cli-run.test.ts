import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { loadGameData } from '../data'
import type { GameData } from '../data'
import type { CivId } from '../model'
import { ABBASID, buildOrder, startingWith } from '../test-helpers'
import { SUMMARY_PATH, runGuideCheck } from './cli-run'
import { compareGuide } from './compare'
import type { Checkpoint, Guide } from './guide-schema'
import { listGuides } from './guides'
import { reportLines } from './report'
import { summarizeGuides } from './summary'
import { FEUDAL, guideOf, house } from './test-helpers'

const DATA = startingWith(1, ['capital-town-center'], { food: 9000, wood: 9000, gold: 9000, stone: 0 }, (parts) => void (parts.snapshot.source.patch = '99.9'))
// No villager gathers stone, so the second step never starts.
const STEPS = [house({ building: 'abbey-of-kings', builders: 3 }), house({ from: 'stone', skipAfterSeconds: 5 })]
const feudalAt = compareGuide(guideOf(STEPS), DATA).checkpoints[0].simValue!

const villagers = (count: number, value?: number): Checkpoint => ({
    id: 'villagers',
    at: 0,
    kind: 'villagers',
    count,
    ...(value && { tolerance: { value, cause: 'older-patch', reason: 'test' } }),
})
const guide = (slug: string, ...checkpoints: Checkpoint[]): Guide => guideOf(STEPS, [...checkpoints, { ...FEUDAL, at: feudalAt }], { slug })

// Villagers start at 6 and about 9000 food is banked.
const passing = guide('passing', villagers(3, 3), { id: 'bank', at: 10, kind: 'banked', resource: 'food', amount: 0 })
const outside = guide('outside', villagers(3))
const unreached = guide('unreached', { id: 'second-house', at: 100, kind: 'building', building: 'house', event: 'started' })
const troubled = guide('troubled', villagers(6, 5))

function run(argv: string[], guides: Guide[], loadData: (civ: CivId) => GameData = () => DATA) {
    const lines: string[] = []
    const files: [string, string][] = []
    const code = runGuideCheck(argv, { write: (line) => void lines.push(line), writeFile: (file, text) => void files.push([file, text]) }, guides, loadData)
    return { code, lines, files }
}

const summaryText = (guides: Guide[]) => `${JSON.stringify(summarizeGuides(guides.map((each) => compareGuide(each, DATA)), '99.9'), null, 2)}\n`

describe('runGuideCheck exit code', () => {
    it.each([
        ['every checkpoint within its limit and a far-off banked one', passing, 0, ['within-exception', 'reported', 'within-default'], 0],
        ['a checkpoint outside', outside, 1, ['outside', 'within-default'], 0],
        ['a checkpoint not reached', unreached, 1, ['not-reached', 'within-default'], 0],
        ['a problem with every checkpoint within its limit', troubled, 1, ['within-default', 'within-default'], 1],
    ] as const)('is right for %s', (_, only, code, statuses, problems) => {
        const comparison = compareGuide(only, DATA)
        expect([comparison.checkpoints.map(({ status }) => status), comparison.problems.length]).toEqual([statuses, problems])
        expect(run([], [only]).code).toBe(code)
    })

    it('is 1 when any guide fails', () => {
        expect(run([], [passing, outside]).code).toBe(1)
        expect(run([], [outside, passing]).code).toBe(1)
    })
})

describe('runGuideCheck arguments', () => {
    it.each([
        [passing, 0],
        [outside, 1],
    ])('runs, reports and judges the one guide --guide names', (only, code) => {
        const result = run(['--guide', only.slug], [passing, outside])
        expect(result.lines).toEqual(reportLines([compareGuide(only, DATA)]))
        expect(result.code).toBe(code)
    })

    it.each([
        [['--bogus'], 'unknown argument --bogus'],
        [['--write', 'passing'], 'unknown argument passing'],
        [['--guide'], '--guide needs a value'],
        [['--guide', '--write'], '--guide needs a value'],
        [['--guide', 'nope'], 'unknown guide nope'],
        [['--write', '--guide', 'passing'], '--write cannot be used with --guide'],
    ])('refuses %j, comparing and writing nothing', (argv, message) => {
        const loadData = vi.fn(() => DATA)
        const result = run(argv, [passing], loadData)
        expect(result.code).toBe(2)
        expect(result.lines[0]).toBe(message)
        expect(result.files).toEqual([])
        expect(loadData).not.toHaveBeenCalled()
    })
})

describe('runGuideCheck summary file', () => {
    it('is not written without --write', () => {
        expect(run([], [passing, outside]).files).toEqual([])
    })

    it.each([
        ['every guide passes', [passing], 0],
        ['a guide fails', [passing, outside], 1],
    ])('is the one file --write writes, for all guides, when %s', (_, guides, code) => {
        const result = run(['--write'], guides)
        expect(result.files).toEqual([[SUMMARY_PATH, summaryText(guides)]])
        expect(result.code).toBe(code)
    })

    it('prints the error and returns 1 when it cannot be written', () => {
        const lines: string[] = []
        const writeFile = () => {
            throw new Error('disk is full')
        }
        const code = runGuideCheck(['--write'], { write: (line) => void lines.push(line), writeFile }, [passing], () => DATA)
        expect(code).toBe(1)
        expect(lines.at(-1)).toBe('cannot write data/aoe4-build-order/guides/summary.json: disk is full')
    })
})

describe('runGuideCheck data', () => {
    const url = 'https://example.com/guide'
    const abbasid = guideOf([], [], { slug: 'abbasid', build: { ...buildOrder([]), civ: 'abbasid', source: url } })
    const both = () => run(['--write'], [passing, abbasid], (civ) => (civ === 'abbasid' ? ABBASID : DATA))

    it("compares each guide on its own civ's data", () => {
        expect(both().lines).toEqual(reportLines([compareGuide(passing, DATA), compareGuide(abbasid, ABBASID)]))
    })

    it('gives the same report and summary text on a second run', () => {
        const first = both()
        const second = both()
        expect(second.lines).toEqual(first.lines)
        expect(second.files).toEqual(first.files)
    })
})

describe('scripts/guide-check.ts', () => {
    const root = process.cwd()
    // The script runs outside the repo, where the name "tsx" does not resolve.
    const tsx = pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href
    const script = path.join(root, 'scripts/guide-check.ts')
    const summaryUnder = (base: string) => (existsSync(path.join(base, SUMMARY_PATH)) ? readFileSync(path.join(base, SUMMARY_PATH), 'utf8') : null)
    let directory = ''
    beforeAll(() => {
        directory = mkdtempSync(path.join(tmpdir(), 'guide-check-'))
        mkdirSync(path.join(directory, path.dirname(SUMMARY_PATH)), { recursive: true })
    })
    afterAll(() => rmSync(directory, { recursive: true, force: true }))

    const entry = (...args: string[]) => spawnSync(process.execPath, ['--import', tsx, script, ...args], { cwd: directory, encoding: 'utf8', timeout: 60_000 })
    const inProcess = (...args: string[]) => run(args, listGuides(), loadGameData)
    const stdoutOf = (lines: string[]) => lines.map((line) => `${line}\n`).join('')

    it('reports the stored guides on stdout, exits with their code and writes the summary under the working directory', () => {
        const writtenAt = () => statSync(path.join(root, SUMMARY_PATH), { throwIfNoEntry: false })?.mtimeMs
        const before = writtenAt()
        const expected = inProcess('--write')
        const result = entry('--write')
        expect(result.stdout).toBe(stdoutOf(expected.lines))
        expect(result.status).toBe(expected.code)
        expect(summaryUnder(directory)).toBe(expected.files[0][1])
        expect(writtenAt()).toBe(before)
    }, 60_000)

    it('exits 2 for an unknown argument', () => {
        const result = entry('--bogus')
        expect(result.stdout).toBe(stdoutOf(inProcess('--bogus').lines))
        expect(result.status).toBe(2)
    }, 60_000)

    it('is what npm run guide-check runs', () => {
        const { scripts } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
        expect(scripts['guide-check']).toBe('tsx scripts/guide-check.ts')
    })
})
