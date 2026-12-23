import { describe, expect, it } from 'vitest';
import { holeScores } from './hole-scores';
import type { SearchCandidate } from './optimize';
import type { CandidateRejection } from './score';
import { templateOf } from './test-helpers';

const TEMPLATE = templateOf(['#search hole A 3,1,2', '#search hole B 10..11', 'start -> wood', '#repeat A + 0 * B', 'build house from wood then wood', '#end'].join('\n'));
const REJECTION: CandidateRejection = { kind: 'invalid', reason: 'no result' };

function candidate(point: Record<string, number>, score: number | null, rejection: CandidateRejection | null = null): SearchCandidate {
  return {
    index: 0,
    point,
    phase: 'sweep',
    improved: false,
    breakdown: { score, rejection, spendTerms: [], floatAverages: { food: 0, wood: 0, gold: 0, stone: 0 }, floatPenalty: 0, endFloat: { food: 0, wood: 0, gold: 0, stone: 0 }, ages: [] },
  };
}

const bestOf = (scores: ReturnType<typeof holeScores>, name: string) => scores.find((hole) => hole.name === name)?.values.map(({ value, best }) => [value, best]);

describe('holeScores', () => {
  it('ignores a rejected candidate: a value with only rejected candidates is null, one with an accepted candidate has its score', () => {
    const scores = holeScores(TEMPLATE, [candidate({ A: 1, B: 10 }, null, REJECTION), candidate({ A: 2, B: 10 }, 40), candidate({ A: 1, B: 11 }, 900, REJECTION)]);
    expect(bestOf(scores, 'A')).toStrictEqual([[3, null], [1, null], [2, 40]]);
    expect(bestOf(scores, 'B')).toStrictEqual([[10, 40], [11, null]]);
  });

  it('reports a never-evaluated value as null and keeps the template hole order and value order whatever order candidates arrive in', () => {
    const arrival = [candidate({ A: 2, B: 11 }, 5), candidate({ A: 3, B: 10 }, 7)];
    for (const candidates of [arrival, [...arrival].reverse()]) {
      const scores = holeScores(TEMPLATE, candidates);
      expect(scores.map(({ name }) => name)).toStrictEqual(['A', 'B']);
      expect(bestOf(scores, 'A')).toStrictEqual([[3, 7], [1, null], [2, 5]]);
      expect(bestOf(scores, 'B')).toStrictEqual([[10, 7], [11, 5]]);
    }
  });

  it('takes the highest score per value, not the latest, and reports equal top scores in two values each with its own number', () => {
    const scores = holeScores(TEMPLATE, [candidate({ A: 1, B: 10 }, 30), candidate({ A: 1, B: 11 }, 10), candidate({ A: 2, B: 10 }, 30), candidate({ A: 3, B: 10 }, 12)]);
    expect(bestOf(scores, 'A')).toStrictEqual([[3, 12], [1, 30], [2, 30]]);
    expect(bestOf(scores, 'B')).toStrictEqual([[10, 30], [11, 10]]);
  });

  it('returns every value null for no candidates', () => {
    expect(bestOf(holeScores(TEMPLATE, []), 'A')).toStrictEqual([[3, null], [1, null], [2, null]]);
  });
});
