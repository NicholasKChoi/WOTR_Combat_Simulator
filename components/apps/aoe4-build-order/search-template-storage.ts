export const SEARCH_TEMPLATE_STORAGE_KEY = 'aoe4-build-order.search-template'

export function readSearchTemplate(storage: Storage | null): string | null {
    try {
        // A missing storage makes the parse throw, and a missing entry parses as null, whose destructuring throws; both read as null below.
        const raw = storage?.getItem(SEARCH_TEMPLATE_STORAGE_KEY)
        const { version, text, savedAt } = JSON.parse(raw as string) as Record<string, unknown>
        return version === 1 && typeof text === 'string' && typeof savedAt === 'string' ? text : null
    } catch {
        return null
    }
}

export function writeSearchTemplate(storage: Storage | null, text: string, nowIso: string): void {
    try {
        storage?.setItem(SEARCH_TEMPLATE_STORAGE_KEY, JSON.stringify({ version: 1, text, savedAt: nowIso }))
    } catch {}
}
