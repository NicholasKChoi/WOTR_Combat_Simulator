import { CIV_IDS, CIV_NAMES, DEFAULT_CIV, type CivId } from '../../../lib/aoe4-build-order/model'
import { firstCivLine, textCiv } from '../../../lib/aoe4-build-order/parse-text'
import styles from './workbench.module.css'

export function civSelectState({ text, busy, setOpen }: { text: string; busy: boolean; setOpen: boolean }): { civ: CivId; disabled: boolean } {
    return { civ: textCiv(text), disabled: busy || setOpen }
}

// Drops every `civ:` line, rejected or misplaced ones included, so the result has at most one, and it is valid.
export function withCiv(text: string, civ: CivId): string {
    const lines = text.split('\n')
    for (let line = firstCivLine(lines.join('\n')); line !== undefined; line = firstCivLine(lines.join('\n'))) lines.splice(line - 1, 1)
    return civ === DEFAULT_CIV ? lines.join('\n') : [`civ: ${civ}`, ...lines].join('\n')
}

interface CivSelectProps {
    civ: CivId
    disabled: boolean
    onChange: (civ: CivId) => void
}

export function CivSelect({ civ, disabled, onChange }: CivSelectProps) {
    return (
        <div className={styles.runField}>
            <label htmlFor="civ-select">Civ</label>
            <select id="civ-select" data-testid="civ-select" className="form-select form-select-sm" style={{ width: '7.9rem', paddingInline: '0.4rem 1.4rem', fontSize: '0.75rem' }} value={civ} disabled={disabled} onChange={(e) => onChange(e.target.value as CivId)}>
                {CIV_IDS.map((id) => (
                    <option key={id} value={id}>
                        {CIV_NAMES[id]}
                    </option>
                ))}
            </select>
        </div>
    )
}
