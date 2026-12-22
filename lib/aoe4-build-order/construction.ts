import type { GameData } from './data';
import { ruleContext } from './engine-common';
import type { EngineState } from './simulate';

/** Build time for a number of builders from the base time and the data's builder scaling; throws unless builders is an integer of at least 1 (Model rules). */
export function constructionSeconds(baseSeconds: number, builders: number, data: GameData): number {
  if (!Number.isInteger(builders) || builders < 1) {
    throw new RangeError(`constructionSeconds: builders must be an integer >= 1, got ${builders}`);
  }
  const { numerator, offset } = data.base.builderScaling;
  return (baseSeconds * numerator.value) / (builders + offset.value);
}

/** Passes a build time from constructionSeconds, walk time not included, through the civ's constructionModifier; throws when the modifier returns anything but a positive finite number (Model rules). */
export function modifiedConstructionSeconds(state: EngineState, baseId: string, seconds: number): number {
  if (!state.rules.constructionModifier) {
    return seconds;
  }
  const modified = state.rules.constructionModifier(seconds, { ...ruleContext(state), baseId, state });
  if (!(Number.isFinite(modified) && modified > 0)) {
    throw new Error(`construction time for "${baseId}" must be a positive finite number, got ${modified}`);
  }
  return modified;
}
