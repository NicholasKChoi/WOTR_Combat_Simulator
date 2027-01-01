import { civCatalog } from '../civ-catalog';
import type { GameData } from '../data';
import { VILLAGER_ID } from '../engine-common';
import { CIV_NAMES } from '../model';
import type { BuildOrderIssue, BuildStep, SimulationResult, StepTiming } from '../model';
import { repeatCount } from '../repeat';
import { SIM_INPUT_BOUNDS, buildOrderCatalog, checkBuildOrder, entriesOf, resolveSimInputs } from '../schema';
import { simulateBuildOrder } from '../simulate';
import type { Checkpoint, CheckpointKind, Guide } from './guide-schema';

/** How far a checkpoint may miss, up to and including the guide's Feudal time and after it. */
export const DEFAULT_TOLERANCES = { upToFeudal: { seconds: 15, villagers: 1 }, afterFeudal: { seconds: 30, villagers: 2 } } as const;

/** One checkpoint measured in the simulation. */
export interface CheckpointResult {
  checkpoint: Checkpoint;
  guideValue: number;
  // null: not reached by the end of the run.
  simValue: number | null;
  // simValue - guideValue: positive is later or more.
  difference: number | null;
  // The exception's value when the checkpoint has one, else the default; null for banked, which has no limit.
  tolerance: number | null;
  status: 'within-default' | 'within-exception' | 'outside' | 'not-reached' | 'reported';
}

/** A guide's run, its checkpoints measured, and what is wrong with the guide itself. */
export interface GuideComparison {
  guide: Guide;
  result: SimulationResult;
  checkpoints: CheckpointResult[];
  problems: string[];
}

// Simulated seconds kept running after the last checkpoint, so a late one is still measured.
const MARGIN_SECONDS = 300;

const UNITS: Record<CheckpointKind, 'seconds' | 'villagers' | null> = {
  age: 'seconds',
  building: 'seconds',
  tech: 'seconds',
  unit: 'seconds',
  villagers: 'villagers',
  gatherers: 'villagers',
  banked: null,
};

/** The default limit of a checkpoint in its own unit, seconds or villagers; null for banked. */
export function defaultTolerance(guide: Guide, checkpoint: Checkpoint): number | null {
  const unit = UNITS[checkpoint.kind];
  if (unit === null) return null;
  const feudal = guide.checkpoints.find((other) => other.kind === 'age' && other.age === 2)!;
  return DEFAULT_TOLERANCES[checkpoint.at <= feudal.at ? 'upToFeudal' : 'afterFeudal'][unit];
}

// Whether a step makes the building, tech or unit a checkpoint names.
function makes(step: BuildStep, checkpoint: Checkpoint): boolean {
  switch (checkpoint.kind) {
    case 'building':
      return step.action === 'build' && step.building === checkpoint.building;
    case 'tech':
      return step.action === 'research' && step.tech === checkpoint.tech;
    case 'unit':
      return step.action === 'produce' && step.unit === checkpoint.unit;
    default:
      return false;
  }
}

// result.steps has every repeat written out, so a timing's build step is at its source, not at its own index.
function timingsOf(guide: Guide, result: SimulationResult, matches: (step: BuildStep) => boolean): StepTiming[] {
  return result.steps.filter((timing) => matches(guide.build.steps[timing.source]));
}

function eventTimes(guide: Guide, result: SimulationResult, checkpoint: Extract<Checkpoint, { kind: 'building' | 'tech' }>): number[] {
  const field = checkpoint.event === 'started' ? 'startedAt' : 'completedAt';
  return timingsOf(guide, result, (step) => makes(step, checkpoint))
    .flatMap((timing) => timing[field] ?? [])
    .sort((a, b) => a - b);
}

// Units produced at each sample, summed over the unit's tiers.
function producedCounts(result: SimulationResult, baseId: string): number[] {
  const tiers = result.unitsProduced.filter((series) => series.baseId === baseId);
  return result.times.map((_, i) => tiers.reduce((sum, { counts }) => sum + counts[i], 0));
}

function measure(guide: Guide, result: SimulationResult, startVillagers: number, checkpoint: Checkpoint): { guideValue: number; simValue: number | null } {
  const sample = result.times.findLastIndex((time) => time <= checkpoint.at);
  const atTime = (seconds: number | undefined) => ({ guideValue: checkpoint.at, simValue: seconds === undefined ? null : Math.round(seconds) });
  switch (checkpoint.kind) {
    case 'age':
      return atTime(result.ages.find(({ age }) => age === checkpoint.age)?.reachedAt);
    case 'building':
      return atTime(eventTimes(guide, result, checkpoint)[(checkpoint.instance ?? 1) - 1]);
    case 'tech':
      return atTime(eventTimes(guide, result, checkpoint)[0]);
    case 'unit': {
      const counts = producedCounts(result, checkpoint.unit);
      return atTime(result.times.find((_, i) => counts[i] >= checkpoint.count));
    }
    case 'villagers':
      return { guideValue: checkpoint.count, simValue: startVillagers + producedCounts(result, VILLAGER_ID)[sample] };
    case 'gatherers':
      return { guideValue: checkpoint.count, simValue: result.gatherers[checkpoint.resource][sample] };
    case 'banked':
      return { guideValue: checkpoint.amount, simValue: result.floating[checkpoint.resource][sample] };
  }
}

function checkpointResult(guide: Guide, result: SimulationResult, startVillagers: number, checkpoint: Checkpoint): CheckpointResult {
  const { guideValue, simValue } = measure(guide, result, startVillagers, checkpoint);
  const limit = defaultTolerance(guide, checkpoint);
  const exception = checkpoint.kind === 'banked' ? undefined : checkpoint.tolerance?.value;
  const measured = { checkpoint, guideValue, simValue, tolerance: exception ?? limit };
  if (simValue === null) return { ...measured, difference: null, status: 'not-reached' };
  const difference = simValue - guideValue;
  const miss = Math.abs(difference);
  if (limit === null) return { ...measured, difference, status: 'reported' };
  if (miss <= limit) return { ...measured, difference, status: 'within-default' };
  return { ...measured, difference, status: exception !== undefined && miss <= exception ? 'within-exception' : 'outside' };
}

const line = (checkpoint: Checkpoint, text: string) => `checkpoint "${checkpoint.id}": ${text}`;

// The timings of the steps that bring a checkpoint about. For an age it is the one step whose completion is the age-up.
function causesOf(guide: Guide, result: SimulationResult, checkpoint: Checkpoint): StepTiming[] {
  if (checkpoint.kind !== 'age') return timingsOf(guide, result, (step) => makes(step, checkpoint));
  const { landmarks, ageUpTechs } = civCatalog(result.civ);
  const reachedAt = result.ages.find(({ age }) => age === checkpoint.age)?.reachedAt;
  const agesUp = (step: BuildStep) =>
    (step.action === 'build' && landmarks.includes(step.building)) || (step.action === 'research' && ageUpTechs.includes(step.tech));
  return reachedAt === undefined ? [] : timingsOf(guide, result, agesUp).filter(({ completedAt }) => completedAt === reachedAt);
}

/**
 * Where a clock time of the guide could set a simulated time it is compared with, one line per case naming the
 * checkpoint: a `time` trigger at a checkpoint's own time, a `time` trigger on a step that causes a checkpoint, or such
 * a step starting no later than a `time` trigger before it in the list. Empty when the comparison is evidence.
 */
export function circularityProblems(guide: Guide, result: SimulationResult): string[] {
  const clocks = guide.build.steps.flatMap(({ trigger }, index) => (trigger?.kind === 'time' ? [{ index, seconds: trigger.seconds }] : []));
  const problems = guide.checkpoints.flatMap((checkpoint) => [
    ...clocks
      .filter(({ seconds }) => seconds === checkpoint.at)
      .map(({ index, seconds }) => line(checkpoint, `step ${index + 1} has a time trigger at its time, ${seconds} s`)),
    ...causesOf(guide, result, checkpoint).flatMap(({ source, startedAt }) => [
      ...clocks.filter(({ index }) => index === source).map(() => line(checkpoint, `step ${source + 1}, which causes it, has a time trigger`)),
      ...clocks
        .filter(({ index, seconds }) => index < source && startedAt !== null && startedAt <= seconds)
        .map(({ index, seconds }) => line(checkpoint, `step ${source + 1}, which causes it, starts no later than the ${seconds} s trigger of step ${index + 1}`)),
    ]),
  ]);
  // Copies of one repeated step give the same line.
  return [...new Set(problems)];
}

// What a checkpoint names that the civ lacks, or that the build makes too few times to reach it.
function missingProblem(guide: Guide, data: GameData, checkpoint: Checkpoint): string | null {
  if (checkpoint.kind !== 'building' && checkpoint.kind !== 'tech' && checkpoint.kind !== 'unit') return null;
  const { kind } = checkpoint;
  const id = checkpoint.kind === 'building' ? checkpoint.building : checkpoint.kind === 'tech' ? checkpoint.tech : checkpoint.unit;
  if (entriesOf(data, id, kind).length === 0) return line(checkpoint, `${CIV_NAMES[data.civ]} has no ${kind} "${id}"`);
  const copies = guide.build.steps.reduce((sum, step) => (makes(step, checkpoint) ? sum + repeatCount(step) : sum), 0);
  if (copies === 0) return line(checkpoint, `no step of the build makes ${kind} "${id}"`);
  const wanted = checkpoint.kind === 'building' ? (checkpoint.instance ?? 1) : 1;
  return copies < wanted ? line(checkpoint, `the build makes ${copies} of ${kind} "${id}", fewer than instance ${wanted}`) : null;
}

function unneededException({ checkpoint, status }: CheckpointResult): string | null {
  const excepted = checkpoint.kind !== 'banked' && checkpoint.tolerance !== undefined;
  return excepted && status === 'within-default' ? line(checkpoint, 'has a tolerance exception, but its miss is within the default') : null;
}

function invalidGuide(guide: Guide, issues: readonly BuildOrderIssue[]): Error {
  return new Error(`guide "${guide.slug}": ${issues.map(({ message }) => message).join('; ')}`);
}

/** Runs a guide's build on its civ's data and measures every checkpoint; throws when the build or an input fails its check. */
export function compareGuide(guide: Guide, data: GameData): GuideComparison {
  const catalog = buildOrderCatalog(data);
  const build = checkBuildOrder(guide.build, catalog);
  if (build.ok === false) throw invalidGuide(guide, build.issues);
  const { min, max } = SIM_INPUT_BOUNDS.durationSeconds;
  const lastAt = Math.max(...guide.checkpoints.map(({ at }) => at));
  const durationSeconds = Math.min(max, Math.max(min, lastAt + MARGIN_SECONDS));
  const resolved = resolveSimInputs({ ...guide.inputs, durationSeconds }, data);
  if (resolved.ok === false) throw invalidGuide(guide, resolved.issues);
  const result = simulateBuildOrder(build.order, data, resolved.inputs);
  const checkpoints = guide.checkpoints.map((checkpoint) => checkpointResult(guide, result, catalog.startVillagerTotal, checkpoint));
  const problems = [
    ...circularityProblems(guide, result),
    ...checkpoints.flatMap((measured) => unneededException(measured) ?? []),
    ...guide.checkpoints.flatMap((checkpoint) => missingProblem(guide, data, checkpoint) ?? []),
  ];
  return { guide, result, checkpoints, problems };
}
