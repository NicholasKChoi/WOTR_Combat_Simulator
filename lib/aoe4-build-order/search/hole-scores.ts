// The best accepted score per hole value over the candidates a search evaluated. Browser-safe.
import type { SearchCandidate } from './optimize';
import type { SearchTemplate } from './template';

export type HoleScores = { name: string; values: { value: number; best: number | null }[] }[];

/** One entry per template hole, in hole order, each with its values in value order; `best` is null when no accepted candidate holds that value. */
export function holeScores(template: SearchTemplate, candidates: readonly SearchCandidate[]): HoleScores {
  return template.holes.map(({ name, values }) => {
    const best = new Map<number, number>();
    for (const { point, breakdown } of candidates) {
      const score = breakdown.score;
      if (breakdown.rejection !== null || score === null) continue;
      const held = best.get(point[name]);
      if (held === undefined || score > held) best.set(point[name], score);
    }
    return { name, values: values.map((value) => ({ value, best: best.get(value) ?? null })) };
  });
}
