import { isAgeUpTech } from './effects';
import { RESOURCE_TOLERANCE } from './engine-common';
import type { Resources } from './engine-common';
import { isLandmark } from './landmarks';
import { AGE_NAMES, RESOURCE_KINDS } from './model';
import type { BreakdownReason, NodeRef, ResourceKind, StepWaitDetail } from './model';
import type { EngineState } from './simulate';

type Named = { baseId: string; name: string };
type Age = 2 | 3 | 4;

function named(state: Pick<EngineState, 'data'>, baseId: string): Named {
  return { baseId, name: state.data.byBaseId.get(baseId)?.[0]?.name ?? baseId };
}

type Advancing = Named & { completesAt: number };

function landmarksUnderConstruction(state: EngineState): Advancing[] {
  return state.constructing
    .filter((item) => {
      const entry = state.data.byBaseId.get(item.baseId)?.[0];
      return entry !== undefined && isLandmark(entry) && entry.age === state.age;
    })
    .map((item) => ({ ...named(state, item.baseId), completesAt: item.completesAt }));
}

function ageUpTechsInResearch(state: EngineState): Advancing[] {
  const items: Advancing[] = [];
  for (const list of state.instances.values()) {
    for (const instance of list) {
      const entry = instance.paid[0]?.entry;
      if (instance.busyUntil !== null && entry !== undefined && isAgeUpTech(entry) && entry.age === state.age) {
        items.push({ baseId: entry.baseId, name: entry.name, completesAt: instance.busyUntil });
      }
    }
  }
  return items;
}

// Earliest completesAt first, ties by baseId in code-unit order.
function nextLandmark(state: EngineState): Named | null {
  let picked: Advancing | undefined;
  for (const item of [...landmarksUnderConstruction(state), ...ageUpTechsInResearch(state)]) {
    if (!picked || item.completesAt < picked.completesAt || (item.completesAt === picked.completesAt && item.baseId < picked.baseId)) {
      picked = item;
    }
  }
  return picked ? { baseId: picked.baseId, name: picked.name } : null;
}

/**
 * A wait for an age; only when the age is the next one, names what advances it first: a landmark of the current age
 * under construction or an age-up tech of the current age in research, whichever completes first (Outputs).
 */
export function ageWait(state: EngineState, age: number): StepWaitDetail {
  return { kind: 'age', age: age as Age, landmark: age === state.age + 1 ? nextLandmark(state) : null };
}

/** A wait for a building with no instance, or for instance `instance` of it (Outputs). */
export function buildingWait(state: EngineState, baseIds: readonly string[], instance: number | null): StepWaitDetail {
  return { kind: 'building', buildings: baseIds.map((baseId) => named(state, baseId)), instance };
}

/** A wait for a built instance to be free; `every` when a produce waits for all of its several targets (Outputs). */
export function busyWait(state: EngineState, baseIds: readonly string[], instance: number | null, every: boolean): StepWaitDetail {
  return { kind: 'building-busy', buildings: baseIds.map((baseId) => named(state, baseId)), instance, every };
}

/** A wait for a tech that must be researched before the step's tech (Outputs). */
export function techWait(state: EngineState, baseId: string): StepWaitDetail {
  return { kind: 'research', tech: named(state, baseId) };
}

/** A wait on the resources the bank lacks for a need, each rounded up to a whole number (Outputs). */
export function resourceWait(state: EngineState, need: Readonly<Resources>): StepWaitDetail {
  const short: Partial<Record<ResourceKind, number>> = {};
  for (const kind of RESOURCE_KINDS) {
    const missing = Math.ceil(need[kind] - state.resources[kind] - RESOURCE_TOLERANCE);
    if (missing > 0) {
      short[kind] = missing;
    }
  }
  return { kind: 'resources', short };
}

/** A wait for villagers at a node (Outputs). */
export function villagerWait(node: NodeRef, needed: number, available: number): StepWaitDetail {
  return { kind: 'villagers', node, needed, available };
}

/** A wait for population space, with the population used and the supply now (Outputs). */
export function populationWait(state: EngineState, needed: number): StepWaitDetail {
  return { kind: 'population', needed, used: state.population, supply: state.supply };
}

/** The waitBreakdown reason a detail's seconds count under (Outputs). */
export function waitReasonOf(detail: StepWaitDetail): BreakdownReason {
  switch (detail.kind) {
    case 'age':
    case 'building':
    case 'building-busy':
    case 'research':
      return 'prerequisite';
    default:
      return detail.kind;
  }
}

/** The key two details share when they wait for the same target; a step's waitDetails has one entry per key (Outputs). */
export function waitTargetKey(detail: StepWaitDetail): string {
  switch (detail.kind) {
    case 'age':
      return `age:${detail.age}`;
    case 'building':
      return `building:${detail.buildings.map((b) => b.baseId).join(',')}#${detail.instance ?? ''}`;
    case 'building-busy':
      return `busy:${detail.buildings.map((b) => b.baseId).join(',')}#${detail.instance ?? ''}`;
    case 'research':
      return `research:${detail.tech.baseId}`;
    default:
      return detail.kind;
  }
}

function withArticle(name: string): string {
  if (name.startsWith('The ')) {
    return name;
  }
  return /^[AEIOU]/.test(name) ? `an ${name}` : `a ${name}`;
}

// `x`, `x and y`, `x, y and z`.
function joinAnd(parts: readonly string[]): string {
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

function busyText(buildings: readonly Named[], instance: number | null, every: boolean): string {
  if (every) {
    return `every ${buildings[0].name} to be free`;
  }
  if (instance !== null) {
    return `${buildings[0].name} ${instance} to be free`;
  }
  return buildings.map((b) => `a free ${b.name.replace(/^The /, '')}`).join(' or ');
}

/** The words that say what a detail waits for, such as `Castle Age (King's Palace)` or `50 gold and 20 wood` (Outputs). */
export function waitDetailText(detail: StepWaitDetail): string {
  switch (detail.kind) {
    case 'age': {
      const age = `${AGE_NAMES[detail.age]} Age`;
      return detail.landmark === null ? age : `${age} (${detail.landmark.name})`;
    }
    case 'building':
      return detail.instance === null ? detail.buildings.map((b) => withArticle(b.name)).join(' or ') : `${detail.buildings[0].name} ${detail.instance}`;
    case 'building-busy':
      return busyText(detail.buildings, detail.instance, detail.every);
    case 'research':
      return detail.tech.name;
    case 'resources':
      return joinAnd(RESOURCE_KINDS.filter((kind) => detail.short[kind] !== undefined).map((kind) => `${detail.short[kind]} ${kind}`));
    case 'villagers': {
      const more = detail.needed - detail.available;
      return `${more} more ${more === 1 ? 'villager' : 'villagers'} at ${detail.node}`;
    }
    case 'population':
      return `${detail.needed} population space (${detail.used}/${detail.supply} used)`;
  }
}
