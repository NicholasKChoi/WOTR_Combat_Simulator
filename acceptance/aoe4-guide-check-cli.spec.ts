import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { test, expect } from '@playwright/test'

// Every test here starts the command at least once.
test.describe.configure({ timeout: 120_000 })

const ROOT = join(__dirname, '..')
const GUIDES = 'data/aoe4-build-order/guides'
const SUMMARY = `${GUIDES}/summary.json`
const USAGE = 'usage: npm run guide-check -- [--guide <slug>] [--write]'
// The command runs outside the repo, where the name "tsx" does not resolve.
const TSX = pathToFileURL(createRequire(__filename).resolve('tsx')).href

type Json = Record<string, any>
const readJson = (path: string): Json => JSON.parse(readFileSync(path, 'utf8'))
const storedGuides = () =>
  readdirSync(join(ROOT, GUIDES))
    .filter((name) => name.endsWith('.json') && name !== 'summary.json')
    .map((name) => readJson(join(ROOT, GUIDES, name)))

let scratch = ''
test.beforeAll(() => {
  scratch = mkdtempSync(join(tmpdir(), 'guide-check-acceptance-'))
})
test.afterAll(() => {
  rmSync(scratch, { recursive: true, force: true })
})

/** An empty working directory, with the summary file's directory unless `bare`. */
function workingDirectory({ bare = false } = {}): string {
  const directory = mkdtempSync(join(scratch, 'cwd-'))
  if (!bare) mkdirSync(join(directory, GUIDES), { recursive: true })
  return directory
}

const filesUnder = (directory: string) =>
  (readdirSync(directory, { recursive: true }) as string[]).filter((name) => statSync(join(directory, name)).isFile()).sort()

function run(cwd: string, args: string[], root = ROOT) {
  const result = spawnSync(process.execPath, ['--import', TSX, join(root, 'scripts/guide-check.ts'), ...args], { cwd, encoding: 'utf8', timeout: 60_000 })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, lines: result.stdout.split('\n') }
}

interface Row {
  id: string
  when: string | undefined
  guide: string
  simulated: string | null
  difference: string | null
  status: string
}

const ROW = /^ {2}([a-z0-9-]+)(?: at (\d+:\d\d))?: guide ([\d:.]+), (?:simulated ([\d:.]+), difference ([+-]?[\d:.]+)|not reached), ([a-z-]+)$/

/** The checkpoint lines under a guide's heading. */
function rowsOf(lines: string[], heading: string): Row[] {
  const start = lines.indexOf(heading)
  expect(start, lines.join('\n')).toBeGreaterThanOrEqual(0)
  return lines
    .slice(start + 1, lines.indexOf('', start))
    .filter((line) => !line.startsWith('  problem: '))
    .map((line) => {
      const match = line.match(ROW)
      expect(match, line).not.toBeNull()
      const [, id, when, guide, simulated = null, difference = null, status] = match!
      return { id, when, guide, simulated, difference, status }
    })
}

const clock = (seconds: number) => `${Math.floor(Math.round(seconds) / 60)}:${String(Math.round(seconds) % 60).padStart(2, '0')}`
const numberOf = (text: string) => {
  const parts = text.replace(/^[+-]/, '').split(':').map(Number)
  const size = parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0]
  return text.startsWith('-') ? -size : size
}
const TIMED = ['age', 'building', 'tech', 'unit']
const signed = (value: number, timed: boolean) => {
  const size = timed ? clock(Math.abs(value)) : String(Math.round(Math.abs(value) * 10) / 10)
  return size === '0' || size === '0:00' ? size : `${value > 0 ? '+' : '-'}${size}`
}
function mean(rows: Row[], timed: boolean): string {
  const values = rows.flatMap((row) => (row.difference === null ? [] : [numberOf(row.difference)]))
  return values.length === 0 ? 'none' : signed(values.reduce((sum, value) => sum + value, 0) / values.length, timed)
}
function counts(rows: Row[]): string {
  const of = (...statuses: string[]) => rows.filter((row) => statuses.includes(row.status)).length
  return `count ${rows.length}, within default ${of('within-default')}, within exception ${of('within-exception')}, outside ${of('outside', 'not-reached')}`
}

const passes = (lines: string[]) => !lines.some((line) => line.startsWith('  problem: ') || /, (outside|not-reached)$/.test(line))

test.describe('the stored guides', () => {
  test('the report lists every checkpoint of every guide file, and its totals and exit status follow from those lines', () => {
    const cwd = workingDirectory()
    const result = run(cwd, [])
    const guides = storedGuides()
    const kinds = new Map<string, Row[]>()
    for (const guide of guides) {
      const heading = `${guide.slug} (${guide.role})`
      const rows = rowsOf(result.lines, heading)
      expect(rows.map((row) => row.id)).toEqual(guide.checkpoints.map((checkpoint: Json) => checkpoint.id))
      for (const [index, checkpoint] of guide.checkpoints.entries()) {
        const row = rows[index]
        const timed = TIMED.includes(checkpoint.kind)
        expect(row.when, row.id).toBe(timed ? undefined : clock(checkpoint.at))
        expect(row.guide, row.id).toBe(timed ? clock(checkpoint.at) : String(checkpoint.count ?? checkpoint.amount))
        if (row.simulated !== null) expect(row.difference, row.id).toBe(signed(numberOf(row.simulated) - numberOf(row.guide), timed))
        kinds.set(checkpoint.kind, [...(kinds.get(checkpoint.kind) ?? []), row])
      }
      const enforced = rows.filter((row) => row.status !== 'reported')
      const timedIds = new Set(guide.checkpoints.filter((checkpoint: Json) => TIMED.includes(checkpoint.kind)).map((checkpoint: Json) => checkpoint.id))
      expect(result.lines).toContain(
        `${heading}: ${counts(enforced)}, mean time difference ${mean(enforced.filter((row) => timedIds.has(row.id)), true)}, ` +
          `mean villager difference ${mean(enforced.filter((row) => !timedIds.has(row.id)), false)}`,
      )
    }
    const byKind = result.lines.slice(result.lines.indexOf('By kind') + 1).filter(Boolean)
    const expected = [...kinds].map(([kind, rows]) => `${kind}: ${kind === 'banked' ? `count ${rows.length}` : counts(rows)}, mean difference ${mean(rows, TIMED.includes(kind))}`)
    expect([...byKind].sort()).toEqual(expected.sort())
    expect(result.status, result.stdout + result.stderr).toBe(passes(result.lines) ? 0 : 1)
    expect(filesUnder(cwd)).toEqual([])
  })

  test('every one of the five guides passes: none is outside or unreached, none has a problem, and the command exits 0', () => {
    const result = run(workingDirectory(), [])

    expect(result.lines.filter((line) => /^[a-z0-9-]+ \((calibration|holdout)\)$/.test(line)).sort()).toEqual([
      'abbasid-3-4-tc (holdout)',
      'abbasid-eco-wing-2tc (calibration)',
      'english-1tc (calibration)',
      'english-1tc-council-hall (holdout)',
      'english-2tc (calibration)',
    ])
    expect(result.lines.filter((line) => / (outside|not-reached)$/.test(line))).toEqual([])
    expect(result.lines.filter((line) => line.startsWith('  problem: '))).toEqual([])
    expect(result.status, result.stdout + result.stderr).toBe(0)
  })

  test('each stored tolerance exception is its reported miss, seconds rounded up to a multiple of 5 and villagers whole', () => {
    const { lines } = run(workingDirectory(), [])
    const stored: string[] = []
    const needed: string[] = []
    const units = new Set<string>()
    for (const guide of storedGuides()) {
      const rows = rowsOf(lines, `${guide.slug} (${guide.role})`)
      for (const checkpoint of guide.checkpoints) {
        const name = `${guide.slug}/${checkpoint.id}`
        if (checkpoint.tolerance) {
          stored.push(`${name}: ${checkpoint.tolerance.value}`)
          units.add(TIMED.includes(checkpoint.kind) ? 'seconds' : 'villagers')
        }
        const row = rows.find((each) => each.id === checkpoint.id)!
        if (row.status !== 'within-exception') continue
        const miss = Math.abs(numberOf(row.difference!))
        needed.push(`${name}: ${TIMED.includes(checkpoint.kind) ? Math.ceil(miss / 5) * 5 : miss}`)
      }
    }
    expect([...units].sort()).toEqual(['seconds', 'villagers'])
    expect(stored).toEqual(needed)
  })

  test('the committed summary is the one --write produces for the stored guides', () => {
    const cwd = workingDirectory()
    const result = run(cwd, ['--write'])

    expect(readJson(join(cwd, SUMMARY)), result.stdout + result.stderr).toEqual(readJson(join(ROOT, SUMMARY)))
  })

  test('--write replaces the summary under the working directory with numbers that match the report, and writes nothing else', () => {
    const cwd = workingDirectory()
    writeFileSync(join(cwd, SUMMARY), 'stale '.repeat(2000))
    const repoWrittenAt = () => statSync(join(ROOT, SUMMARY), { throwIfNoEntry: false })?.mtimeMs
    const before = repoWrittenAt()

    const result = run(cwd, ['--write'])

    const guides = storedGuides()
    const rows = guides.flatMap((guide) => rowsOf(result.lines, `${guide.slug} (${guide.role})`).map((row, index) => ({ ...row, guide: guide.slug, checkpoint: guide.checkpoints[index] })))
    const age = (number: number) => {
      const ofAge = rows.filter((row) => row.checkpoint.kind === 'age' && row.checkpoint.age === number)
      return {
        guides: new Set(ofAge.map((row) => row.guide)).size,
        largestMissSeconds: ofAge.some((row) => row.difference === null) ? null : Math.max(0, ...ofAge.map((row) => Math.abs(numberOf(row.difference!)))),
      }
    }
    expect(filesUnder(cwd)).toEqual([SUMMARY])
    expect(readJson(join(cwd, SUMMARY))).toEqual({
      patch: readJson(join(ROOT, `data/aoe4-build-order/aoe4world/${guides[0].build.civ}.json`)).source.patch,
      guides: guides.length,
      holdoutGuides: guides.filter((guide) => guide.role === 'holdout').length,
      checkpoints: rows.filter((row) => row.status !== 'reported').length,
      withinDefault: rows.filter((row) => row.status === 'within-default').length,
      withinException: rows.filter((row) => row.status === 'within-exception').length,
      feudal: age(2),
      castle: age(3),
    })
    expect(repoWrittenAt()).toBe(before)

    const first = readFileSync(join(cwd, SUMMARY), 'utf8')
    const second = run(cwd, ['--write'])
    expect([second.stdout, second.status, readFileSync(join(cwd, SUMMARY), 'utf8')]).toEqual([result.stdout, result.status, first])
  })

  const refused: [string[], string][] = [
    [['--bogus'], 'unknown argument --bogus'],
    [['--write', '--bogus'], 'unknown argument --bogus'],
    [['--write', '--guide'], '--guide needs a value'],
    [['--guide', '--write'], '--guide needs a value'],
    [['--guide', 'no-such-guide'], 'unknown guide no-such-guide'],
    [['--guide', 'english-1tc', '--write'], '--write cannot be used with --guide'],
  ]
  for (const [args, message] of refused) {
    test(`${args.join(' ')} exits 2, says what was wrong and compares and writes nothing`, () => {
      const cwd = workingDirectory()
      const result = run(cwd, args)
      expect(result.status, result.stdout + result.stderr).toBe(2)
      expect(result.stdout).toBe(`${message}\n${USAGE}\n`)
      expect(filesUnder(cwd)).toEqual([])
    })
  }

  test('npm run guide-check runs the command and passes its arguments and exit status through', () => {
    const npm = (...args: string[]) => spawnSync('npm', ['run', '--silent', 'guide-check', '--', ...args], { cwd: ROOT, encoding: 'utf8', timeout: 60_000 })
    const direct = run(workingDirectory(), [])
    const report = npm()
    expect([report.stdout, report.status], report.stderr).toEqual([direct.stdout, direct.status])
    const refusal = npm('--guide', 'no-such-guide')
    expect([refusal.stdout, refusal.status], refusal.stderr).toEqual([`unknown guide no-such-guide\n${USAGE}\n`, 2])
  })
})

// The stored guides cannot show most outcomes, so these run a copy of the command whose guide list is replaced.
test.describe('guides of chosen outcomes', () => {
  let copy = ''
  // What the simulator gives for the stored build, read from a probe run so that a change of game numbers moves the guides with it.
  let sim = { early: 1, late: 1, feudal: 240, bank: 0 }

  const stored = () => readJson(join(ROOT, GUIDES, 'english-1tc.json'))
  const villagers = (id: string, at: number, count: number, more: Json = {}) => ({ id, at, kind: 'villagers', count, ...more })
  const bank = { id: 'bank', at: 300, kind: 'banked', resource: 'food', amount: 100_000 }

  function guide(slug: string, changes: { feudalAt?: number; lateCount?: number; lateMore?: Json; extra?: Json[]; role?: string } = {}): Json {
    const checkpoints = [
      villagers('early', 140, sim.early),
      villagers('late', 230, changes.lateCount ?? sim.late, changes.lateMore),
      { id: 'feudal', at: changes.feudalAt ?? sim.feudal, kind: 'age', age: 2 },
      bank,
      ...(changes.extra ?? []),
    ].sort((a, b) => (a.at as number) - (b.at as number))
    return { ...stored(), slug, role: changes.role ?? 'calibration', checkpoints }
  }

  /** Makes the copy's list of guides exactly these, by the extension point guides.ts documents. */
  function useGuides(guides: Json[]) {
    for (const each of guides) writeFileSync(join(copy, GUIDES, `${each.slug}.json`), JSON.stringify(each))
    writeFileSync(
      join(copy, 'lib/aoe4-build-order/guides/guides.ts'),
      [
        ...guides.map((each, i) => `import guide${i} from '../../../${GUIDES}/${each.slug}.json';`),
        "import { guideFileSchema } from './guide-schema';",
        `export const listGuides = () => [${guides.map((_, i) => `guide${i}`).join(', ')}].map((file) => guideFileSchema.parse(file));`,
      ].join('\n'),
    )
  }

  const check = (args: string[] = []) => {
    const cwd = workingDirectory()
    const result = run(cwd, args, copy)
    const summary = existsSync(join(cwd, SUMMARY)) ? readJson(join(cwd, SUMMARY)) : null
    return { ...result, cwd, summary }
  }

  test.beforeAll(() => {
    copy = join(scratch, 'copy')
    for (const path of ['lib', 'data', 'scripts', 'package.json', 'tsconfig.json']) cpSync(join(ROOT, path), join(copy, path), { recursive: true })
    symlinkSync(join(ROOT, 'node_modules'), join(copy, 'node_modules'))
    useGuides([guide('probe', { feudalAt: 240 })])
    const rows = rowsOf(check().lines, 'probe (calibration)')
    const simulated = (id: string) => numberOf(rows.find((row) => row.id === id)!.simulated!)
    sim = { early: simulated('early'), late: simulated('late'), feudal: simulated('feudal'), bank: simulated('bank') }
    expect(sim.feudal).toBeGreaterThan(230)
  })

  test('exits 0 when every enforced checkpoint is within its default, however far off a banked one is', () => {
    useGuides([guide('fine', { role: 'holdout' })])
    const result = check(['--write'])
    const rows = rowsOf(result.lines, 'fine (holdout)')
    expect(rows.map((row) => row.status).sort()).toEqual(['reported', 'within-default', 'within-default', 'within-default'])
    const banked = rows.find((row) => row.id === 'bank')!
    expect(numberOf(banked.difference!)).toBeLessThan(-90_000)
    expect(result.lines).toContain(`fine (holdout): count 3, within default 3, within exception 0, outside 0, mean time difference 0:00, mean villager difference 0`)
    expect(result.lines).toContain(`banked: count 1, mean difference ${signed(sim.bank - 100_000, false)}`)
    expect(result.status, result.stdout).toBe(0)
    expect(result.summary).toMatchObject({ guides: 1, holdoutGuides: 1, checkpoints: 3, withinDefault: 3, withinException: 0, feudal: { guides: 1, largestMissSeconds: 0 }, castle: { guides: 0, largestMissSeconds: 0 } })
  })

  test('exits 0 for an early Feudal checkpoint within its stated exception, and reports its size as the largest miss', () => {
    const tolerance = { value: 60, cause: 'older-patch', reason: 'test' }
    const excepted = guide('excepted', { feudalAt: sim.feudal + 40 })
    excepted.checkpoints.find((checkpoint: Json) => checkpoint.id === 'feudal').tolerance = tolerance
    useGuides([excepted])
    const result = check(['--write'])
    expect(result.lines).toContain(`  feudal: guide ${clock(sim.feudal + 40)}, simulated ${clock(sim.feudal)}, difference -0:40, within-exception`)
    expect(result.status, result.stdout).toBe(0)
    expect(result.summary).toMatchObject({ checkpoints: 3, withinDefault: 2, withinException: 1, feudal: { guides: 1, largestMissSeconds: 40 } })
  })

  const failures: [string, () => Json, (lines: string[]) => void][] = [
    [
      'a checkpoint outside',
      () => guide('fails', { lateCount: sim.late + 5 }),
      (lines) => expect(lines).toContain(`  late at 3:50: guide ${sim.late + 5}, simulated ${sim.late}, difference -5, outside`),
    ],
    [
      'an age the build never reaches',
      () => guide('fails', { extra: [{ id: 'castle', at: 600, kind: 'age', age: 3 }] }),
      (lines) => {
        expect(lines).toContain('  castle: guide 10:00, not reached, not-reached')
        expect(lines).toContain('fails (calibration): count 4, within default 3, within exception 0, outside 1, mean time difference 0:00, mean villager difference 0')
        expect(lines.filter((line) => line.startsWith('  problem: '))).toEqual([])
      },
    ],
    [
      'a problem with every checkpoint within its limit',
      () => guide('fails', { lateMore: { tolerance: { value: 5, cause: 'older-patch', reason: 'test' } } }),
      (lines) => {
        expect(lines).toContain('  problem: checkpoint "late": has a tolerance exception, but its miss is within the default')
        expect(lines.filter((line) => / (outside|not-reached)$/.test(line))).toEqual([])
      },
    ],
  ]
  for (const [cause, build, shows] of failures) {
    test(`exits 1 and still writes the summary for ${cause}`, () => {
      useGuides([build()])
      const result = check(['--write'])
      shows(result.lines)
      expect(result.status, result.stdout).toBe(1)
      expect(result.summary!.castle).toEqual(cause.startsWith('an age') ? { guides: 1, largestMissSeconds: null } : { guides: 0, largestMissSeconds: 0 })
    })
  }

  test('--guide runs and judges that guide alone, while a plain run takes all in order and fails if any fails', () => {
    useGuides([guide('zulu'), guide('alpha', { lateCount: sim.late + 5, role: 'holdout' })])
    const all = check(['--write'])
    expect(all.lines.filter((line) => /^[a-z]+ \((calibration|holdout)\)$/.test(line))).toEqual(['zulu (calibration)', 'alpha (holdout)'])
    expect(all.status, all.stdout).toBe(1)
    expect(all.summary).toMatchObject({ guides: 2, holdoutGuides: 1, checkpoints: 6, withinDefault: 5 })

    for (const [slug, other, status] of [['zulu', 'alpha', 0], ['alpha', 'zulu', 1]] as const) {
      const one = check(['--guide', slug])
      expect(one.status, one.stdout).toBe(status)
      expect(one.stdout).toContain(slug)
      expect(one.stdout).not.toContain(other)
      expect(filesUnder(one.cwd)).toEqual([])
    }
  })

  test("compares each guide on its own civ's data", () => {
    const abbasid = guide('abbasid')
    abbasid.build = { ...abbasid.build, civ: 'abbasid', steps: [{ action: 'build', building: 'house-of-wisdom', from: 'sheep', builders: 3 }] }
    abbasid.checkpoints.push({ id: 'wisdom', at: 600, kind: 'building', building: 'house-of-wisdom', event: 'completed' })
    useGuides([guide('fine'), abbasid])
    const result = check()
    // Building the House of Wisdom on another civ's data throws.
    expect(result.stderr).toBe('')
    const wisdom = rowsOf(result.lines, 'abbasid (calibration)').find((row) => row.id === 'wisdom')!
    expect(wisdom.simulated, result.stdout).not.toBeNull()
  })

  test('a summary that cannot be written turns a passing run into exit 1 with the error printed after the report', () => {
    useGuides([guide('fine')])
    const cwd = workingDirectory({ bare: true })
    expect(run(cwd, [], copy).status).toBe(0)
    const result = run(cwd, ['--write'], copy)
    expect(result.status, result.stdout + result.stderr).toBe(1)
    expect(result.lines).toContain('By kind')
    expect(result.lines.at(-2)).toMatch(new RegExp(`^cannot write ${SUMMARY}: .*ENOENT`))
  })
})
