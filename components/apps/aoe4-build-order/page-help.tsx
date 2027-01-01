import { useRef, type MouseEvent, type ReactNode } from 'react'
import cn from 'classnames'

import summary from '../../../data/aoe4-build-order/guides/summary.json'
import type { GuideSummary } from '../../../lib/aoe4-build-order/guides/summary'
import { wrapTab } from './dialog-tab-wrap'
import annotationStyles from './step-annotation.module.css'
import { StepKindLegend } from './step-annotation'
import styles from './page-help.module.css'

const TITLE = 'How this page works'
const ACCURACY: GuideSummary = summary

const missText = (seconds: number | null) => (seconds === null ? 'not reached' : `${seconds} s`)

function HelpSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section data-testid="help-section" aria-labelledby={id} className={styles.section}>
            <h3 id={id} className="h5">
                {title}
            </h3>
            {children}
        </section>
    )
}

function outsideRect(event: MouseEvent<HTMLElement>): boolean {
    const rect = event.currentTarget.getBoundingClientRect()
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
}

export function PageHelp() {
    const dialogRef = useRef<HTMLDialogElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)

    function open() {
        dialogRef.current?.showModal()
        if (contentRef.current !== null) contentRef.current.scrollTop = 0
    }

    return (
        <>
            <button type="button" data-testid="help-open" aria-haspopup="dialog" className="btn btn-outline-secondary btn-sm" onClick={open}>
                {TITLE}
            </button>
            <dialog
                ref={dialogRef}
                data-testid="help-modal"
                aria-labelledby="help-title"
                className={styles.dialog}
                onKeyDown={wrapTab}
                onClick={(event) => {
                    if (event.target === event.currentTarget && outsideRect(event)) event.currentTarget.close()
                }}
            >
                <button type="button" data-testid="help-close" className={cn('btn-close', styles.close)} aria-label="Close" onClick={() => dialogRef.current?.close()} />
                <h2 id="help-title" className="h4">
                    {TITLE}
                </h2>
                <div ref={contentRef} data-testid="help-content" className={styles.content} tabIndex={0}>
                    <HelpSection id="help-columns" title="The two columns and the run bar">
                        <p>
                            The run bar across the top picks a build, sets the run length in seconds and saves it. The page re-runs the simulation shortly after
                            you stop editing, so there is no run button; the run status at the end of the bar says whether the results are current. Below the bar,
                            the left column holds the build and the right column holds its results, and each scrolls on its own.
                        </p>
                    </HelpSection>
                    <HelpSection id="help-editors" title="The three editor views">
                        <p>
                            The Text view is the build as plain text, one step per line. After a run, a gutter beside the text shows each step line&apos;s kind
                            colour and its started and finished times; hover it, or put the caret on the line, for the time the step waited and what it waited
                            for. The Table view lists the same steps as rows you edit with controls, with a run cell at the start of each row.
                        </p>
                        <p>
                            The Search view tries many versions of the build: mark the numbers to vary as holes in its template, press Run, and it lists the
                            best builds found so far. Apply puts the best one in the editor, and Add to set saves it to My builds and adds it to the open set when that is a set you own with room, or else starts a new set with it.
                        </p>
                    </HelpSection>
                    <HelpSection id="help-kinds" title="Step kinds">
                        <p>The coloured edge of a run cell or gutter annotation tells the kind of step.</p>
                        <StepKindLegend />
                    </HelpSection>
                    <HelpSection id="help-tint" title="The yellow tint and what Blocked by lists">
                        <p>
                            <span data-testid="help-warn-tint" className={cn(annotationStyles.warn, styles.swatch)} /> A yellow run cell or annotation means the
                            step is still waiting, was never reached, or waited 60 s or longer. A skipped step is never yellow, however long it waited.
                        </p>
                        <p>
                            Blocked by lists each wait the step had, with its time. For a step that is still waiting, it ends with still waiting for and what the
                            step is waiting for. A step the run never reached shows not reached, followed by the cause. A step whose skip after time ran out before
                            it started shows skipped at, the time, and what it last waited on.
                        </p>
                    </HelpSection>
                    <HelpSection id="help-charts" title="Charts">
                        <p>
                            The Series list under each chart switches its lines on and off. A set draws the builds you open from it on the same chart: a dashed line
                            belongs to the second build and a dotted line to the third. The Markers list switches each kind of marker on and off for every chart at once.
                        </p>
                        <p>
                            The Units chart draws one unit line for each kind of unit. An upgrade dot on a unit line marks when an upgrade lands and names its tier beside
                            it: a filled upgrade dot belongs to the build you are editing, and a dashed or dotted ring belongs to another build of a set. It also draws the red vertical line described
                            below for the population cap.
                        </p>
                        <p>
                            The Population chart draws the population over time. Its red vertical line shows when the population cap was reached, the same line the Units chart draws, and the line is not a
                            marker, so the Markers list cannot switch it off. Every other build of a set that reached the cap gets its own dashed or dotted line, with its time on hover.
                        </p>
                        <p>
                            Drag across a chart to zoom to that stretch of the game, and Shift and drag to pan. While a chart is zoomed, Show earlier and Show later
                            pan it, and Reset zoom returns to the whole game. Each chart zooms on its own.
                        </p>
                        <p>
                            The Reorder chart handle moves a chart up or down with the mouse or the arrow keys. The Collapse chart caret hides a chart, and the
                            Expand chart caret shows it again.
                        </p>
                    </HelpSection>
                    <HelpSection id="help-compare" title="Compare builds">
                        <p>
                            The key results table lists the builds of a set side by side, one column each, and marks the best value in each row where two or more
                            builds have one. Without a set it lists the one build you are editing.
                        </p>
                    </HelpSection>
                    <HelpSection id="help-save" title="Save and links">
                        <p>
                            Save as copy stores the shown build under a name in My builds and gives a link you can copy and share. Save a new version replaces one
                            of your own saved builds, and Rename changes its name. Opening a link loads that build; choosing a template or one of My builds loads it in place.
                        </p>
                    </HelpSection>
                    <HelpSection id="help-accuracy" title="How close is this to a real game?">
                        <p>
                            The simulator is not checked against real games. It is compared with published build guides, at checkpoints: times and counts a guide
                            gives. The simulator runs on game data from patch {ACCURACY.patch}; the guides were written for various patches.
                        </p>
                        <p>
                            Guides counted: {ACCURACY.guides}. Checkpoints counted: {ACCURACY.checkpoints}. Checkpoints within the default limits:{' '}
                            {ACCURACY.withinDefault}. Checkpoints that needed an exception, a wider limit recorded with its reason: {ACCURACY.withinException}.
                        </p>
                        <p>
                            Largest Feudal miss: {missText(ACCURACY.feudal.largestMissSeconds)}. Largest Castle miss:{' '}
                            {missText(ACCURACY.castle.largestMissSeconds)}. A miss is how far the simulator&apos;s time is from a guide&apos;s, early or late.
                        </p>
                    </HelpSection>
                </div>
            </dialog>
        </>
    )
}
