import type { GameData, SnapshotEffect, SnapshotEntry } from './data';
import type { OverlayEffect, TechSupport } from './model';

/** The effect properties the engine interprets (Technologies). */
export const SUPPORTED_EFFECT_PROPERTIES: ReadonlySet<string> = new Set([
  'foodGatherRate',
  'woodGatherRate',
  'goldGatherRate',
  'stoneGatherRate',
  'farmGatherRate',
  'berryGatherRate',
  'berryCarryCapacity',
  'huntGatherRate',
  'carryCapacity',
  'huntCarryCapacity',
  'moveSpeed',
  'productionSpeed',
  'foodCost',
  'woodCost',
  'goldCost',
  'stoneCost',
]);

/** Combat and non-economy effect properties the engine ignores: a tech carrying them still costs resources and queue time (Technologies). */
export const IGNORED_EFFECT_PROPERTIES: ReadonlySet<string> = new Set([
  'areaOfEffect',
  'attackSpeed',
  'fireArmor',
  'healingRate',
  'hitpoints',
  'lineOfSight',
  'maxRange',
  'meleeArmor',
  'meleeAttack',
  'rangedArmor',
  'rangedAttack',
  'rangedResistance',
  'siegeAttack',
]);

const UNKNOWN_PROPERTY = 'unknown';
const AGE_UP_CLASS = 'age_up_upgrade';
const MODELED_EFFECT_KINDS = new Set(['change', 'multiply']);
const MODELED_EFFECT_TYPE = 'passive';

function classifyUpgrade(entry: SnapshotEntry, data: GameData): TechSupport {
  if (data.upgradeTargets.has(entry.baseId)) {
    return { kind: 'supported' };
  }
  return { kind: 'rejected', code: 'unsupported-tech', property: 'upgradeTargets' };
}

/** Whether an entry is an age-up technology: a technology with the whole class `age_up_upgrade`, whose completion can advance the age (Model rules). */
export function isAgeUpTech(entry: SnapshotEntry): boolean {
  return entry.type === 'technology' && entry.classes.includes(AGE_UP_CLASS);
}

// buildTime is in neither property set on purpose: modeling it as ignored would silently mis-time builds.
function classifyTechnology(entry: SnapshotEntry, data: GameData): TechSupport {
  const effects = entry.effects ?? [];
  if (effects.some((e) => e.property === UNKNOWN_PROPERTY)) {
    return { kind: 'rejected', code: 'unknown-tech-effect', property: UNKNOWN_PROPERTY };
  }
  const unsupported = effects.find((e) =>
    SUPPORTED_EFFECT_PROPERTIES.has(e.property)
      ? !MODELED_EFFECT_KINDS.has(e.effect) || e.type !== MODELED_EFFECT_TYPE
      : !IGNORED_EFFECT_PROPERTIES.has(e.property),
  );
  if (unsupported) {
    return { kind: 'rejected', code: 'unsupported-tech', property: unsupported.property };
  }
  if (effects.length === 0) {
    // The Golden Age boost tech is modeled by the civ rules, as an overlay row naming it would be.
    const overlaid = data.civData.effects.some((row) => row.grantedBy === entry.baseId) || data.civData.goldenAge?.boostedBy === entry.baseId;
    return overlaid ? { kind: 'supported' } : { kind: 'effects-unmodeled' };
  }
  const ignored = [...new Set(effects.map((e) => e.property).filter((p) => IGNORED_EFFECT_PROPERTIES.has(p)))];
  return ignored.length > 0 ? { kind: 'effects-ignored', properties: ignored } : { kind: 'supported' };
}

/**
 * Classifies a technology or upgrade as supported, effects-ignored, effects-unmodeled or rejected; throws for any
 * other entry (Technologies). A technology is rejected for an unknown or unsupported effect; an upgrade is rejected
 * when it has no upgrade target.
 */
export function classifyTech(entry: SnapshotEntry, data: GameData): TechSupport {
  switch (entry.type) {
    case 'technology':
      return classifyTechnology(entry, data);
    case 'upgrade':
      return classifyUpgrade(entry, data);
    default:
      throw new Error(`classifyTech: ${entry.id} is a ${entry.type}, not a technology or upgrade`);
  }
}

/** What effect evaluation reads: the data, age, completed buildings, research and gatherer coverage (Model rules). */
export interface EffectState {
  readonly data: GameData;
  readonly age: number;
  // Completed building baseId -> count.
  readonly buildings: ReadonlyMap<string, number>;
  readonly researched: ReadonlySet<string>;
  // Entry ids of completed research; a multi-tier tech applies only the tier researched.
  readonly researchedIds: ReadonlySet<string>;
  // Share of gatherers inside a building's influence, keyed by building baseId.
  readonly coverage: Readonly<Record<string, number>>;
}

/** The unit or building a modifier is evaluated for: its baseId, classes and producing building. */
export interface ModifierTarget {
  baseId: string;
  classes: readonly string[];
  // baseId of the producing building, for production-time properties.
  producer?: string;
}

/** Whether at least one instance of a building has completed. */
export function hasBuilding(state: EffectState, baseId: string): boolean {
  return (state.buildings.get(baseId) ?? 0) >= 1;
}

function isGranted(grantedBy: string, state: EffectState): boolean {
  return grantedBy === 'civ' || hasBuilding(state, grantedBy) || state.researched.has(grantedBy);
}

// Completed technologies' effects in research order, then the granted overlay rows; sums and products follow this order.
function forEachActiveEffect(state: EffectState, visit: (effect: SnapshotEffect | OverlayEffect) => void): void {
  for (const id of state.researchedIds) {
    const entry = state.data.byId.get(id);
    if (entry?.type !== 'technology') {
      continue;
    }
    for (const effect of entry.effects ?? []) {
      visit(effect);
    }
  }
  for (const row of state.data.civData.effects) {
    if (isGranted(row.grantedBy, state)) {
      visit(row);
    }
  }
}

function selects(select: SnapshotEffect['select'], target: ModifierTarget): boolean {
  if (!select || (!select.id && !select.class)) {
    return false;
  }
  const idMatches = !select.id || select.id.includes(target.baseId);
  const classMatches = !select.class || select.class.some((set) => set.every((c) => target.classes.includes(c)));
  return idMatches && classMatches;
}

// The share of the effect that applies: 0 when the condition fails, the influence coverage for nearBuilding.
function conditionWeight(effect: SnapshotEffect | OverlayEffect, target: ModifierTarget, state: EffectState): number {
  const condition = 'condition' in effect ? effect.condition : undefined;
  if (!condition) {
    return 1;
  }
  if (condition.age !== undefined && condition.age !== state.age) {
    return 0;
  }
  if (condition.producer !== undefined && condition.producer !== target.producer) {
    return 0;
  }
  if (condition.nearBuilding === undefined) {
    return 1;
  }
  const building = condition.nearBuilding;
  if (!hasBuilding(state, building) || !Object.hasOwn(state.coverage, building)) {
    return 0;
  }
  return state.coverage[building];
}

/** Applies the active change and multiply effects of a property to a base value, weighting conditional ones; productionSpeed is a speed, so callers divide the production time by the result (Model rules). */
export function modifiedValue(base: number, property: string, target: ModifierTarget, state: EffectState): number {
  const total = { change: 0, multiplier: 1 };
  forEachActiveEffect(state, (effect) => {
    if (effect.property === property) {
      addEffect(total, effect, target, state);
    }
  });
  return (base + total.change) * total.multiplier;
}

/** modifiedValue for several properties of one target in a single pass over the active effects: each property's base mapped to its modified value. */
export function modifiedValues(bases: ReadonlyMap<string, number>, target: ModifierTarget, state: EffectState): Map<string, number> {
  const totals = new Map<string, EffectTotal>();
  for (const property of bases.keys()) {
    totals.set(property, { change: 0, multiplier: 1 });
  }
  forEachActiveEffect(state, (effect) => {
    const total = totals.get(effect.property);
    if (total) {
      addEffect(total, effect, target, state);
    }
  });
  const values = new Map<string, number>();
  for (const [property, base] of bases) {
    const { change, multiplier } = totals.get(property)!;
    values.set(property, (base + change) * multiplier);
  }
  return values;
}

interface EffectTotal {
  change: number;
  multiplier: number;
}

function addEffect(total: EffectTotal, effect: SnapshotEffect | OverlayEffect, target: ModifierTarget, state: EffectState): void {
  if (effect.type !== MODELED_EFFECT_TYPE || !selects(effect.select, target)) {
    return;
  }
  const weight = conditionWeight(effect, target, state);
  if (effect.effect === 'change') {
    total.change += effect.value * weight;
  } else if (effect.effect === 'multiply') {
    total.multiplier *= 1 + (effect.value - 1) * weight;
  }
}
