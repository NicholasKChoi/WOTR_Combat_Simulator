import type { CivRuleContext } from './civ-rules';
import { ageMarker } from './markers';
import { AGE_NAMES } from './model';
import type { EngineState } from './simulate';

/** The last age a build can reach: the highest age with a name (Model rules). */
export const LAST_AGE = Math.max(...Object.keys(AGE_NAMES).map(Number));

/**
 * Advances the age by one at the current time: records the age and its age-up marker, then runs the civ's
 * onAgeAdvance hook; throws when the state is already at the last age (Model rules).
 */
export function advanceAge(state: EngineState, ctx: CivRuleContext): void {
  if (state.age >= LAST_AGE) {
    throw new Error(`advanceAge: age ${state.age} is already the last age`);
  }
  state.age += 1;
  state.ages.push({ age: state.age, reachedAt: state.time });
  state.markers.push(ageMarker(state.age, state.time));
  state.rules.onAgeAdvance?.(state, { ...ctx, age: state.age });
}
