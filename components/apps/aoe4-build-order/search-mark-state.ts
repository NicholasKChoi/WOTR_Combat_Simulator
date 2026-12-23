import type { SearchLineMark } from '../../../lib/aoe4-build-order/search/search-marks'

/** The marks of one applied or added build: `key` is the library entry they belong to and `text` the editor text their lines index. */
export interface PageSearchMarks {
    key: string
    text: string
    lines: (SearchLineMark | null)[]
}

/** The mark lines the editor shows: only while the selected entry is the marks' own and the editor text is the text they were made for. */
export function shownSearchMarks(marks: PageSearchMarks | null, selected: string, text: string): (SearchLineMark | null)[] | null {
    return marks !== null && marks.key === selected && marks.text === text ? marks.lines : null
}

/** What the page does with its marks after a render: `armed` becomes true once they have shown, and from then on any other entry or text drops them for good. Marks that never showed stay. */
export function settleSearchMarks(marks: PageSearchMarks | null, armed: boolean, selected: string, text: string): { marks: PageSearchMarks | null; armed: boolean } {
    if (marks === null) return { marks, armed: false }
    if (shownSearchMarks(marks, selected, text) !== null) return { marks, armed: true }
    return armed ? { marks: null, armed: false } : { marks, armed }
}
