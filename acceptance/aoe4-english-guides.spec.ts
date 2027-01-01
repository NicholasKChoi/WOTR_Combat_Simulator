import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { test, expect } from '@playwright/test'
import englishTwoTownCenters from '../data/aoe4-build-order/guides/english-2tc.json'
import type { SimulationResult } from '../lib/aoe4-build-order/model'
import { WARM_UP_TIMEOUT_MS, postSimulate } from './helpers'

// Every test here starts the command or compiles the route.
test.describe.configure({ timeout: 120_000 })

// `when` is the time a villager, gatherer or bank checkpoint is read at; an age or building has its time as its value.
const pages = [
  {
    slug: 'english-2tc',
    role: 'calibration',
    timed: ['2:15', '4:45', '6:00', '9:35', '10:20'],
    counted: [
      '2:15 200', '2:15 400', '4:20 4', '4:20 9', '4:45 20', '4:50 300', '6:00 24', '8:00 10', '8:00 20',
      '9:35 43', '10:20 47', '11:00 50',
    ],
    kinds: ['age 2', 'banked 3', 'building 3', 'gatherers 4', 'villagers 5'],
  },
  {
    slug: 'english-1tc-council-hall',
    role: 'holdout',
    timed: ['2:30', '4:29'],
    counted: ['2:30 13', '4:29 19', '4:29 3', '6:30 25', '7:30 28'],
    kinds: ['age 1', 'building 1', 'gatherers 1', 'villagers 4'],
  },
]

const ROW = /^ {2}[a-z0-9-]+(?: at (\d+:\d\d))?: guide ([\d:]+), (?:simulated ([\d:.]+), difference [+-]?[\d:.]+|not reached), [a-z-]+$/

/** `npm run guide-check` for one guide: its heading and checkpoint lines, and the whole output. */
function guideCheck(slug: string) {
  const { stdout, stderr } = spawnSync('npm', ['run', '--silent', 'guide-check', '--', '--guide', slug], {
    cwd: join(__dirname, '..'),
    encoding: 'utf8',
    timeout: 60_000,
  })
  const lines = stdout.split('\n')
  const rows = lines.flatMap((line) => {
    const match = line.match(ROW)
    return match ? [{ when: match[1], guide: match[2], simulated: match[3], line }] : []
  })
  return { lines, rows, output: stdout + stderr }
}

for (const { slug, role, timed, counted, kinds } of pages) {
  test(`guide-check compares ${slug} as a ${role} guide on the published page's checkpoints, reaching each age and building`, () => {
    const { lines, rows, output } = guideCheck(slug)

    expect(lines[0], output).toBe(`${slug} (${role})`)
    const timedRows = rows.filter((row) => row.when === undefined)
    expect(timedRows.map((row) => row.guide).sort()).toEqual([...timed].sort())
    expect(rows.filter((row) => row.when !== undefined).map((row) => `${row.when} ${row.guide}`).sort()).toEqual([...counted].sort())
    const byKind = lines.slice(lines.indexOf('By kind') + 1).filter(Boolean)
    expect(byKind.map((line) => line.replace(/^([a-z]+): count (\d+).*$/, '$1 $2')).sort()).toEqual(kinds)
    expect(timedRows.filter((row) => row.simulated === undefined).map((row) => row.line)).toEqual([])
    expect(lines.filter((line) => line.startsWith('  problem: '))).toEqual([])
  })
}

test('guide-check gives english-2tc at least the 50 villagers of the page at 11:00, so no missing house blocks them', () => {
  const { rows, output } = guideCheck('english-2tc')

  const last = rows.find((row) => row.when === '11:00' && row.guide === '50')
  expect(Number(last?.simulated), output).toBeGreaterThanOrEqual(50)
})

test('the stored english-2tc build starts its White Tower through the simulate API with at most 44 villagers', async ({ request }) => {
  const { build, inputs } = englishTwoTownCenters
  // The English start with 6 villagers.
  const startVillagers = 6
  const response = await postSimulate(request, { buildOrder: build, inputs: { ...inputs, durationSeconds: 960 } }, WARM_UP_TIMEOUT_MS)
  expect(response.status(), await response.text()).toBe(200)
  const result: SimulationResult = await response.json()

  const tower = build.steps.findIndex((step) => 'building' in step && step.building === 'the-white-tower')
  const startedAt = result.steps.find((step) => step.source === tower)?.startedAt
  expect(startedAt).toEqual(expect.any(Number))
  const sample = result.times.findLastIndex((time) => time <= startedAt!)
  const produced = result.unitsProduced.filter(({ baseId }) => baseId === 'villager').reduce((sum, { counts }) => sum + counts[sample], 0)
  expect(startVillagers + produced).toBeLessThanOrEqual(44)
})
