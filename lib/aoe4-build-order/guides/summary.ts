// The numbers that say how close the simulator is to the guides. Browser-safe.
import type { CheckpointResult, GuideComparison } from './compare';

export interface GuideSummary {
  // The patch of the game data the guides ran on.
  patch: string;
  guides: number;
  holdoutGuides: number;
  // Enforced checkpoints only, as are the two counts below.
  checkpoints: number;
  withinDefault: number;
  withinException: number;
  // largestMissSeconds is null when a guide did not reach the age, and 0 when no guide has it.
  feudal: { guides: number; largestMissSeconds: number | null };
  castle: { guides: number; largestMissSeconds: number | null };
}

function ageMiss(comparisons: readonly GuideComparison[], age: 2 | 3): GuideSummary['feudal'] {
  const ofAge = ({ checkpoint }: CheckpointResult) => checkpoint.kind === 'age' && checkpoint.age === age;
  const results = comparisons.flatMap(({ checkpoints }) => checkpoints.filter(ofAge));
  const differences = results.flatMap(({ difference }) => difference ?? []);
  return {
    guides: comparisons.filter(({ checkpoints }) => checkpoints.some(ofAge)).length,
    largestMissSeconds: differences.length < results.length ? null : Math.max(0, ...differences.map(Math.abs)),
  };
}

/** Counts the guides' checkpoints by status and gives the largest Feudal and Castle miss. */
export function summarizeGuides(comparisons: readonly GuideComparison[], patch: string): GuideSummary {
  const statuses = comparisons.flatMap(({ checkpoints }) => checkpoints.map(({ status }) => status)).filter((status) => status !== 'reported');
  return {
    patch,
    guides: comparisons.length,
    holdoutGuides: comparisons.filter(({ guide }) => guide.role === 'holdout').length,
    checkpoints: statuses.length,
    withinDefault: statuses.filter((status) => status === 'within-default').length,
    withinException: statuses.filter((status) => status === 'within-exception').length,
    feudal: ageMiss(comparisons, 2),
    castle: ageMiss(comparisons, 3),
  };
}
