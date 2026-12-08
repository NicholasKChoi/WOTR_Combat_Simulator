import cn from 'classnames'

import { memberLabel, type RunPosition } from './chart-rows'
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

export function SetMemberPicker({ members, active, disabled, onSwitch }: SetMemberPickerProps) {
    if (members === null) return null
    const activeMember = members.find(({ position }) => position === active)
    return (
        <div className={styles.runField}>
            <label htmlFor="set-member-select">Set member</label>
            <select
                id="set-member-select"
                data-testid="set-member-picker"
                className={cn('form-select', styles.memberSelect)}
                value={active}
                disabled={disabled}
                title={activeMember ? memberLabel(activeMember.position, activeMember.name) : undefined}
                onChange={(e) => onSwitch(Number(e.target.value) as RunPosition)}
            >
                {members.map(({ position, name }) => (
                    <option key={position} value={position} data-testid="set-member" data-position={position} disabled={name === null}>
                        {memberLabel(position, name)}
                    </option>
                ))}
            </select>
        </div>
    )
}
