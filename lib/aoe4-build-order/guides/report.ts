// The text `npm run guide-check` prints. Browser-safe.
import { formatMinSec } from '../format-time';
import { UNITS } from './compare';
import type { CheckpointResult, GuideComparison } from './compare';
import type { CheckpointKind } from './guide-schema';

type Unit = (typeof UNITS)[CheckpointKind];

// Seconds read as m:ss; villagers and banked amounts as numbers with at most one decimal.
function amount(value: number, unit: Unit): string {
  return unit === 'seconds' ? formatMinSec(value) : String(Math.round(value * 10) / 10);
}

function signed(value: number, unit: Unit): string {
  const size = amount(Math.abs(value), unit);
  if (size === amount(0, unit)) return size;
  return `${value > 0 ? '+' : '-'}${size}`;
}

const label = ({ guide }: GuideComparison) => `${guide.slug} (${guide.role})`;

function checkpointLine({ checkpoint, guideValue, simValue, difference, status }: CheckpointResult): string {
  const unit = UNITS[checkpoint.kind];
  // A time checkpoint's guide value is already its time.
  const when = unit === 'seconds' ? '' : ` at ${formatMinSec(checkpoint.at)}`;
  const measured = simValue === null ? 'not reached' : `simulated ${amount(simValue, unit)}, difference ${signed(difference!, unit)}`;
  return `  ${checkpoint.id}${when}: guide ${amount(guideValue, unit)}, ${measured}, ${status}`;
}

function meanDifference(results: readonly CheckpointResult[], unit: Unit): string {
  const differences = results.flatMap(({ checkpoint, difference }) => (UNITS[checkpoint.kind] === unit && difference !== null ? [difference] : []));
  return differences.length === 0 ? 'none' : signed(differences.reduce((sum, difference) => sum + difference, 0) / differences.length, unit);
}

// For enforced checkpoints only: one not reached is outside, so the three counts add up to the total.
function tally(enforced: readonly CheckpointResult[]): string {
  const count = (...statuses: CheckpointResult['status'][]) => enforced.filter(({ status }) => statuses.includes(status)).length;
  return `count ${enforced.length}, within default ${count('within-default')}, within exception ${count('within-exception')}, outside ${count('outside', 'not-reached')}`;
}

function guideSummaryLine(comparison: GuideComparison): string {
  const enforced = comparison.checkpoints.filter(({ status }) => status !== 'reported');
  return `${label(comparison)}: ${tally(enforced)}, mean time difference ${meanDifference(enforced, 'seconds')}, mean villager difference ${meanDifference(enforced, 'villagers')}`;
}

function kindLines(results: readonly CheckpointResult[]): string[] {
  return (Object.keys(UNITS) as CheckpointKind[]).flatMap((kind) => {
    const ofKind = results.filter(({ checkpoint }) => checkpoint.kind === kind);
    if (ofKind.length === 0) return [];
    const counts = UNITS[kind] === null ? `count ${ofKind.length}` : tally(ofKind);
    return [`${kind}: ${counts}, mean difference ${meanDifference(ofKind, UNITS[kind])}`];
  });
}

/** Each guide's checkpoints in time order and its problems, then one line per guide and one per checkpoint kind present. */
export function reportLines(comparisons: readonly GuideComparison[]): string[] {
  const guides = comparisons.flatMap((comparison) => [
    label(comparison),
    ...comparison.checkpoints.toSorted((a, b) => a.checkpoint.at - b.checkpoint.at).map(checkpointLine),
    ...comparison.problems.map((problem) => `  problem: ${problem}`),
    '',
  ]);
  return [...guides, 'By guide', ...comparisons.map(guideSummaryLine), '', 'By kind', ...kindLines(comparisons.flatMap(({ checkpoints }) => checkpoints))];
}
