import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SCRIPT = join(process.cwd(), 'data/aoe4-build-order/refresh-snapshot.mjs')
const SNAPSHOT = join(process.cwd(), 'data/aoe4-build-order/aoe4world/english.json')

describe('refresh-snapshot.mjs as a command', () => {
    it('prints the usage line on stderr, exits 1 and leaves the shipped snapshot untouched on bad arguments', () => {
        const before = readFileSync(SNAPSHOT, 'utf8')
        const result = spawnSync(process.execPath, [SCRIPT, 'not-a-sha'], { encoding: 'utf8', timeout: 20000 })
        expect(result.status).toBe(1)
        expect(result.stdout).toBe('')
        expect(result.stderr).toBe('usage: refresh-snapshot.mjs <40-char commit sha> <patch> <patch-source-url>\n')
        expect(readFileSync(SNAPSHOT, 'utf8')).toBe(before)
    })

    it('does nothing when imported rather than run', () => {
        const result = spawnSync(
            process.execPath,
            ['--input-type=module', '-e', `await import(${JSON.stringify(SCRIPT)})`],
            { encoding: 'utf8', timeout: 20000 },
        )
        expect(result.status).toBe(0)
        expect(result.stderr).toBe('')
        expect(result.stdout).toBe('')
    })
})
