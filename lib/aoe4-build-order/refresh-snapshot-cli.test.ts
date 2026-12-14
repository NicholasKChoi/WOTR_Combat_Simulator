import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SCRIPT = join(process.cwd(), 'data/aoe4-build-order/refresh-snapshot.mjs')

describe('refresh-snapshot.mjs as a command', () => {
    it('prints the usage line on stderr, and exits 1 on bad arguments', () => {
        const result = spawnSync(process.execPath, [SCRIPT, 'not-a-sha'], { encoding: 'utf8', timeout: 20000 })
        expect(result.status).toBe(1)
        expect(result.stdout).toBe('')
        expect(result.stderr).toBe('usage: refresh-snapshot.mjs <40-char commit sha> <patch> <patch-source-url>\n')    })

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
