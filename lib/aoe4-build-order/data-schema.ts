import { z } from 'zod';
import type { BaseRules, CivData, Snapshot } from './data';
import { GATHER_NODES, RESOURCE_KINDS } from './model';

const text = z.string().min(1);
const strings = z.array(z.string());
const gatherNode = z.enum(GATHER_NODES);
const resourceKind = z.enum(RESOURCE_KINDS);

function handValue<T extends z.ZodType>(value: T) {
  return z.object({ value, source: text, unverified: z.boolean() });
}
const handNumber = handValue(z.number());

const sourceSchema = z.object({
  repo: text,
  commit: z.string().regex(/^[0-9a-f]{40}$/),
  committedAt: text,
  fetchedAt: text,
  patch: text,
  patchSource: text.startsWith('http'),
});

const effectSelect = z.object({ id: strings.optional(), class: z.array(strings).optional() });
const snapshotEffectFields = {
  property: z.string(),
  effect: z.string(),
  value: z.number(),
  type: z.string(),
};
// Upstream omits `select` on some hitpoints effects.
const snapshotEffectSchema = z.object({ ...snapshotEffectFields, select: effectSelect.optional() });

const costsSchema = z.strictObject({
  food: z.number(),
  wood: z.number(),
  gold: z.number(),
  stone: z.number(),
  total: z.number(),
  popcap: z.number(),
  time: z.number(),
});

const entrySchema = z.object({
  id: z.string(),
  baseId: z.string(),
  name: z.string(),
  type: z.enum(['unit', 'building', 'technology', 'upgrade']),
  civs: strings,
  age: z.number(),
  classes: strings,
  producedBy: strings,
  costs: costsSchema,
  productionVariations: z.array(z.object({ venue: z.string(), costs: costsSchema })).optional(),
  effects: z.array(snapshotEffectSchema).optional(),
  description: z.string().optional(),
});

/** Validates a civ's aoe4world snapshot file (Data sources). */
export const snapshotFileSchema: z.ZodType<Snapshot> = z.object({
  source: sourceSchema,
  units: z.array(entrySchema),
  buildings: z.array(entrySchema),
  technologies: z.array(entrySchema),
  upgrades: z.array(entrySchema),
});

const gatherNodeRulesSchema = z.object({
  resource: resourceKind,
  rate: handNumber,
  capacity: handNumber,
  rateProperties: strings,
  capacityProperties: strings,
  dropOffs: strings,
  trip: z.object({ walkSecondsCamp: handNumber, walkSecondsTownCenter: handNumber, dropOffSeconds: handNumber }),
  amount: handNumber.optional(),
  createdBy: z.string().optional(),
});

/** Validates the civ-independent hand-entered rules file (Data sources). */
export const baseRulesFileSchema: z.ZodType<BaseRules> = z.object({
  gatherNodes: z.record(gatherNode, gatherNodeRulesSchema),
  builderScaling: z.object({ numerator: handNumber, offset: handNumber }),
  maxPopCap: handNumber,
  villagerTarget: handNumber,
  walkSeconds: handNumber,
});

const overlayEffectSchema = z.object({
  ...snapshotEffectFields,
  select: effectSelect,
  grantedBy: z.string(),
  condition: z.object({ age: z.number().optional(), nearBuilding: z.string().optional(), producer: z.string().optional() }).optional(),
  source: text,
  unverified: z.boolean(),
});

const effectOverrideSchema = z.object({ ...snapshotEffectFields, select: effectSelect, source: text, unverified: z.boolean() });

const goldenAgeTierSchema = z.object({
  buildings: z.number().int().min(1),
  gatherRate: z.number().positive().optional(),
  constructionRate: z.number().positive().optional(),
});

// source and unverified sit on the object itself: it has no value key to hang them on.
const goldenAgeSchema = z.object({
  countClass: text,
  tiers: z
    .array(goldenAgeTierSchema)
    .refine((tiers) => tiers.every((tier, i) => i === 0 || tier.buildings > tiers[i - 1].buildings), 'tiers must be strictly ascending by buildings'),
  boostedBy: text,
  boost: z.number().positive(),
  source: text,
  unverified: z.boolean(),
});

/** Validates a civ's hand-entered rules file (Data sources). */
export const civRulesFileSchema: z.ZodType<CivData> = z.object({
  startingState: z.object({
    age: handNumber,
    resources: handValue(z.record(resourceKind, z.number())),
    villagers: handValue(z.record(gatherNode, z.number())),
    units: handValue(z.record(z.string(), z.number())),
    buildings: handValue(strings),
  }),
  supply: z.record(z.string(), handNumber),
  effects: z.array(overlayEffectSchema),
  upgradeTargets: z.record(z.string(), handValue(z.string())),
  entryAgeOverrides: z.record(z.string(), handValue(z.number().int().min(1).max(4))).optional(),
  forbiddenNodes: handValue(z.array(gatherNode)).optional(),
  techEffectOverrides: z.record(z.string(), z.array(effectOverrideSchema)).optional(),
  techRequires: z.record(z.string(), handValue(z.string())).optional(),
  researchGrants: z.record(z.string(), handValue(z.record(z.string(), z.number().int().min(1)))).optional(),
  goldenAge: goldenAgeSchema.optional(),
  orchardFood: handValue(z.number().min(0)).optional(),
});
