import { z } from 'zod'

import { EDIT_SECRET_PATTERN, NAMED_BUILD_ID_PATTERN } from '../../../lib/aoe4-build-order/named-builds'
import { SAVED_NAME_MAX_CHARS } from '../../../lib/aoe4-build-order/saved-builds'
import { listStorage } from './list-storage'

export const MY_BUILDS_STORAGE_KEY = 'aoe4-build-order.my-builds'
export const MY_BUILDS_MAX = 50
export const MY_BUILDS_BACKUP_KEY = 'aoe4-build-order.my-builds.backup'

const PROBE_KEY = 'aoe4-build-order.my-builds-probe'

const myBuildEntrySchema = z.object({
    id: z.string().regex(NAMED_BUILD_ID_PATTERN),
    name: z.string().min(1).max(SAVED_NAME_MAX_CHARS),
    editSecret: z.string().regex(EDIT_SECRET_PATTERN),
    revision: z.number().int().min(1),
    updatedAt: z.string().datetime(),
})

export const storedMyBuildsSchema = z.object({
    version: z.literal(1),
    builds: z.array(myBuildEntrySchema),
})

export type MyBuildEntry = z.infer<typeof storedMyBuildsSchema>['builds'][number]

const myBuilds = listStorage({
    key: MY_BUILDS_STORAGE_KEY,
    backupKey: MY_BUILDS_BACKUP_KEY,
    field: 'builds',
    entrySchema: myBuildEntrySchema,
    max: MY_BUILDS_MAX,
})

export const readMyBuilds = myBuilds.read

export function upsertMyBuild(storage: Storage, entry: MyBuildEntry): { builds: MyBuildEntry[]; persisted: boolean } {
    const { entries, persisted } = myBuilds.upsert(storage, entry)
    return { builds: entries, persisted }
}

export function myBuildsAvailable(storage: Storage | null): boolean {
    if (storage === null) return false
    try {
        storage.setItem(PROBE_KEY, '1')
        storage.removeItem(PROBE_KEY)
        return true
    } catch {
        return false
    }
}
