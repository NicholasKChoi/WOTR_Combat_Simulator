import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { SearchLineMark } from '../../../lib/aoe4-build-order/search/search-marks'
import { BuildTextEditor } from './build-text-editor'
import type { BuildAnnotations } from './step-annotations'

const TEXT = 'start -> sheep\nat 5 vils rally capital-town-center -> gold\nplain'
const MARK: SearchLineMark = { uses: [{ name: 'N', value: 5, values: '1..8' }] }

function editor(annotations: BuildAnnotations | null, searchMarks: readonly (SearchLineMark | null)[] | null): string {
    return renderToStaticMarkup(
        createElement(BuildTextEditor, {
            text: TEXT,
            onChange: () => {},
            errorLines: [],
            annotations,
            searchMarks,
            lines: { steps: [1, 2] },
            activeStep: null,
            onActiveStepChange: () => {},
            labelledBy: 'heading',
        }),
    )
}

const markedLines = (markup: string) => [...markup.matchAll(/data-testid="build-order-line-mark" data-line="(\d+)"/g)].map((match) => Number(match[1]))

describe('BuildTextEditor annotation column', () => {
    it('renders no column without annotations and marks', () => {
        expect(editor(null, null)).not.toContain('build-order-annotations')
    })

    it('renders the column for annotations alone, with a cell per text line and no mark', () => {
        const markup = editor({ stale: false, steps: [] }, null)
        expect(markup).toContain('build-order-annotations')
        expect(markup.match(/data-testid="build-order-line-annotation"/g)).toHaveLength(3)
        expect(markedLines(markup)).toStrictEqual([])
    })

    it('renders the column for marks alone, with a mark cell on exactly the marked lines', () => {
        const markup = editor(null, [null, MARK, null])
        expect(markup).toContain('build-order-annotations')
        expect(markup.match(/data-testid="build-order-line-annotation"/g)).toHaveLength(3)
        expect(markedLines(markup)).toStrictEqual([2])
    })
})
