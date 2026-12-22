import abbasidSnapshot from '../../data/aoe4-build-order/aoe4world/abbasid.json';
import englishSnapshot from '../../data/aoe4-build-order/aoe4world/english.json';
import baseRules from '../../data/aoe4-build-order/rules/base.json';
import abbasidRules from '../../data/aoe4-build-order/rules/abbasid.json';
import englishRules from '../../data/aoe4-build-order/rules/english.json';
import type { CivId, GatherNodeId, HandValue, OverlayEffect, ResourceKind } from './model';

/** Where the pinned aoe4world snapshot came from: repo, commit, fetch time and game patch (Data sources). */
export interface SnapshotSource {
  repo: string;
  commit: string;
  committedAt: string;
  fetchedAt: string;
  // The game patch live on committedAt; the upstream files carry none, so patchSource is the URL stating it.
  patch: string;
  patchSource: string;
}

/** One effect row of a snapshot entry, in the aoe4world effect format (Data sources). */
export interface SnapshotEffect {
  property: string;
  // Absent on some upstream effects that select nothing (hitpoints).
  select?: { id?: string[]; class?: string[][] };
  effect: string;
  value: number;
  type: string;
}

/** The resource, population and time cost of a snapshot entry. */
export interface SnapshotCosts {
  food: number;
  wood: number;
  gold: number;
  stone: number;
  popcap: number;
  time: number;
}

/** The cost of a unit when produced at one building (`venue`, a baseId); the simulator reads only its food, wood, gold and stone. */
export interface ProductionVariation {
  venue: string;
  costs: SnapshotCosts;
}

/** One unit, building, technology or upgrade of the snapshot; upstream entries keep every field, and only the ones the snapshot schema checks are typed (Data sources). */
export interface SnapshotEntry {
  id: string;
  baseId: string;
  name: string;
  type: 'unit' | 'building' | 'technology' | 'upgrade';
  civs: string[];
  age: number;
  classes: string[];
  producedBy: string[];
  costs: SnapshotCosts;
  productionVariations?: ProductionVariation[];
  effects?: SnapshotEffect[];
  description?: string;
}

/** Hand-entered rules of one gather node: rate, capacity, drop-offs, trip times and optional starting stock (Data sources). */
export interface GatherNodeRules {
  resource: ResourceKind;
  rate: HandValue<number>;
  capacity: HandValue<number>;
  rateProperties: string[];
  capacityProperties: string[];
  dropOffs: string[];
  trip: { walkSecondsCamp: HandValue<number>; walkSecondsTownCenter: HandValue<number>; dropOffSeconds: HandValue<number> };
  // Starting stock of one deposit; absent is infinite.
  amount?: HandValue<number>;
  // baseId of the building that creates this node; its builders start gathering it with no walk back.
  createdBy?: string;
}

/** The hand-entered rules shared by every civ: gather nodes, builder scaling, population and walk limits (Data sources). */
export interface BaseRules {
  gatherNodes: Record<GatherNodeId, GatherNodeRules>;
  builderScaling: { numerator: HandValue<number>; offset: HandValue<number> };
  maxPopCap: HandValue<number>;
  villagerTarget: HandValue<number>;
  walkSeconds: HandValue<number>;
}

/** The hand-entered rules of one civ: starting state, supply, overlay effects, upgrade targets, entry age and effect fixes, forbidden nodes, tech requirements, research grants, and the Golden Age and orchard of a civ that has them (Data sources). */
export interface CivData {
  startingState: {
    age: HandValue<number>;
    resources: HandValue<Record<ResourceKind, number>>;
    villagers: HandValue<Record<GatherNodeId, number>>;
    units: HandValue<Record<string, number>>;
    buildings: HandValue<string[]>;
  };
  supply: Record<string, HandValue<number>>;
  effects: OverlayEffect[];
  upgradeTargets: Record<string, HandValue<string>>;
  // baseId to the age every entry of that baseId reports instead of the snapshot's, where upstream's age is wrong.
  entryAgeOverrides?: Record<string, HandValue<number>>;
  // Gather nodes this civ's villagers cannot gather; a build order naming one fails validation. Absent means none.
  forbiddenNodes?: HandValue<GatherNodeId[]>;
  // Technology entry id to the effect rows that replace the snapshot's, where upstream's effects are wrong.
  techEffectOverrides?: Record<string, TechEffectOverride[]>;
  // Tech baseId to the baseId of the tech that must be researched before it.
  techRequires?: Record<string, HandValue<string>>;
  // Entry id of a tech to the units, by unit baseId and count, its completion spawns.
  researchGrants?: Record<string, HandValue<Record<string, number>>>;
  // Tiers ascend by buildings, the Golden Age points (completed buildings with countClass) that reach them.
  goldenAge?: {
    countClass: string;
    tiers: { buildings: number; gatherRate?: number; constructionRate?: number }[];
    // Technology baseId whose research multiplies each tier's bonus part by boost.
    boostedBy: string;
    boost: number;
    source: string;
    unverified: boolean;
  };
  // Food the first completed mill adds to the berry stock.
  orchardFood?: HandValue<number>;
}

/** A hand-entered effect row that replaces a snapshot technology's effects, with its source (Data sources). */
export interface TechEffectOverride extends SnapshotEffect {
  select: NonNullable<SnapshotEffect['select']>;
  source: string;
  unverified: boolean;
}

/** The indexed data of one civ that the engine reads; look ids up only through the Maps, since a user id such as __proto__ must find nothing (Data sources). */
export interface GameData {
  civ: CivId;
  source: SnapshotSource;
  byId: ReadonlyMap<string, SnapshotEntry>;
  byBaseId: ReadonlyMap<string, readonly SnapshotEntry[]>;
  base: BaseRules;
  civData: CivData;
  supply: ReadonlyMap<string, HandValue<number>>;
  upgradeTargets: ReadonlyMap<string, HandValue<string>>;
}

/** A civ's snapshot file: its source and its units, buildings, technologies and upgrades (Data sources). */
export interface Snapshot {
  source: SnapshotSource;
  units: SnapshotEntry[];
  buildings: SnapshotEntry[];
  technologies: SnapshotEntry[];
  upgrades: SnapshotEntry[];
}

const CIV_FILES = new Map<CivId, { snapshot: Snapshot; civData: CivData }>([
  ['english', { snapshot: englishSnapshot as unknown as Snapshot, civData: englishRules as unknown as CivData }],
  ['abbasid', { snapshot: abbasidSnapshot as unknown as Snapshot, civData: abbasidRules as unknown as CivData }],
]);

const loaded = new Map<CivId, GameData>();

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
  }
  return value;
}

function checkStartingUnits(civData: CivData, byBaseId: ReadonlyMap<string, readonly SnapshotEntry[]>): void {
  for (const baseId of Object.keys(civData.startingState.units.value)) {
    if (byBaseId.get(baseId)?.[0].type !== 'unit') {
      throw new Error(`startingState.units: "${baseId}" is not a unit baseId in the snapshot`);
    }
  }
}

function checkGoldenAge(civData: CivData, byBaseId: ReadonlyMap<string, readonly SnapshotEntry[]>): void {
  const goldenAge = civData.goldenAge;
  if (!goldenAge) {
    return;
  }
  if (byBaseId.get(goldenAge.boostedBy)?.[0].type !== 'technology') {
    throw new Error(`goldenAge.boostedBy: unknown technology "${goldenAge.boostedBy}"`);
  }
  if (![...byBaseId.values()].some((tiers) => tiers.some((entry) => entry.classes.includes(goldenAge.countClass)))) {
    throw new Error(`goldenAge.countClass: unknown class "${goldenAge.countClass}"`);
  }
}

function checkTechRequires(civData: CivData, byBaseId: ReadonlyMap<string, readonly SnapshotEntry[]>): void {
  for (const [tech, required] of Object.entries(civData.techRequires ?? {})) {
    for (const baseId of [tech, required.value]) {
      if (byBaseId.get(baseId)?.[0].type !== 'technology') {
        throw new Error(`techRequires: unknown tech "${baseId}"`);
      }
    }
  }
}

function checkResearchGrants(civData: CivData, byId: ReadonlyMap<string, SnapshotEntry>, byBaseId: ReadonlyMap<string, readonly SnapshotEntry[]>): void {
  for (const [id, grant] of Object.entries(civData.researchGrants ?? {})) {
    if (!byId.has(id)) {
      throw new Error(`researchGrants: unknown entry "${id}"`);
    }
    for (const baseId of Object.keys(grant.value)) {
      if (byBaseId.get(baseId)?.[0].type !== 'unit') {
        throw new Error(`researchGrants: unknown unit "${baseId}"`);
      }
    }
  }
}

function withEntryAges(entries: SnapshotEntry[], overrides: CivData['entryAgeOverrides']): SnapshotEntry[] {
  const ages = new Map(Object.entries(overrides ?? {}).map(([baseId, hand]) => [baseId, hand.value]));
  for (const baseId of ages.keys()) {
    if (!entries.some((entry) => entry.baseId === baseId)) {
      throw new Error(`entryAgeOverrides: unknown entry "${baseId}"`);
    }
  }
  return entries.map((entry) => (ages.has(entry.baseId) ? { ...entry, age: ages.get(entry.baseId)! } : entry));
}

function withTechEffects(entries: SnapshotEntry[], overrides: CivData['techEffectOverrides']): SnapshotEntry[] {
  const rows = new Map(Object.entries(overrides ?? {}));
  for (const id of rows.keys()) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) {
      throw new Error(`techEffectOverrides: unknown entry "${id}"`);
    }
    if (entry.type !== 'technology') {
      throw new Error(`techEffectOverrides: "${id}" is not a technology (type ${entry.type})`);
    }
  }
  return entries.map((entry) => (rows.has(entry.id) ? { ...entry, effects: rows.get(entry.id)!.map((row) => ({ ...row })) } : entry));
}

/**
 * Indexes a snapshot with its rules into GameData, rejecting duplicate ids, unknown starting units, age fixes for
 * unknown entries, effect fixes for unknown or non-technology entries, `techRequires` rows naming an unknown tech,
 * `researchGrants` rows naming an unknown entry or unit, and a Golden Age whose boostedBy is no technology or whose
 * countClass no entry has (Data sources).
 * The engine shares one GameData across requests, so everything reachable from it is frozen: a stray write would
 * otherwise leak into later runs and break same-input, same-timings. The snapshot, base and civData passed in are
 * frozen in place; pass copies to keep them writable. An entry with an age fix or an effect fix is indexed as a
 * copy, so the snapshot object keeps its upstream age and effects.
 */
export function buildGameData(civ: CivId, snapshot: Snapshot, base: BaseRules, civData: CivData): GameData {
  const entries = withTechEffects(
    withEntryAges([...snapshot.units, ...snapshot.buildings, ...snapshot.technologies, ...snapshot.upgrades], civData.entryAgeOverrides),
    civData.techEffectOverrides,
  );
  const byId = new Map<string, SnapshotEntry>();
  const byBaseId = new Map<string, SnapshotEntry[]>();
  for (const entry of entries) {
    if (byId.has(entry.id)) {
      throw new Error(`duplicate snapshot id "${entry.id}" for civ ${civ}`);
    }
    byId.set(entry.id, entry);
    const tiers = byBaseId.get(entry.baseId) ?? [];
    tiers.push(entry);
    byBaseId.set(entry.baseId, tiers);
  }
  for (const tiers of byBaseId.values()) {
    tiers.sort((a, b) => a.age - b.age);
  }
  checkStartingUnits(civData, byBaseId);
  checkTechRequires(civData, byBaseId);
  checkResearchGrants(civData, byId, byBaseId);
  checkGoldenAge(civData, byBaseId);

  deepFreeze(snapshot.source);
  entries.forEach(deepFreeze);
  byBaseId.forEach(deepFreeze);
  return Object.freeze({
    civ,
    source: snapshot.source,
    byId,
    byBaseId,
    base: deepFreeze(base),
    civData: deepFreeze(civData),
    supply: new Map(Object.entries(civData.supply)),
    upgradeTargets: new Map(Object.entries(civData.upgradeTargets)),
  });
}

/** Returns the GameData of a civ, built once and cached; synchronous, and throws for a civ with no data (Data sources). */
export function loadGameData(civ: CivId): GameData {
  const cached = loaded.get(civ);
  if (cached) {
    return cached;
  }
  const files = CIV_FILES.get(civ);
  if (!files) {
    throw new Error(`no game data for civ "${civ}"`);
  }
  const data = buildGameData(civ, files.snapshot, baseRules as unknown as BaseRules, files.civData);
  loaded.set(civ, data);
  return data;
}
