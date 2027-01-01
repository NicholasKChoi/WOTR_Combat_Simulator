// Published guides the simulator is checked against. A new guide is one JSON file in data/aoe4-build-order/guides/ plus one entry here.
import abbasid34tc from '../../../data/aoe4-build-order/guides/abbasid-3-4-tc.json';
import abbasidEcoWing from '../../../data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json';
import english1tcCouncilHall from '../../../data/aoe4-build-order/guides/english-1tc-council-hall.json';
import english1tc from '../../../data/aoe4-build-order/guides/english-1tc.json';
import english2tc from '../../../data/aoe4-build-order/guides/english-2tc.json';
import { guideFileSchema } from './guide-schema';
import type { Guide } from './guide-schema';

const GUIDES: readonly Guide[] = [english1tc, english2tc, english1tcCouncilHall, abbasidEcoWing, abbasid34tc].map((file) => guideFileSchema.parse(file));

/** Returns a copy of the list of guides. */
export function listGuides(): Guide[] {
  return [...GUIDES];
}
