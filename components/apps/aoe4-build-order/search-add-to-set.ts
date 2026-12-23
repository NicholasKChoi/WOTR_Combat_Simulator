import { BUILD_SET_MAX_MEMBERS } from '../../../lib/aoe4-build-order/build-sets'
import { SAVED_NAME_MAX_CHARS } from '../../../lib/aoe4-build-order/saved-builds'
import type { CivId } from '../../../lib/aoe4-build-order/model'
import type { BuildOrderCatalog } from '../../../lib/aoe4-build-order/schema'
import { formatBuildOrderText } from '../../../lib/aoe4-build-order/parse-text'
import { textToBuildOrder } from '../../../lib/aoe4-build-order/text-to-build'
import { catalogForText } from './auto-run'
import type { NamedSaveFailure } from './named-build-client'

export const NOT_SAVED_MESSAGE = 'The best build could not be saved.'
export const NOT_ADDED_MESSAGE = 'The best build was saved to My builds but not added to the set.'

export type AddToSetPlan = { kind: 'append'; members: string[] } | { kind: 'new-set'; picks: string[] }

export function bestBuildName(formName: string, selectedLabel: string): string {
    const trimmed = formName.trim()
    return (trimmed === '' ? `${selectedLabel} search best` : trimmed).slice(0, SAVED_NAME_MAX_CHARS)
}

// `owned`: this browser holds the set's edit secret and the server has not refused it.
export function addToSetPlan({ openSet, selectedId, newId }: { openSet: { ids: readonly string[]; owned: boolean } | null; selectedId: string | null; newId: string }): AddToSetPlan {
    if (openSet !== null && openSet.owned && openSet.ids.length < BUILD_SET_MAX_MEMBERS) return { kind: 'append', members: [...openSet.ids, newId] }
    return { kind: 'new-set', picks: selectedId === null ? [newId] : [selectedId, newId] }
}

export function bestBuildOrder(bestText: string, catalogs: Record<CivId, BuildOrderCatalog>) {
    return textToBuildOrder(bestText, catalogForText(catalogs, bestText))
}

/** True when a build saved from `bestText` loads back with exactly that text, since every load formats the stored order. */
export function bestRoundTrips(bestText: string, order: Parameters<typeof formatBuildOrderText>[0]): boolean {
    return formatBuildOrderText(order) === bestText
}

export function addToSetFailureMessage(failure: Pick<NamedSaveFailure, 'status' | 'message'>): string {
    return failure.status === 429 ? failure.message : NOT_SAVED_MESSAGE
}
