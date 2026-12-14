import type { LibraryEntry } from './build-library'
import type { OpenMember } from './set-open'

export interface PatchedSave {
    label: string
    dataPatch?: string
}

export interface OpenSetPatch {
    name: string
    dataPatch?: string
    members: readonly OpenMember[]
}

/** The saves whose recorded patch differs from current, in input order. A save with no dataPatch is never included. */
export function olderPatchSaves(current: string, saves: readonly PatchedSave[]): PatchedSave[] {
    return saves.filter((save) => save.dataPatch !== undefined && save.dataPatch !== current)
}

/**
 * The saves the page has open: the open set, then each loaded member in member order, else the selected entry.
 * `members` are the members as `currentMember` returns them, so a re-saved member shows its new patch.
 */
export function openedSaves(selected: LibraryEntry | undefined, set: OpenSetPatch | null): PatchedSave[] {
    if (set === null) return selected === undefined ? [] : [{ label: selected.name, dataPatch: selected.loaded?.dataPatch }]
    const members = set.members.flatMap((member) => ('entry' in member ? [{ label: member.entry.name, dataPatch: member.entry.loaded.dataPatch }] : []))
    return [{ label: set.name, dataPatch: set.dataPatch }, ...members]
}
