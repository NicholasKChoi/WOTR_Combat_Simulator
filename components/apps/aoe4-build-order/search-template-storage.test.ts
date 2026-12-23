import { describe, expect, it } from 'vitest'
import { readSearchTemplate, SEARCH_TEMPLATE_STORAGE_KEY, writeSearchTemplate } from './search-template-storage'
import { fakeStorage, throwingStorage } from './storage-test-helpers'

const AT = '2026-12-23T10:00:00.000Z'
const readFrom = (value: unknown): string | null => readSearchTemplate(fakeStorage({ [SEARCH_TEMPLATE_STORAGE_KEY]: typeof value === 'string' ? value : JSON.stringify(value) }))
const record = (patch: Record<string, unknown> = {}) => ({ version: 1, text: '#search budget 5\nstart', savedAt: AT, ...patch })

describe('writeSearchTemplate and readSearchTemplate', () => {
    it('round trips the text and stores version 1, the text and the given time under the key', () => {
        const storage = fakeStorage()
        const text = '#search budget 5\nstart -> sheep'
        writeSearchTemplate(storage, text, AT)
        expect(storage.keys()).toEqual([SEARCH_TEMPLATE_STORAGE_KEY])
        expect(JSON.parse(storage.getItem(SEARCH_TEMPLATE_STORAGE_KEY) ?? '')).toEqual({ version: 1, text, savedAt: AT })
        expect(readSearchTemplate(storage)).toBe(text)
    })

    it('keeps an empty text', () => {
        const storage = fakeStorage()
        writeSearchTemplate(storage, '', AT)
        expect(readSearchTemplate(storage)).toBe('')
    })

    it('does not throw when setItem throws', () => {
        expect(() => writeSearchTemplate(throwingStorage, 'x', AT)).not.toThrow()
    })

    it('does not throw with a null storage', () => {
        expect(() => writeSearchTemplate(null, 'x', AT)).not.toThrow()
    })
})

describe('readSearchTemplate', () => {
    it('reads the text of a valid record', () => {
        expect(readFrom(record())).toBe('#search budget 5\nstart')
    })

    it.each([
        ['no entry', fakeStorage()],
        ['a null storage', null],
        ['a storage whose getItem throws', throwingStorage],
    ])('returns null for %s', (_name, storage) => {
        expect(readSearchTemplate(storage)).toBeNull()
    })

    it.each([
        ['a value that is not JSON', '{nope'],
        ['JSON null', 'null'],
        ['another version', record({ version: 2 })],
        ['a missing version', record({ version: undefined })],
        ['a text that is not a string', record({ text: 5 })],
        ['a missing text', record({ text: undefined })],
        ['a missing savedAt', record({ savedAt: undefined })],
        ['a savedAt that is not a string', record({ savedAt: 5 })],
    ])('returns null for %s', (_name, value) => {
        expect(readFrom(value)).toBeNull()
    })
})
