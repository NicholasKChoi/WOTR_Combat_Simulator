// Runs one build search for the worker: parses the template, searches, and posts throttled progress. Browser-safe.
import type { GameData } from '../../../lib/aoe4-build-order/data';
import type { CivId } from '../../../lib/aoe4-build-order/model';
import { textCiv } from '../../../lib/aoe4-build-order/parse-text';
import { rejectionTally } from '../../../lib/aoe4-build-order/search/cli-format';
import { holeScores } from '../../../lib/aoe4-build-order/search/hole-scores';
import { searchBuilds } from '../../../lib/aoe4-build-order/search/optimize';
import type { SearchCandidate } from '../../../lib/aoe4-build-order/search/optimize';
import { expandSearchTemplate, parseSearchTemplate } from '../../../lib/aoe4-build-order/search/template';
import type { SearchTemplate } from '../../../lib/aoe4-build-order/search/template';
import { BEST_ROWS, SEARCH_PROGRESS_INTERVAL } from '../../../lib/aoe4-build-order/search/worker-protocol';
import type { SearchProgress, SearchWorkerMessage, SearchWorkerRequest } from '../../../lib/aoe4-build-order/search/worker-protocol';

type BestRow = SearchProgress['best'][number];

/** Inserts an accepted candidate after every row with an equal or higher score and drops rows past `BEST_ROWS`; the text is expanded only when the candidate enters. */
function insertBest(best: BestRow[], candidate: SearchCandidate, template: SearchTemplate): void {
  const score = candidate.breakdown.score;
  if (score === null) return;
  let at = best.findIndex((row) => (row.candidate.breakdown.score ?? 0) < score);
  if (at === -1) at = best.length;
  if (at >= BEST_ROWS) return;
  const expanded = expandSearchTemplate(template, candidate.point);
  if (!expanded.ok) throw new Error(`candidate ${candidate.index} was scored but its expansion failed: ${expanded.reason}`);
  best.splice(at, 0, { candidate, text: expanded.text, lineMap: expanded.lineMap });
  best.length = Math.min(best.length, BEST_ROWS);
}

function run(request: SearchWorkerRequest, post: (message: SearchWorkerMessage) => void, loadData: (civ: CivId) => GameData, now: () => number): void {
  const data = loadData(textCiv(request.templateText));
  const parsed = parseSearchTemplate(request.templateText, data);
  if (!parsed.ok) {
    post({ type: 'issues', runId: request.runId, issues: parsed.issues });
    return;
  }
  const { template } = parsed;
  const candidates: SearchCandidate[] = [];
  const best: BestRow[] = [];
  const snapshot = (): SearchProgress => ({ evaluated: candidates.length, budget: template.budget, best: best.map((row) => ({ ...row })), rejected: rejectionTally(candidates), holeScores: holeScores(template, candidates) });
  let lastPostAt = now();
  const outcome = searchBuilds(template, data, {
    onCandidate: (candidate) => {
      candidates.push(candidate);
      insertBest(best, candidate, template);
      const at = now();
      if (at - lastPostAt < SEARCH_PROGRESS_INTERVAL) return;
      lastPostAt = at;
      post({ type: 'progress', runId: request.runId, progress: snapshot() });
    },
  });
  if (outcome.stoppedBy === 'stopped') throw new Error('the search stopped without a stop request');
  const progress = snapshot();
  post({ type: 'progress', runId: request.runId, progress });
  post({ type: 'done', runId: request.runId, progress, stoppedBy: outcome.stoppedBy });
}

/** Handles a `start` request on the data `deps.data` gives for the template's civ: every posted message carries its `runId`, and any throw becomes one `error` message. */
export function handleSearchStart(request: SearchWorkerRequest, deps: { post: (message: SearchWorkerMessage) => void; data: (civ: CivId) => GameData; now: () => number }): void {
  try {
    run(request, deps.post, deps.data, deps.now);
  } catch (error) {
    deps.post({ type: 'error', runId: request.runId, message: error instanceof Error ? error.message : String(error) });
  }
}
