// Orders at the request caps, shared by the unit and acceptance tests: the build whose paste text and saved record
// are the longest a valid order can have, and a costly build for the simulate time limits. No vitest import, so the
// Playwright specs can use it.
import { listBuilds } from './builds';
import { VILLAGER_ID } from './engine-common';
import type { BuildOrder, BuildStart, BuildStep, NodeRef } from './model';
import { formatBuildOrderText, formatBuildStep } from './parse-text';
import { SAVED_NAME_MAX_CHARS } from './saved-builds';
import { SIM_INPUT_BOUNDS, type BoundKey, type BuildOrderCatalog } from './schema';

type StepTrigger = Pick<BuildStep, 'trigger' | 'reaction'>;

/** The first item whose measure is largest. */
export function longest<T>(items: readonly T[], measure: (item: T) => number): T {
  return items.reduce((best, item) => (measure(item) > measure(best) ? item : best));
}

/** The in-bound integer with the most digits, which for a non-negative bound is its integer max. */
export function widestNumber(key: BoundKey): number {
  return Math.floor(SIM_INPUT_BOUNDS[key].max);
}

function triggerCandidates(catalog: BuildOrderCatalog): StepTrigger[] {
  return [
    { trigger: { kind: 'time', seconds: widestNumber('triggerSeconds') } },
    { trigger: { kind: 'villagers', count: widestNumber('triggerCount') } },
    ...catalog.finiteNodes.flatMap((node): StepTrigger[] => [{ trigger: { kind: 'depleted', node } }, { trigger: { kind: 'depleted', node }, reaction: true }]),
    ...catalog.resources.map((resource): StepTrigger => ({ trigger: { kind: 'bank', resource, atLeast: widestNumber('triggerAtLeast') } })),
  ];
}

// Each action with every optional field it may carry, except repeat, filled with the widest values.
function actionCandidates(catalog: BuildOrderCatalog): BuildStep[] {
  const node = longest(catalog.nodes, (ref) => ref.length);
  const instance = widestNumber('instance');
  const walkSeconds = widestNumber('walkSeconds');
  const produce = catalog.producers.flatMap((producer) =>
    catalog.unitsByProducer[producer].map((unit): BuildStep => {
      const step: BuildStep = { action: 'produce', producer, instance, unit, count: widestNumber('count') };
      return unit === VILLAGER_ID ? { ...step, rally: node, walkSeconds } : step;
    }),
  );
  const research = catalog.techs.flatMap((tech) => {
    const sites = Object.hasOwn(catalog.techSites, tech) ? catalog.techSites[tech] : [];
    return sites.length === 0 ? [{ action: 'research', tech } as BuildStep] : sites.map((at): BuildStep => ({ action: 'research', tech, at }));
  });
  return [
    ...produce,
    ...catalog.buildings.map((producer): BuildStep => ({ action: 'pause', producer, instance })),
    ...catalog.buildings.map((building): BuildStep => ({ action: 'build', building, builders: widestNumber('builders'), from: node, then: node, walkSeconds })),
    ...research,
    { action: 'move', count: widestNumber('count'), from: node, to: node, walkSeconds },
    ...catalog.villagerProducers.map((producer): BuildStep => ({ action: 'rally', producer, instance, to: node, walkSeconds })),
  ];
}

/**
 * The valid step with the longest paste line, over every trigger and every action with each catalog id, each with
 * skipAfterSeconds at its widest; a research step is left out because one tech can be researched only once, so it
 * cannot fill an order.
 */
export function worstCaseStep(catalog: BuildOrderCatalog): BuildStep {
  const actions = actionCandidates(catalog).filter((step) => step.action !== 'research');
  const skipAfterSeconds = widestNumber('skipAfterSeconds');
  const steps = triggerCandidates(catalog).flatMap((trigger) => actions.map((action): BuildStep => ({ ...trigger, ...action, skipAfterSeconds })));
  return longest(steps, (step) => formatBuildStep(step).length);
}

function startLine(start: BuildStart): number {
  return formatBuildOrderText({ civ: 'english', name: '', start, steps: [] }).length;
}

/** Every node ref with a start count summing to the civ's start total and a rally, the split whose start line is longest. */
export function worstCaseStart(catalog: BuildOrderCatalog): BuildStart {
  const total = catalog.startVillagerTotal;
  const nodes = catalog.nodes;
  const rally = longest(nodes, (ref) => ref.length);
  const split = (count: (index: number) => number): Partial<Record<NodeRef, number>> => Object.fromEntries(nodes.map((ref, index) => [ref, count(index)]));
  const candidates = [
    ...nodes.map((_, at) => split((index) => (index === at ? total : 0))),
    split((index) => Math.floor(total / nodes.length) + (index < total % nodes.length ? 1 : 0)),
  ];
  return { villagers: longest(candidates, (villagers) => startLine({ villagers, rally })), rally };
}

/** The order of steps.max written steps, each the worst-case step, after the worst-case start. */
export function worstCaseBuild(catalog: BuildOrderCatalog): BuildOrder {
  const step = worstCaseStep(catalog);
  return { civ: catalog.civ, name: 'Worst case', start: worstCaseStart(catalog), steps: Array.from({ length: SIM_INPUT_BOUNDS.steps.max }, () => ({ ...step })) };
}

const NAME_CHARACTERS = ['n', 'é', '€', '😀', '"', '\u0001'];

// Bytes one name character costs in the record's JSON, per UTF-16 unit that the name length counts.
const jsonBytesPerUnit = (character: string) => (new TextEncoder().encode(JSON.stringify(character)).length - 2) / character.length;

/** A name at its character cap whose record JSON takes the most bytes. */
export function widestName(): string {
  const character = longest(NAME_CHARACTERS, jsonBytesPerUnit);
  return character.repeat(SAVED_NAME_MAX_CHARS / character.length);
}

/** The save body of the worst-case build: the widest name at its cap, the longest duration and no source. */
export function worstCaseSaveBody(catalog: BuildOrderCatalog): { buildOrder: BuildOrder; durationSeconds: number } {
  return { buildOrder: { ...worstCaseBuild(catalog), name: widestName() }, durationSeconds: widestNumber('durationSeconds') };
}

const COSTLY_HEAD = listBuilds()[1];

// Repeated barracks to accumulate instances, production on them, a reaction on a node nobody gathers so it stays
// armed and unmet, and a house.
const COSTLY_BLOCK: readonly BuildStep[] = [
  { action: 'build', building: 'barracks', from: 'wood', then: 'wood', repeat: 3 },
  { action: 'produce', producer: 'barracks', unit: 'spearman' },
  { trigger: { kind: 'depleted', node: 'stone' }, reaction: true, action: 'move', count: 1, from: 'stone', to: 'wood' },
  { action: 'build', building: 'house', from: 'wood', then: 'wood' },
];

/**
 * A prebuilt English build followed by repeated blocks of repeated barracks, spearman production, never-met reactions
 * and houses, cut to the given number of steps after repeats.
 */
export function costlySimulateBuild(expandedSteps: number): BuildOrder {
  const steps: BuildStep[] = [];
  let count = 0;
  for (let index = 0; count < expandedSteps; index += 1) {
    const head = COSTLY_HEAD.steps.length;
    const step = index < head ? COSTLY_HEAD.steps[index] : COSTLY_BLOCK[(index - head) % COSTLY_BLOCK.length];
    const room = expandedSteps - count;
    const repeat = Math.min(step.repeat ?? 1, room);
    steps.push(step.repeat === undefined ? step : { ...step, repeat });
    count += repeat;
  }
  return { ...COSTLY_HEAD, name: `Costly ${expandedSteps}`, steps };
}
