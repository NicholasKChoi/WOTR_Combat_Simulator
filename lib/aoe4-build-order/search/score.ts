// The score and constraints of one build-search candidate.
import { formatMinSec } from '../format-time';
import { RESOURCE_KINDS } from '../model';
import type { ResourceKind, SimulationResult, StepWait } from '../model';
import type { SearchTemplate } from './template';

/** Why a candidate lost: no result or no sample in the float window, an age reached late or never, or a step stalled at the end of the run. */
export type CandidateRejection =
  | { kind: 'invalid'; reason: string }
  | { kind: 'age'; age: number; reachedAt: number | null; deadline: number }
  | { kind: 'stall'; step: number; waitingOn: StepWait | null; armedAt: number };

/** Every term of a candidate's score; `score` is null when the candidate is rejected, and the terms are kept either way. */
export interface ScoreBreakdown {
  score: number | null;
  rejection: CandidateRejection | null;
  spendTerms: { at: number; spent: number }[];
  floatAverages: Record<ResourceKind, number>;
  floatPenalty: number;
  endFloat: Record<ResourceKind, number>;
  ages: { age: number; reachedAt: number | null }[];
}

function perResource(value: (resource: ResourceKind) => number): Record<ResourceKind, number> {
  return Object.fromEntries(RESOURCE_KINDS.map((resource) => [resource, value(resource)])) as Record<ResourceKind, number>;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function ageRejection(ages: ScoreBreakdown['ages'], template: SearchTemplate): CandidateRejection | null {
  for (const [index, { age, by }] of template.constraints.ages.entries()) {
    const { reachedAt } = ages[index];
    if (reachedAt === null || reachedAt > by) return { kind: 'age', age, reachedAt, deadline: by };
  }
  return null;
}

function stallRejection(result: SimulationResult, stallSeconds: number): CandidateRejection | null {
  const latest = result.durationSeconds - stallSeconds;
  for (const { step, status, armedAt, waitingOn } of result.steps) {
    if (status === 'waiting' && armedAt !== null && armedAt <= latest) return { kind: 'stall', step, waitingOn, armedAt };
  }
  return null;
}

/** Scores one simulation against the template's spend times, float window and constraints; times in seconds. */
export function scoreSearchResult(result: SimulationResult, template: SearchTemplate): ScoreBreakdown {
  const { category, times, floatWeight, floatFrom, floatTo } = template.score;
  const spent = result.spent[category];
  const spendTerms = times.map((at) => ({ at, spent: spent[result.times.findLastIndex((time) => time <= at)] }));
  const window = result.times.flatMap((time, index) => (time >= floatFrom && time <= floatTo ? [index] : []));
  const floatAverages = perResource((resource) => (window.length === 0 ? 0 : mean(window.map((index) => result.floating[resource][index]))));
  const floatPenalty = floatWeight * RESOURCE_KINDS.reduce((sum, resource) => sum + floatAverages[resource], 0);
  const ages = template.constraints.ages.map(({ age }) => ({ age, reachedAt: result.ages.find((reached) => reached.age === age)?.reachedAt ?? null }));
  const emptyWindow: CandidateRejection | null =
    window.length === 0 ? { kind: 'invalid', reason: `float window ${formatMinSec(floatFrom)} to ${formatMinSec(floatTo)} holds no sample` } : null;
  const rejection = emptyWindow ?? ageRejection(ages, template) ?? stallRejection(result, template.constraints.stallSeconds);
  return {
    score: rejection === null ? spendTerms.reduce((sum, term) => sum + term.spent, 0) - floatPenalty : null,
    rejection,
    spendTerms,
    floatAverages,
    floatPenalty,
    endFloat: perResource((resource) => result.floating[resource][result.times.length - 1]),
    ages,
  };
}

/** The breakdown of a candidate that has no result (its expansion failed or its text was rejected): rejected, every term 0, every age unreached. */
export function invalidBreakdown(template: SearchTemplate, reason: string): ScoreBreakdown {
  return {
    score: null,
    rejection: { kind: 'invalid', reason },
    spendTerms: template.score.times.map((at) => ({ at, spent: 0 })),
    floatAverages: perResource(() => 0),
    floatPenalty: 0,
    endFloat: perResource(() => 0),
    ages: template.constraints.ages.map(({ age }) => ({ age, reachedAt: null })),
  };
}
