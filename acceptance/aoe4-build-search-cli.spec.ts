import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'
import { namedBuildUrl } from './helpers'
import { expectValid } from './openapi-schemas'

test.describe.configure({ timeout: 120_000 })

const ROOT = join(__dirname, '..')

// B = 1 stalls on a step that never starts, so the grid has rejected points beside scored ones.
const SMALL = [
  '#search name cli small',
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
const GRID = [
  '#search hole A 0..5',
  '#search hole B 0..5',
  '#search duration 3:00',
  '#search score buildings at 3:00',
  '#search float weight 1 from 1:00 to 2:00',
  'start -> wood',
  '#repeat A + B',
  'build house from wood then wood',
  '#end',
].join('\n')

// F = 4 is the default point and stalls; F = 1..3 expand past the repeat limit (invalid): no candidate passes, and the
// less common kind (stall) is evaluated first.
const NO_BEST = [
  '#search hole F 1..4 = 4',
  '#search duration 3:00',
  '#search score buildings at 3:00',
  '#search float weight 1 from 1:00 to 2:00',
  'start -> wood',
  '#if F < 4',
  '#repeat 201',
  'build house from wood then wood',
  '#end',
  '#end',
  '#if F == 4',
  'produce spearman from barracks',
  '#end',
].join('\n')

// Two holes that no line uses: one issue on each of lines 1 and 2.
const TWO_ISSUES = [
  '#search hole F 1..3',
  '#search hole G 1..3',
  '#search duration 3:00',
  '#search score buildings at 3:00',
  '#search float weight 1 from 1:00 to 2:00',
  'start -> wood',
  'build house from wood then wood',
].join('\n')

let directory = ''

test.beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), 'build-search-acceptance-'))
})

test.afterAll(() => {
  rmSync(directory, { recursive: true, force: true })
})

function templateFile(name: string, text: string): string {
  const path = join(directory, name)
  writeFileSync(path, text)
  return path
}

// `node --import tsx` is what the tsx binary starts; the binary itself cannot open its socket in the factory sandbox.
function runCli(...args: string[]) {
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/build-search.ts', ...args], { cwd: ROOT, encoding: 'utf8', timeout: 90_000 })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr }
}

function savedLink(stdout: string, site: string): { id: string; secret: string } {
  const link = stdout.match(new RegExp(`^saved: ${site.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(/apps/aoe4-build-order\\?n=(\\S+))$`, 'm'))
  const secret = stdout.match(/^edit secret: (\S+)$/m)
  expect(link, stdout).not.toBeNull()
  expect(secret, stdout).not.toBeNull()
  return { id: link![2], secret: secret![1] }
}

test.describe('exit codes and output through the script', () => {
  test('a template with two issues on different lines exits 1 with one line N: message per issue and searches nothing', () => {
    const result = runCli(templateFile('issues.search.txt', TWO_ISSUES))
    const issueLines = result.stdout.split('\n').filter((line) => /^line \d+: /.test(line))
    expect(result.status, result.stdout + result.stderr).toBe(1)
    expect(issueLines).toEqual(["line 1: hole 'F' is used nowhere", "line 2: hole 'G' is used nowhere"])
    expect(result.stdout).not.toContain('best build:')
  })

  test.describe('usage errors exit 2 and print the usage', () => {
    const rows: [string, string[]][] = [
      ['no positional', []],
      ['an unknown flag', ['x.search.txt', '--nope']],
      ['a non-integer --seed', ['x.search.txt', '--seed', 'abc']],
      ['--budget 0', ['x.search.txt', '--budget', '0']],
      ['--budget 20001', ['x.search.txt', '--budget', '20001']],
    ]
    for (const [label, args] of rows) {
      test(label, () => {
        const result = runCli(...args)
        expect(result.status, result.stdout + result.stderr).toBe(2)
        expect(result.stdout).toContain('usage: npm run build-search')
      })
    }
  })

  test('a directory in place of the template exits 2 naming the path', () => {
    const result = runCli(directory)
    expect(result.status, result.stdout + result.stderr).toBe(2)
    expect(result.stdout).toContain(directory)
  })

  test('a template where every candidate is rejected exits 3, prints no best text and tallies the kinds most common first', () => {
    const result = runCli(templateFile('nobest.search.txt', NO_BEST), '--quiet')
    const tally = [...result.stdout.matchAll(/^ {2}(\w+): (\d+)$/gm)].map((match) => ({ kind: match[1], count: Number(match[2]) }))
    expect(result.status, result.stdout + result.stderr).toBe(3)
    expect(result.stdout).not.toContain('best build:')
    expect(tally.map((entry) => entry.kind)).toEqual(['invalid', 'stall'])
    expect(tally[0].count).toBeGreaterThan(tally[1].count)
  })

  test('without --quiet each candidate has a log line before the summary and --quiet drops them', () => {
    const file = templateFile('small.search.txt', SMALL)
    const loud = runCli(file)
    const quiet = runCli(file, '--quiet')
    const lines = loud.stdout.split('\n')
    const candidateLines = lines.filter((line) => /^#\d+ /.test(line))
    expect(loud.status, loud.stdout + loud.stderr).toBe(0)
    expect(candidateLines.length).toBeGreaterThan(1)
    expect(candidateLines.some((line) => line.includes('rejected stall'))).toBe(true)
    expect(candidateLines.every((line) => /F=\d B=\d/.test(line))).toBe(true)
    expect(lines.lastIndexOf(candidateLines.at(-1)!)).toBeLessThan(lines.indexOf('best build:'))
    expect(quiet.status).toBe(0)
    expect(quiet.stdout.split('\n').filter((line) => /^#\d+ /.test(line))).toEqual([])
    expect(quiet.stdout).toContain('best build:')
    expect(quiet.stdout).toContain('stopped by:')
  })
})

test.describe('determinism and overrides', () => {
  test('the same seed and budget write the same text, a different seed changes it, and --budget sets the evaluated count', () => {
    const file = templateFile('grid.search.txt', GRID)
    const first = runCli(file, '--seed', '1', '--budget', '20')
    const again = runCli(file, '--seed', '1', '--budget', '20')
    const other = runCli(file, '--seed', '2', '--budget', '20')
    const smaller = runCli(file, '--seed', '1', '--budget', '10')
    expect(first.status, first.stdout + first.stderr).toBe(0)
    expect(first.stdout).toContain('evaluated: 20')
    expect(again.stdout).toBe(first.stdout)
    expect(other.stdout).not.toBe(first.stdout)
    expect(smaller.stdout).toContain('evaluated: 10')
  })

  test('--seed and --budget win over the template seed and budget', () => {
    const plain = runCli(templateFile('grid-plain.search.txt', GRID), '--seed', '1', '--budget', '20')
    const withDefaults = runCli(templateFile('grid-defaults.search.txt', `#search seed 7\n#search budget 15\n${GRID}`), '--seed', '1', '--budget', '20')
    const templateOnly = runCli(templateFile('grid-defaults-only.search.txt', `#search seed 7\n#search budget 15\n${GRID}`))
    expect(templateOnly.stdout).toContain('evaluated: 15')
    expect(withDefaults.stdout).toBe(plain.stdout)
  })
})

test.describe('--save against the running site', () => {
  test('saves the best build as a named build the API serves back, with the template name and duration', async ({ request, baseURL }) => {
    const site = baseURL!
    const result = runCli(templateFile('save.search.txt', SMALL), '--quiet', '--save', '--site', `${site}/`)
    expect(result.status, result.stdout + result.stderr).toBe(0)
    const { id, secret } = savedLink(result.stdout, site)
    expect(result.stdout.indexOf('best build:')).toBeLessThan(result.stdout.indexOf('saved:'))

    const read = await request.get(namedBuildUrl(id), { timeout: 10_000 })
    expect(read.status(), await read.text()).toBe(200)
    const named = await read.json()
    expectValid('NamedBuild', named)
    expect(named.buildOrder.name).toBe('cli small')
    expect(named.durationSeconds).toBe(180)
    expect(named.buildOrder.steps.length).toBeGreaterThan(0)
    expect(secret.length).toBeGreaterThan(10)
  })

  test('an explicit --save name beats the template name, and a second run saves a second build', async ({ request, baseURL }) => {
    const site = baseURL!
    const file = templateFile('named.search.txt', SMALL)
    const first = runCli(file, '--quiet', '--save', 'Chosen by flag', '--site', site)
    const second = runCli(file, '--quiet', '--save', 'Chosen by flag', '--site', site)
    expect(first.status, first.stdout + first.stderr).toBe(0)
    expect(second.status, second.stdout + second.stderr).toBe(0)
    const firstSaved = savedLink(first.stdout, site)
    const secondSaved = savedLink(second.stdout, site)
    expect(secondSaved.id).not.toBe(firstSaved.id)
    expect(secondSaved.secret).not.toBe(firstSaved.secret)

    const named = await (await request.get(namedBuildUrl(firstSaved.id), { timeout: 10_000 })).json()
    expect(named.buildOrder.name).toBe('Chosen by flag')
  })

  test('a template with no name saves under the template file name', async ({ request, baseURL }) => {
    const site = baseURL!
    const unnamed = SMALL.replace('#search name cli small\n', '')
    expect(unnamed).not.toContain('#search name')
    const result = runCli(templateFile('unnamed-template.search.txt', unnamed), '--quiet', '--save', '--site', site)
    expect(result.status, result.stdout + result.stderr).toBe(0)
    const named = await (await request.get(namedBuildUrl(savedLink(result.stdout, site).id), { timeout: 10_000 })).json()
    expect(named.buildOrder.name).toBe('unnamed-template.search.txt')
  })

  test('an unreachable site exits 4 after the summary and shows the error', () => {
    const result = runCli(templateFile('refused.search.txt', SMALL), '--quiet', '--save', '--site', 'http://127.0.0.1:1')
    expect(result.status, result.stdout + result.stderr).toBe(4)
    expect(result.stdout).toContain('best build:')
    expect(result.stdout).toContain('save failed:')
    expect(result.stdout).not.toContain('saved:')
  })

  test('a failed search with --save makes no request and exits 3', () => {
    const result = runCli(templateFile('nobest-save.search.txt', NO_BEST), '--quiet', '--save', '--site', 'http://127.0.0.1:1')
    expect(result.status, result.stdout + result.stderr).toBe(3)
    expect(result.stdout).not.toContain('save failed')
  })
})
