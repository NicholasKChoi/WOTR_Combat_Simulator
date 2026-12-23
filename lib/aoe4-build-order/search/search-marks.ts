// Which output lines of a searched build a hole drives, for the marks the text view shows after Apply. Browser-safe.
import { holeUses } from './template';
import type { SearchPoint } from './template';

/** The holes behind one output line, in hole-name order; `values` is the hole row's values text as searched. */
export interface SearchLineMark {
  uses: { name: string; value: number; values: string }[];
}

interface MarkInput {
  body: string;
  formLines: number;
  lineMap: readonly number[];
  point: SearchPoint;
  holes: readonly { name: string; values: string }[];
}

/** For each body line, the lines of the `#if` and `#repeat` blocks open around it. */
function enclosingBlocks(body: string): number[][] {
  const open: number[] = [];
  return body.split('\n').map((raw, index) => {
    const head = raw.trim().split(/\s+/)[0];
    const enclosing = [...open];
    if (head === '#if' || head === '#repeat') open.push(index + 1);
    else if (head === '#end') open.pop();
    return enclosing;
  });
}

/** One entry per output line: the holes its body line uses plus the holes of every enclosing block, or null for a line with none. */
export function searchLineMarks(input: MarkInput): (SearchLineMark | null)[] {
  const rows = new Map<string, string>();
  for (const hole of input.holes) {
    const name = hole.name.trim();
    if (!rows.has(name)) rows.set(name, hole.values);
  }
  const namesAt = new Map<number, Set<string>>();
  for (const [name, { lines }] of holeUses(input.body)) {
    if (!rows.has(name)) continue;
    for (const line of lines) namesAt.set(line, (namesAt.get(line) ?? new Set()).add(name));
  }
  const blocks = enclosingBlocks(input.body);
  return input.lineMap.map((templateLine) => {
    const line = templateLine - input.formLines;
    if (!Number.isInteger(line) || line < 1 || line > blocks.length) return null;
    const names = new Set<string>();
    for (const at of [line, ...blocks[line - 1]]) for (const name of namesAt.get(at) ?? []) names.add(name);
    if (names.size === 0) return null;
    return {
      uses: [...names].sort().map((name) => ({ name, value: input.point[name], values: rows.get(name) as string })),
    };
  });
}
