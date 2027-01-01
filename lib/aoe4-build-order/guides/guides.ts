// Published guides the simulator is checked against. A new guide is one JSON file in data/aoe4-build-order/guides/ plus one entry here.
import english1tc from '../../../data/aoe4-build-order/guides/english-1tc.json';
import { guideFileSchema } from './guide-schema';
import type { Guide } from './guide-schema';

const GUIDES: readonly Guide[] = [english1tc].map((file) => guideFileSchema.parse(file));

/** Returns a copy of the list of guides. */
export function listGuides(): Guide[] {
  return [...GUIDES];
}
