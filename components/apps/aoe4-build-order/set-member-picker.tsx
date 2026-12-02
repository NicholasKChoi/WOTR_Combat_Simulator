import cn from 'classnames'

import { RUN_STROKE_DASH, type RunPosition } from './chart-rows'
import styles from './workbench.module.css'

export interface PickerMember {
    position: RunPosition
    name: string | null
}

interface SetMemberPickerProps {
    members: readonly PickerMember[] | null
    active: RunPosition
    disabled: boolean
    onSwitch: (position: RunPosition) => void
}

function Swatch({ position }: { position: RunPosition }) {
    return (
        <svg className="me-1" width={24} height={6} aria-hidden="true" data-testid="set-member-swatch" data-dash={RUN_STROKE_DASH[position] ?? 'solid'}>
            <line x1={0} y1={3} x2={24} y2={3} stroke="currentColor" strokeWidth={2} strokeDasharray={RUN_STROKE_DASH[position]} />
        </svg>
    )
}

export function SetMemberPicker({ members, active, disabled, onSwitch }: SetMemberPickerProps) {
    if (members === null) return null
    return (
        <div className="btn-group btn-group-sm" role="group" aria-label="Set member" data-testid="set-member-picker">
            {members.map(({ position, name }) => {
                const pressed = position === active
                const label = name === null ? `${position}. unavailable` : `${position}. ${name}`
                return (
                    <button
                        key={position}
                        type="button"
                        data-testid="set-member"
                        data-position={position}
                        aria-pressed={pressed}
                        disabled={disabled || name === null}
                        title={label}
                        className={cn('btn btn-outline-secondary', pressed && 'active')}
                        onClick={() => onSwitch(position)}
                    >
                        <Swatch position={position} />
                        <span className={styles.memberName}>{label}</span>
                    </button>
                )
            })}
        </div>
    )
}
