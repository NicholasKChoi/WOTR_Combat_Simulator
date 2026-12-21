import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'

test.describe.configure({ timeout: 120_000 })

const ROOT = join(__dirname, '..')

const SEARCH_HEADER = ['#search hole F 1..3', '#search duration 3:00', '#search score buildings at 3:00', '#search float weight 1 from 1:00 to 2:00']
const BODY = ['start -> wood', '#repeat F', 'build house from wood then wood', '#end']

// The civ line sits in a block that only some grid points expand.
const CIV_BEHIND_IF = (defaultPoint: number) =>
  ['#search hole B 0..1 = ' + defaultPoint, '#search duration 3:00', '#search score buildings at 3:00', '#search float weight 1 from 1:00 to 2:00', '#if B', 'civ: abbasid', '#end', 'start -> wood', 'build house from wood then wood'].join('\n')

let directory = ''

test.beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), 'build-search-civ-acceptance-'))
})

test.afterAll(() => {
  rmSync(directory, { recursive: true, force: true })
})

function runTemplate(name: string, text: string, ...flags: string[]) {
  const path = join(directory, name)
  writeFileSync(path, text)
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/build-search.ts', path, ...flags], { cwd: ROOT, encoding: 'utf8', timeout: 90_000 })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr }
}

function bestText(stdout: string): string[] {
  const lines = stdout.split('\n')
  const start = lines.indexOf('best build:')
  expect(start, stdout).toBeGreaterThan(-1)
  return lines.slice(start + 1).filter((line) => line !== '')
}

test.describe('the build-search script runs on the data of the template civ', () => {
  test('an Abbasid template searches the Abbasid data and its best text starts with the civ line', () => {
    const result = runTemplate('abbasid.search.txt', ['civ: abbasid', ...SEARCH_HEADER, ...BODY].join('\n'), '--quiet')
    expect(result.status, result.stdout + result.stderr).toBe(0)
    const text = bestText(result.stdout)
    expect(text.slice(0, 2)).toEqual(['civ: abbasid', 'start -> wood'])
  })

  test('a template with no civ line searches English and its best text has no civ line', () => {
    const result = runTemplate('english.search.txt', [...SEARCH_HEADER, ...BODY].join('\n'), '--quiet')
    expect(result.status, result.stdout + result.stderr).toBe(0)
    const text = bestText(result.stdout)
    expect(text[0]).toBe('start -> wood')
  })

  test('an unknown civ id exits 1 naming the civ line', () => {
    const result = runTemplate('french.search.txt', ['civ: french', ...SEARCH_HEADER, ...BODY].join('\n'), '--quiet')
    expect(result.status, result.stdout + result.stderr).toBe(1)
    expect(result.stdout).toContain('line 1: at start point: line 1: unknown civ "french"')
  })

  test('a civ line in a block the start point skips exits 1 with a paste issue instead of searching English', () => {
    const result = runTemplate('skipped.search.txt', CIV_BEHIND_IF(0), '--quiet')
    expect(result.status, result.stdout + result.stderr).toBe(1)
    expect(result.stdout).toContain('at start point: civ: unknown civ "english"')
  })

  test('a civ line in a block the start point expands makes the grid points that skip it rejected candidates', () => {
    const result = runTemplate('behind-if.search.txt', CIV_BEHIND_IF(1))
    expect(result.status, result.stdout + result.stderr).toBe(0)
    expect(result.stdout).toContain('B=0 | rejected invalid: civ: unknown civ "english"')
    expect(bestText(result.stdout)[0]).toBe('civ: abbasid')
  })
})
