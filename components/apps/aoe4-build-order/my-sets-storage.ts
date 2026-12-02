import { z } from 'zod'

import { BUILD_SET_ID_PATTERN } from '../../../lib/aoe4-build-order/build-sets'
import { EDIT_SECRET_PATTERN } from '../../../lib/aoe4-build-order/named-builds'
import { SAVED_NAME_MAX_CHARS } from '../../../lib/aoe4-build-order/saved-builds'
import { listStorage } from './list-storage'

export const MY_SETS_STORAGE_KEY = 'aoe4-build-order.my-sets'
export const MY_SETS_MAX = 50
export const MY_SETS_BACKUP_KEY = 'aoe4-build-order.my-sets.backup'

const mySetEntrySchema = z.object({
    id: z.string().regex(BUILD_SET_ID_PATTERN),
    name: z.string().min(1).max(SAVED_NAME_MAX_CHARS),
    editSecret: z.string().regex(EDIT_SECRET_PATTERN),
    revision: z.number().int().min(1),
    updatedAt: z.string().datetime(),
})

export type MySetEntry = z.infer<typeof mySetEntrySchema>

const mySets = listStorage({
    key: MY_SETS_STORAGE_KEY,
    backupKey: MY_SETS_BACKUP_KEY,
    field: 'sets',
    entrySchema: mySetEntrySchema,
    max: MY_SETS_MAX,
})

export const readMySets = mySets.read

export function upsertMySet(storage: Storage, entry: MySetEntry): { sets: MySetEntry[]; persisted: boolean } {
    const { entries, persisted } = mySets.upsert(storage, entry)
    return { sets: entries, persisted }
}
