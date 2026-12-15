import { test, expect } from '@playwright/test'
import { routeBodyLimitBytes, spec } from './openapi-schemas'
import { SAVED_BUILD_MAX_BYTES } from '../lib/aoe4-build-order/saved-builds'
import { SIM_INPUT_BOUNDS } from '../lib/aoe4-build-order/schema'

// Every string under a key named `key`, with its JSON pointer.
function stringsAt(node: unknown, key: string, at = ''): [string, string][] {
  if (node === null || typeof node !== 'object') return []
  return Object.entries(node).flatMap(([name, value]) => {
    const pointer = `${at}/${name}`
    return name === key && typeof value === 'string' ? [[pointer, value] as [string, string]] : stringsAt(value, key, pointer)
  })
}

// The numbers each text gives for a pattern's one capture group.
const numbersIn = (texts: [string, string][], pattern: RegExp): [string, number][] =>
  texts.flatMap(([at, text]) => [...text.matchAll(pattern)].map((match): [string, number] => [at, Number(match[1])]))

// The wordings of the step cap; the 1..200 range of repeat in the same description is another bound and matches none.
const STEP_CAP_WORDINGS = /(\d+)-step cap|at most (\d+) steps|at most (\d+) written|at most (\d+) after repeats|more than (\d+) written|more than (\d+) after repeats/g

const SAVE_ROUTES: [string, string][] = [
  ['/api/aoe4-build-order/builds', 'aoe4-build-order/builds/index.ts'],
  ['/api/aoe4-build-order/named-builds', 'aoe4-build-order/named-builds/index.ts'],
  ['/api/aoe4-build-order/named-builds/{id}', 'aoe4-build-order/named-builds/[id].ts'],
]

test('every description that states the step cap names SIM_INPUT_BOUNDS.steps.max, the repeat descriptions included', () => {
  const stated = stringsAt(spec, 'description').flatMap(([at, text]) =>
    [...text.matchAll(STEP_CAP_WORDINGS)].map((match): [string, number] => [at, Number(match.slice(1).find((group) => group !== undefined))]),
  )
  const repeats = new Set(stated.filter(([at]) => at.endsWith('/properties/repeat/description')).map(([at]) => at))
  expect(repeats.size).toBe(6)
  expect(stated.map(([at]) => at)).toEqual(expect.arrayContaining(['/components/schemas/BuildOrder/properties/steps/description', '/components/schemas/SimulateRequest/properties/buildOrder/description']))
  expect(stated.filter(([, cap]) => cap !== SIM_INPUT_BOUNDS.steps.max)).toEqual([])
})

for (const [path, file] of SAVE_ROUTES) {
  test(`${path} states the saved-build byte cap and its route's body limit`, () => {
    const texts = stringsAt(spec.paths[path], 'description')
    const caps = numbersIn(texts, /over (\d+) bytes/g)
    const limits = numbersIn(texts, /(\d+) kb body limit/g)
    expect(caps.length).toBeGreaterThan(0)
    expect(limits.length).toBeGreaterThan(0)
    expect(caps.filter(([, cap]) => cap !== SAVED_BUILD_MAX_BYTES)).toEqual([])
    expect(limits.filter(([, kb]) => kb * 1024 !== routeBodyLimitBytes(file))).toEqual([])
  })
}

test('every saved-build 413 example error names a byte count over SAVED_BUILD_MAX_BYTES and that cap', () => {
  const errors = SAVE_ROUTES.flatMap(([path]) => stringsAt(spec.paths[path], 'error')).filter(([at]) => at.includes('/413/'))
  expect(errors).toHaveLength(3)
  for (const [at, error] of errors) {
    const [, bytes, cap] = /^saved build: (\d+) bytes, more than (\d+)$/.exec(error) ?? []
    expect(Number(cap), at).toBe(SAVED_BUILD_MAX_BYTES)
    expect(Number(bytes), at).toBeGreaterThan(SAVED_BUILD_MAX_BYTES)
  }
})
