import { z } from 'zod'

import { BUILD_SET_ID_PATTERN } from '../../../lib/aoe4-build-order/build-sets'
import { SAVED_NAME_MAX_CHARS } from '../../../lib/aoe4-build-order/saved-builds'
import { listStorage } from './list-storage'

export const OPENED_SETS_STORAGE_KEY = 'aoe4-build-order.opened-sets'
export const OPENED_SETS_MAX = 50
export const OPENED_SETS_BACKUP_KEY = 'aoe4-build-order.opened-sets.backup'

const openedSetEntrySchema = z.object({
    id: z.string().regex(BUILD_SET_ID_PATTERN),
    name: z.string().min(1).max(SAVED_NAME_MAX_CHARS),
    openedAt: z.string().datetime(),
})

export type OpenedSetEntry = z.infer<typeof openedSetEntrySchema>

const openedSets = listStorage({
    key: OPENED_SETS_STORAGE_KEY,
    backupKey: OPENED_SETS_BACKUP_KEY,
    field: 'sets',
    entrySchema: openedSetEntrySchema,
    max: OPENED_SETS_MAX,
    timeField: 'openedAt',
})

export const readOpenedSets = openedSets.read

export function upsertOpenedSet(storage: Storage, entry: OpenedSetEntry): { sets: OpenedSetEntry[]; persisted: boolean } {
    const { entries, persisted } = openedSets.upsert(storage, entry)
    return { sets: entries, persisted }
}

export function removeOpenedSet(storage: Storage, id: string): { sets: OpenedSetEntry[]; persisted: boolean } {
    const { entries, persisted } = openedSets.remove(storage, id)
    return { sets: entries, persisted }
}
