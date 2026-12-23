import { z } from 'zod'

export interface ListEntry {
    id: string
}

export interface ListStorageConfig<T extends ListEntry> {
    key: string
    backupKey: string
    field: string
    entrySchema: z.ZodType<T>
    max: number
    // The entry's ISO datetime property that orders the list; `updatedAt` when absent.
    timeField?: keyof T & string
}

interface StoredValue<T> {
    raw: string
    valid: T[]
    intact: boolean
}

type Instant<T> = (entry: T) => number

function newestFirst<T extends ListEntry>(entries: readonly T[], instant: Instant<T>): T[] {
    return [...entries].sort((a, b) => instant(b) - instant(a))
}

function dedupeById<T extends ListEntry>(entries: readonly T[], instant: Instant<T>): T[] {
    const winner = new Map<string, number>()
    entries.forEach((entry, index) => {
        const kept = winner.get(entry.id)
        if (kept === undefined || instant(entry) > instant(entries[kept])) winner.set(entry.id, index)
    })
    return entries.filter((entry, index) => winner.get(entry.id) === index)
}

function listField(value: unknown, field: string): unknown[] | null {
    if (typeof value !== 'object' || value === null) return null
    const record = value as Record<string, unknown>
    return record.version === 1 && Array.isArray(record[field]) ? record[field] : null
}

export function listStorage<T extends ListEntry>({ key, backupKey, field, entrySchema, max, timeField = 'updatedAt' as keyof T & string }: ListStorageConfig<T>) {
    const instant: Instant<T> = (entry) => Date.parse(String(entry[timeField]))

    function readStored(storage: Storage): StoredValue<T> | null {
        const raw = storage.getItem(key)
        if (raw === null) return null
        let elements: unknown[] | null
        try {
            elements = listField(JSON.parse(raw), field)
        } catch {
            elements = null
        }
        if (elements === null) return { raw, valid: [], intact: false }
        const valid = elements.flatMap((element) => {
            const parsed = entrySchema.safeParse(element)
            return parsed.success ? [parsed.data] : []
        })
        return { raw, valid, intact: valid.length === elements.length }
    }

    const ordered = (value: StoredValue<T> | null): T[] => (value === null ? [] : newestFirst(dedupeById(value.valid, instant), instant))

    function backUpUnreadable(storage: Storage, raw: string): boolean {
        try {
            if (storage.getItem(backupKey) === null) storage.setItem(backupKey, raw)
            return true
        } catch {
            return false
        }
    }

    function tryReadStored(storage: Storage): StoredValue<T> | null {
        try {
            return readStored(storage)
        } catch {
            return null
        }
    }

    function replaceList(storage: Storage, stored: StoredValue<T> | null, entries: T[]): { entries: T[]; persisted: boolean } {
        if (stored !== null && !stored.intact && !backUpUnreadable(storage, stored.raw)) return { entries, persisted: false }
        try {
            storage.setItem(key, JSON.stringify({ version: 1, [field]: entries }))
            return { entries, persisted: true }
        } catch {
            return { entries, persisted: false }
        }
    }

    return {
        read(storage: Storage): T[] {
            try {
                return ordered(readStored(storage))
            } catch {
                return []
            }
        },
        upsert(storage: Storage, entry: T): { entries: T[]; persisted: boolean } {
            const stored = tryReadStored(storage)
            const others = ordered(stored).filter((existing) => existing.id !== entry.id)
            return replaceList(storage, stored, newestFirst([entry, ...others], instant).slice(0, max))
        },
        remove(storage: Storage, id: string): { entries: T[]; persisted: boolean } {
            let stored: StoredValue<T> | null
            try {
                stored = readStored(storage)
            } catch {
                return { entries: [], persisted: false }
            }
            const entries = ordered(stored)
            if (stored === null || (stored.intact && !entries.some((existing) => existing.id === id))) return { entries, persisted: true }
            return replaceList(storage, stored, entries.filter((existing) => existing.id !== id))
        },
    }
}
