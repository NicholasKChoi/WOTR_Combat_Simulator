import type { NamedBuild } from '../../../lib/aoe4-build-order/named-builds'
import { formatBuildOrderText } from '../../../lib/aoe4-build-order/parse-text'
import { SAVED_NAME_MAX_CHARS, type SavedBuild } from '../../../lib/aoe4-build-order/saved-builds'
import { MY_BUILDS_MAX, type MyBuildEntry } from './my-builds-storage'
import type { MySetEntry } from './my-sets-storage'
import type { OpenedSetEntry } from './opened-sets-storage'

export type LibraryEntryKind = 'template' | 'mine' | 'shared' | 'link' | 'set'

export interface LoadedVersion {
    text: string
    duration: string | null
    revision: number | null
    // The game patch the record was saved on; absent when the record has none (a template, or one saved before patches were recorded).
    dataPatch?: string
}

export interface LibraryEntry {
    key: string
    kind: LibraryEntryKind
    name: string
    id: string | null
    loaded: LoadedVersion | null
    // Set entries only: true for a set this browser did not create.
    shared?: boolean
}

export const LIBRARY_GROUPS: readonly { kind: readonly LibraryEntryKind[]; label: string }[] = [
    { kind: ['mine'], label: 'My builds' },
    { kind: ['set'], label: 'Build sets' },
    { kind: ['shared', 'link'], label: 'Opened links' },
    { kind: ['template'], label: 'Templates' },
]

export const entryKey = {
    template: (name: string): string => `template:${name}`,
    named: (id: string): string => `named:${id}`,
    link: (id: string): string => `link:${id}`,
    set: (id: string): string => `set:${id}`,
}

const EDITED_SUFFIX = ' (edited)'
const COPY_SUFFIX = ' (copy)'
const CUSTOM_BUILD_NAME = 'Custom build'

export function templateEntries(builds: readonly { name: string; text: string }[]): LibraryEntry[] {
    return builds.map((build) => ({
        key: entryKey.template(build.name),
        kind: 'template',
        name: build.name,
        id: null,
        loaded: { text: build.text, duration: null, revision: null },
    }))
}

export function mineEntries(stored: readonly MyBuildEntry[]): LibraryEntry[] {
    return stored.map((entry) => ({ key: entryKey.named(entry.id), kind: 'mine', name: entry.name, id: entry.id, loaded: null }))
}

function patchOf(record: { dataPatch?: string }): { dataPatch?: string } {
    return record.dataPatch === undefined ? {} : { dataPatch: record.dataPatch }
}

export function linkEntry(id: string, saved: SavedBuild): LibraryEntry {
    return {
        key: entryKey.link(id),
        kind: 'link',
        name: saved.buildOrder.name,
        id,
        loaded: { text: formatBuildOrderText(saved.buildOrder), duration: String(saved.durationSeconds), revision: null, ...patchOf(saved) },
    }
}

export function namedEntry(kind: 'mine' | 'shared', build: NamedBuild): LibraryEntry {
    return {
        key: entryKey.named(build.id),
        kind,
        name: build.buildOrder.name,
        id: build.id,
        loaded: { text: formatBuildOrderText(build.buildOrder), duration: String(build.durationSeconds), revision: build.revision, ...patchOf(build) },
    }
}

export function setEntry(set: { id: string; name: string }, mine: boolean): LibraryEntry {
    return { key: entryKey.set(set.id), kind: 'set', name: set.name, id: set.id, loaded: null, shared: !mine }
}

export function mySetEntries(stored: readonly MySetEntry[]): LibraryEntry[] {
    return stored.map((entry) => setEntry(entry, true))
}

export function openedSetEntries(opened: readonly OpenedSetEntry[], mySets: readonly { id: string }[]): LibraryEntry[] {
    const mineIds = new Set(mySets.map((set) => set.id))
    return opened.filter((set) => !mineIds.has(set.id)).map((set) => setEntry(set, false))
}

// Whether an opened set is worth remembering: shared with this browser, and not one of its My sets
// (a set whose edit key was refused is still in My sets and reads as shared).
export function shouldRememberOpenedSet(entry: LibraryEntry, mySets: readonly { id: string }[]): boolean {
    return entry.kind === 'set' && entry.shared === true && entry.id !== null && !mySets.some((set) => set.id === entry.id)
}

export function savedMineEntry(id: string, name: string, input: { text: string; duration: string }, revision: number, dataPatch?: string): LibraryEntry {
    return { key: entryKey.named(id), kind: 'mine', name, id, loaded: { text: input.text, duration: input.duration, revision, ...patchOf({ dataPatch }) } }
}

export function withMyBuilds(list: readonly LibraryEntry[], mine: readonly LibraryEntry[]): LibraryEntry[] {
    const listed = new Map(list.map((entry) => [entry.key, entry]))
    const mineKeys = new Set(mine.map((entry) => entry.key))
    const kept = list.filter((entry) => !mineKeys.has(entry.key))
    return [...kept, ...mine.map((entry) => ({ ...entry, loaded: listed.get(entry.key)?.loaded ?? entry.loaded }))]
}

// The re-read My sets replace the listed ones; a shared set and the open set (`keepKey`) stay listed.
export function withMySets(list: readonly LibraryEntry[], mine: readonly LibraryEntry[], keepKey: string | null): LibraryEntry[] {
    const mineKeys = new Set(mine.map((entry) => entry.key))
    const kept = list.filter((entry) => entry.kind !== 'set' || (!mineKeys.has(entry.key) && (entry.shared === true || entry.key === keepKey)))
    return [...kept, ...mine]
}

// The re-read opened sets replace the remembered shared sets in the list. The open set (`keepKey`) and
// every stored My set stay listed, and an opened set the list already holds keeps its entry.
export function withOpenedSets(list: readonly LibraryEntry[], opened: readonly LibraryEntry[], keepKey: string | null, mySets: readonly { id: string }[]): LibraryEntry[] {
    const mineIds = new Set(mySets.map((set) => set.id))
    const kept = list.filter((entry) => entry.kind !== 'set' || entry.shared !== true || entry.key === keepKey || (entry.id !== null && mineIds.has(entry.id)))
    const keptKeys = new Set(kept.map((entry) => entry.key))
    return [...kept, ...opened.filter((entry) => !keptKeys.has(entry.key))]
}

// The entries one select group lists. In Build sets My sets come before the remembered and opened sets,
// whichever order the merges ran in.
export function groupEntries(entries: readonly LibraryEntry[], kinds: readonly LibraryEntryKind[]): LibraryEntry[] {
    const members = entries.filter((entry) => kinds.includes(entry.kind))
    const isShared = (entry: LibraryEntry): boolean => entry.kind === 'set' && entry.shared === true
    return [...members.filter((entry) => !isShared(entry)), ...members.filter(isShared)]
}

export function withCreatedEntry(list: readonly LibraryEntry[], entry: LibraryEntry, selectedKey: string): LibraryEntry[] {
    const others = list.filter((listed) => listed.key !== entry.key)
    const firstMine = others.findIndex((listed) => listed.kind === 'mine')
    const at = firstMine === -1 ? others.length : firstMine
    const placed = [...others.slice(0, at), entry, ...others.slice(at)]
    let excess = placed.filter((listed) => listed.kind === 'mine').length - MY_BUILDS_MAX
    const dropped = new Set<string>()
    for (let i = placed.length - 1; i >= 0 && excess > 0; i--) {
        const { key, kind } = placed[i]
        if (kind !== 'mine' || key === selectedKey) continue
        dropped.add(key)
        excess--
    }
    return placed.filter((listed) => !dropped.has(listed.key))
}

export function withLoadedEntry(list: readonly LibraryEntry[], entry: LibraryEntry): LibraryEntry[] {
    if (!list.some((listed) => listed.key === entry.key)) return [...list, entry]
    return list.map((listed) => {
        if (listed.key !== entry.key) return listed
        return listed.kind === 'mine' ? { ...listed, name: entry.name, loaded: entry.loaded } : entry
    })
}

export function withRenamedEntry(list: readonly LibraryEntry[], id: string, name: string, revision: number): LibraryEntry[] {
    const key = entryKey.named(id)
    return list.map((entry) => (entry.key !== key ? entry : { ...entry, name, loaded: entry.loaded === null ? null : { ...entry.loaded, revision } }))
}

export function entryLabel(entry: LibraryEntry, edited: boolean): string {
    const shared = entry.kind === 'shared' || (entry.kind === 'set' && entry.shared === true)
    const base = shared ? `${entry.name} (shared)` : entry.kind === 'link' ? `${entry.name} (${entry.id})` : entry.name
    return edited ? `${base}${EDITED_SUFFIX}` : base
}

export function isEdited(entry: LibraryEntry | undefined, live: { text: string; duration: string }): boolean {
    const loaded = entry?.loaded
    if (loaded === undefined || loaded === null) return false
    return live.text !== loaded.text || (loaded.duration !== null && live.duration !== loaded.duration)
}

export function copyName(name: string): string {
    const base = name.endsWith(EDITED_SUFFIX) ? name.slice(0, -EDITED_SUFFIX.length) : name
    return `${base.slice(0, SAVED_NAME_MAX_CHARS - COPY_SUFFIX.length)}${COPY_SUFFIX}`
}

// The entry whose loaded text is `text`, preferring the selected one when several share it.
function entryWithText(entries: readonly LibraryEntry[], text: string, selectedKey: string): LibraryEntry | undefined {
    const selected = entries.find((entry) => entry.key === selectedKey)
    return selected?.loaded?.text === text ? selected : entries.find((entry) => entry.loaded?.text === text)
}

export function runName(entries: readonly LibraryEntry[], text: string, selectedKey: string): string {
    const same = entryWithText(entries, text, selectedKey)
    if (same !== undefined) return same.name
    const selected = entries.find((entry) => entry.key === selectedKey)
    return selected === undefined ? CUSTOM_BUILD_NAME : `${selected.name}${EDITED_SUFFIX}`
}
