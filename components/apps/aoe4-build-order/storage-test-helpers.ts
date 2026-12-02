export function fakeStorage(entries: Record<string, string> = {}): Storage & { keys(): string[] } {
    const map = new Map<string, string>(Object.entries(entries))
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
        removeItem: (key: string) => void map.delete(key),
        clear: () => map.clear(),
        key: (index: number) => [...map.keys()][index] ?? null,
        get length() {
            return map.size
        },
        keys: () => [...map.keys()],
    }
}

const blocked = (): never => {
    throw new Error('blocked')
}

export const throwingStorage: Storage = {
    getItem: blocked,
    setItem: blocked,
    removeItem: blocked,
    clear: blocked,
    key: blocked,
    get length(): number {
        return blocked()
    },
}

export function recorded(entries: Record<string, string> = {}, overrides: Partial<Storage> = {}): { storage: ReturnType<typeof fakeStorage>; calls: string[] } {
    const storage = fakeStorage(entries)
    const calls: string[] = []
    const { getItem, setItem, removeItem } = storage
    Object.assign(storage, {
        getItem: (key: string) => (calls.push(`get:${key}`), getItem(key)),
        setItem: (key: string, value: string) => (calls.push(`set:${key}`), setItem(key, value)),
        removeItem: (key: string) => (calls.push(`remove:${key}`), removeItem(key)),
        ...overrides,
    })
    return { storage, calls }
}

export const writesOf = (calls: readonly string[]): string[] => calls.filter((call) => !call.startsWith('get:'))
