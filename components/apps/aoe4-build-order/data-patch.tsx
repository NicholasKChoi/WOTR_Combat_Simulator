import cn from 'classnames'

import { olderPatchSaves, type PatchedSave } from './patch-notice'
import styles from './workbench.module.css'

export function DataPatchLine({ dataPatch }: { dataPatch: string }) {
    return (
        <p data-testid="data-patch" className="text-muted small mb-2">
            {`Game data: patch ${dataPatch}`}
        </p>
    )
}

export function OlderPatchNotice({ current, saves }: { current: string; saves: readonly PatchedSave[] }) {
    const older = olderPatchSaves(current, saves)
    if (older.length === 0) return null
    return (
        <div data-testid="older-patch-notice" role="status" className={cn(styles.patchNotice, 'alert alert-info')}>
            <p className="mb-1">{`The results use game data patch ${current}. Saved on another patch:`}</p>
            <ul className="mb-0">
                {older.map((save, i) => (
                    <li key={i}>{`${save.label}: patch ${save.dataPatch}`}</li>
                ))}
            </ul>
        </div>
    )
}
