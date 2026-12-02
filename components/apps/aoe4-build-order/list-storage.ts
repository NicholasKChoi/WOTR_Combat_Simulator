import { z } from 'zod'

export interface ListEntry {
    id: string
    updatedAt: string
}

export interface ListStorageConfig<T extends ListEntry> {
    key: string
    backupKey: string
    field: string
    entrySchema: z.ZodType<T>
    max: number
}

interface StoredValue<T> {
    raw: string
    valid: T[]
    intact: boolean
}

function newestFirst<T extends ListEntry>(entries: readonly T[]): T[] {
    return [...entries].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
}

function dedupeById<T extends ListEntry>(entries: readonly T[]): T[] {
    const winner = new Map<string, number>()
    entries.forEach((entry, index) => {
        const kept = winner.get(entry.id)
        if (kept === undefined || Date.parse(entry.updatedAt) > Date.parse(entries[kept].updatedAt)) winner.set(entry.id, index)
    })
    return entries.filter((entry, index) => winner.get(entry.id) === index)
}

function listField(value: unknown, field: string): unknown[] | null {
    if (typeof value !== 'object' || value === null) return null
    const record = value as Record<string, unknown>
    return record.version === 1 && Array.isArray(record[field]) ? record[field] : null
}

export function listStorage<T extends ListEntry>({ key, backupKey, field, entrySchema, max }: ListStorageConfig<T>) {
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

    const ordered = (value: StoredValue<T> | null): T[] => (value === null ? [] : newestFirst(dedupeById(value.valid)))

    function backUpUnreadable(storage: Storage, raw: string): boolean {
        try {
            if (storage.getItem(backupKey) === null) storage.setItem(backupKey, raw)
            return true
        } catch {
            return false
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
            let stored: StoredValue<T> | null = null
            try {
                stored = readStored(storage)
            } catch {}
            const others = ordered(stored).filter((existing) => existing.id !== entry.id)
            const entries = newestFirst([entry, ...others]).slice(0, max)
            if (stored !== null && !stored.intact && !backUpUnreadable(storage, stored.raw)) return { entries, persisted: false }
            try {
                storage.setItem(key, JSON.stringify({ version: 1, [field]: entries }))
                return { entries, persisted: true }
            } catch {
                return { entries, persisted: false }
            }
        },
    }
}
