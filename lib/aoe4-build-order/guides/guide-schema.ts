import { z } from 'zod';
import { RESOURCE_KINDS } from '../model';
import { SIM_INPUT_BOUNDS, buildOrderShape } from '../schema';

const MAX_AT_SECONDS = SIM_INPUT_BOUNDS.durationSeconds.max;
const MIN_CHECKPOINTS = 4;

const text = z.string().min(1);
const kebabCase = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case');
const positive = z.int().min(1);
const notNegative = z.int().min(0);
const resource = z.enum(RESOURCE_KINDS);
const buildEvent = z.enum(['started', 'completed']);

const toleranceSchema = z.strictObject({
  // In the unit of the checkpoint's kind: seconds or villagers.
  value: positive,
  cause: z.enum(['guide-approximate', 'guide-inconsistent', 'older-patch', 'not-expressible', 'simulator-gap']),
  reason: text,
});

const placed = { id: kebabCase, at: notNegative.max(MAX_AT_SECONDS) };
const enforced = { ...placed, tolerance: toleranceSchema.optional() };

const checkpointSchema = z.discriminatedUnion('kind', [
  z.strictObject({ ...enforced, kind: z.literal('age'), age: z.literal([2, 3, 4]) }),
  // instance counts only the buildings the build's own steps make, in time order; absent means 1.
  z.strictObject({ ...enforced, kind: z.literal('building'), building: text, event: buildEvent, instance: positive.optional() }),
  z.strictObject({ ...enforced, kind: z.literal('tech'), tech: text, event: buildEvent }),
  z.strictObject({ ...enforced, kind: z.literal('unit'), unit: text, count: positive }),
  z.strictObject({ ...enforced, kind: z.literal('villagers'), count: positive }),
  z.strictObject({ ...enforced, kind: z.literal('gatherers'), resource, count: notNegative }),
  z.strictObject({ ...placed, kind: z.literal('banked'), resource, amount: notNegative }),
]);

const checkpointsSchema = z
  .array(checkpointSchema)
  .min(MIN_CHECKPOINTS)
  .refine((list) => new Set(list.map(({ id }) => id)).size === list.length, 'checkpoint ids must be unique')
  .refine((list) => list.every(({ at }, i) => i === 0 || at >= list[i - 1].at), 'checkpoints must be in order of at')
  .refine((list) => list.filter((checkpoint) => checkpoint.kind === 'age' && checkpoint.age === 2).length === 1, 'exactly one checkpoint must be age 2');

/** Schema of one guide file, data/aoe4-build-order/guides/<slug>.json; the build's ids are checked against its civ by compareGuide. */
export const guideFileSchema = z
  .strictObject({
    slug: kebabCase,
    title: text,
    url: z.string().startsWith('https://'),
    apiUrl: z
      .string()
      .regex(/^https:\/\/aoe4guides\.com\/api\/builds\/[A-Za-z0-9]+$/, 'must be https://aoe4guides.com/api/builds/<id>')
      .optional(),
    // The guide's own patch label.
    patch: text,
    readAt: z.iso.date(),
    role: z.enum(['calibration', 'holdout']),
    build: buildOrderShape,
    inputs: z.strictObject({ autoHouses: z.boolean().optional() }).optional(),
    checkpoints: checkpointsSchema,
    notExpressed: z.array(text),
    choices: z.array(text),
  })
  .refine((guide) => guide.build.source === guide.url, { error: 'build.source must equal url', path: ['build', 'source'] });

/** A published build guide: its transcribed build, and what it says should be true at which time. */
export type Guide = z.output<typeof guideFileSchema>;
/** Whether numbers may be tuned to a guide, or it only checks them. */
export type GuideRole = Guide['role'];
/** One statement of a guide to measure in the simulation. */
export type Checkpoint = Guide['checkpoints'][number];
/** What a checkpoint measures. */
export type CheckpointKind = Checkpoint['kind'];
/** A stated exception to a checkpoint's default tolerance. */
export type CheckpointTolerance = z.output<typeof toleranceSchema>;
/** Why a checkpoint needs an exception. */
export type ExceptionCause = CheckpointTolerance['cause'];
