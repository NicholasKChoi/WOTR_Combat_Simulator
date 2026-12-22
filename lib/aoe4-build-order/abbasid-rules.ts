import type { CivRuleContext, CivRules } from './civ-rules';
import type { CivData } from './data';
import { hasBuilding } from './effects';
import type { EffectState } from './effects';
import type { FiniteNodeRef } from './model';

type GoldenAge = NonNullable<CivData['goldenAge']>;
type TierRate = 'gatherRate' | 'constructionRate';

const HOUSE_OF_WISDOM_ID = 'house-of-wisdom';
const MILL_ID = 'mill';
const BERRY_REF: FiniteNodeRef = 'berry';

// floor(n x share), n the completed instances of buildings with the count class; 0 until a House of Wisdom completes.
function goldenAgePoints(goldenAge: GoldenAge, ctx: CivRuleContext & { state: EffectState }): number {
  const { state } = ctx;
  if (!hasBuilding(state, HOUSE_OF_WISDOM_ID)) {
    return 0;
  }
  let counted = 0;
  for (const [baseId, count] of state.buildings) {
    if (ctx.data.byBaseId.get(baseId)?.some((entry) => entry.classes.includes(goldenAge.countClass))) {
      counted += count;
    }
  }
  return Math.floor(counted * (ctx.inputs.influenceCoverage[HOUSE_OF_WISDOM_ID] ?? 1));
}

// The rate of the highest reached tier that sets one, so a tier without a rate of this kind keeps the lower tier's.
function reachedRate(goldenAge: GoldenAge, points: number, kind: TierRate): number | undefined {
  let rate: number | undefined;
  for (const tier of goldenAge.tiers) {
    if (points >= tier.buildings && tier[kind] !== undefined) {
      rate = tier[kind];
    }
  }
  return rate;
}

// 1 + (rate - 1) x boost: the boostedBy research scales the bonus part only.
function goldenAgeFactor(ctx: CivRuleContext & { state: EffectState }, kind: TierRate): number {
  const goldenAge = ctx.data.civData.goldenAge;
  if (!goldenAge) {
    return 1;
  }
  const rate = reachedRate(goldenAge, goldenAgePoints(goldenAge, ctx), kind);
  if (rate === undefined) {
    return 1;
  }
  const boost = ctx.state.researched.has(goldenAge.boostedBy) ? goldenAge.boost : 1;
  return 1 + (rate - 1) * boost;
}

/** The Abbasid rules: the Golden Age gather and construction bonuses and the first mill's orchard, each read from the civ data and inert without its field (CivRules seams). */
export const ABBASID_RULES: CivRules = Object.freeze({
  gatherRateModifier(ratePerSecond, ctx) {
    return ratePerSecond * goldenAgeFactor(ctx, 'gatherRate');
  },
  constructionModifier(seconds, ctx) {
    return seconds / goldenAgeFactor(ctx, 'constructionRate');
  },
  // A berry stock that is unlimited or already ran out is left as it is.
  onBuildingComplete(state, ctx) {
    const food = ctx.data.civData.orchardFood?.value;
    const berry = state.stock.get(BERRY_REF);
    if (food === undefined || ctx.baseId !== MILL_ID || ctx.instance !== 1 || !berry) {
      return;
    }
    if (berry.amount === null || berry.remaining === null || berry.remaining === 0) {
      return;
    }
    berry.amount += food;
    berry.remaining += food;
  },
} satisfies CivRules);
