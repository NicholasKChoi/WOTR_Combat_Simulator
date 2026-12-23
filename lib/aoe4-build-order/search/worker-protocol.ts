// The messages between the page and the build-search worker. Browser-safe: types and constants only.
import type { HoleScores } from './hole-scores';
import type { SearchCandidate } from './optimize';
import type { CandidateRejection } from './score';
import type { TemplateIssue } from './template';

export type SearchWorkerRequest = { type: 'start'; runId: number; templateText: string };

export type SearchWorkerMessage =
  | { type: 'issues'; runId: number; issues: TemplateIssue[] }
  | { type: 'progress'; runId: number; progress: SearchProgress }
  | { type: 'done'; runId: number; progress: SearchProgress; stoppedBy: 'budget' | 'exhausted' }
  | { type: 'error'; runId: number; message: string };

export interface SearchProgress {
  evaluated: number;
  budget: number;
  /** Up to `BEST_ROWS` accepted candidates, best score first, with their expanded build text and, per output line, the whole-template line it came from. */
  best: { candidate: SearchCandidate; text: string; lineMap: number[] }[];
  rejected: { kind: CandidateRejection['kind']; count: number }[];
  /** The best accepted score per hole value, over every candidate evaluated so far. */
  holeScores: HoleScores;
}

/** Milliseconds between progress posts. */
export const SEARCH_PROGRESS_INTERVAL = 100;
export const BEST_ROWS = 10;
