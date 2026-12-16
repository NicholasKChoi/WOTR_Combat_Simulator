// The seeded build search: a line sweep from the start point, then rounds of neighbour and pair moves, then random restarts.
import type { GameData } from '../data';
import type { SimInputs } from '../model';
import { buildOrderCatalog, resolveSimInputs } from '../schema';
import type { BuildOrderCatalog } from '../schema';
import { simulateBuildOrder } from '../simulate';
import { textToBuildOrder } from '../text-to-build';
import { seededRandom } from './random';
import { invalidBreakdown, scoreSearchResult } from './score';
import type { ScoreBreakdown } from './score';
import { expandSearchTemplate } from './template';
import type { SearchPoint, SearchTemplate } from './template';

export interface SearchOptions {
  seed?: number;
  budget?: number;
  onCandidate?: (candidate: SearchCandidate) => void;
  shouldStop?: () => boolean;
}

/** One evaluated point; `index` is its position in `SearchOutcome.candidates`, `improved` whether it became the global best when scored. */
export interface SearchCandidate {
  index: number;
  point: SearchPoint;
  phase: 'start' | 'sweep' | 'neighbour' | 'pair' | 'restart';
  breakdown: ScoreBreakdown;
  improved: boolean;
}

/** What a search found: `best` is null when no candidate was accepted, and `bestText` is its expanded paste text. */
export interface SearchOutcome {
  best: SearchCandidate | null;
  bestText: string | null;
  evaluated: number;
  stoppedBy: 'budget' | 'exhausted' | 'stopped';
  candidates: SearchCandidate[];
}

const MAX_RESTART_DRAWS = 50;
// Down before up, signs for the two holes in declaration order.
const SINGLE_STEPS = [-1, 1] as const;
const PAIR_STEPS = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;

/** Draws index lists (one `random()` per hole, `floor(value x size)`) until one is not yet evaluated; null after 50 evaluated draws. */
export function drawRestartPoint(sizes: number[], random: () => number, isEvaluated: (indices: number[]) => boolean): number[] | null {
  for (let draw = 0; draw < MAX_RESTART_DRAWS; draw += 1) {
    const indices = sizes.map((size) => Math.floor(random() * size));
    if (!isEvaluated(indices)) return indices;
  }
  return null;
}

/** An accepted breakdown beats no holder, a rejected one or a lower score; a rejected one beats nothing. */
function beats(challenger: ScoreBreakdown, holder: ScoreBreakdown | null): boolean {
  if (challenger.score === null) return false;
  return holder === null || holder.score === null || challenger.score > holder.score;
}

class SearchEnd extends Error {
  constructor(readonly reason: SearchOutcome['stoppedBy']) {
    super(reason);
  }
}

class Search {
  readonly candidates: SearchCandidate[] = [];
  best: SearchCandidate | null = null;
  bestText: string | null = null;
  private readonly cache = new Map<string, ScoreBreakdown>();
  private readonly sizes: number[];
  private readonly gridSize: number;
  private readonly random: () => number;
  private readonly catalog: BuildOrderCatalog;
  private readonly inputs: SimInputs;
  private current: number[];
  private currentBreakdown: ScoreBreakdown | null = null;

  constructor(
    private readonly template: SearchTemplate,
    private readonly data: GameData,
    private readonly budget: number,
    seed: number,
    private readonly options: SearchOptions,
  ) {
    this.sizes = template.holes.map((hole) => hole.values.length);
    // Only "grid size <= budget" matters, so the product stops growing once it passes the budget.
    this.gridSize = this.sizes.reduce((product, size) => (product > budget ? product : product * size), 1);
    this.random = seededRandom(seed);
    this.catalog = buildOrderCatalog(data);
    const resolved = resolveSimInputs({ durationSeconds: template.durationSeconds }, data);
    if (!resolved.ok) throw new Error(`search run inputs rejected: ${JSON.stringify(resolved.issues)}`);
    this.inputs = resolved.inputs;
    this.current = template.holes.map((hole) => hole.values.indexOf(hole.start));
  }

  run(): never {
    this.moveTo(this.current, this.evaluate(this.current, 'start'));
    this.sweep();
    for (;;) {
      if (!this.round()) this.restart();
    }
  }

  private sweep(): void {
    this.sizes.forEach((size, hole) => {
      for (let index = 0; index < size; index += 1) this.tryMove(this.current.with(hole, index), 'sweep');
    });
  }

  // Ends at the first strict improvement over the current point, which becomes the current point.
  private round(): boolean {
    for (let hole = 0; hole < this.sizes.length; hole += 1) {
      for (const step of SINGLE_STEPS) {
        const moved = this.shifted([[hole, step]]);
        if (moved !== null && this.tryMove(moved, 'neighbour')) return true;
      }
    }
    const holes = this.sizes.length;
    if (holes < 2) return false;
    for (let draw = 0; draw < 2 * holes; draw += 1) {
      const first = Math.floor(this.random() * holes);
      const other = Math.floor(this.random() * (holes - 1));
      const second = other >= first ? other + 1 : other;
      const [low, high] = first < second ? [first, second] : [second, first];
      for (const [lowStep, highStep] of PAIR_STEPS) {
        const moved = this.shifted([[low, lowStep], [high, highStep]]);
        if (moved !== null && this.tryMove(moved, 'pair')) return true;
      }
    }
    return false;
  }

  private restart(): void {
    if (this.candidates.length >= this.budget) throw new SearchEnd('budget');
    if (this.cache.size >= this.gridSize) throw new SearchEnd('exhausted');
    const drawn = drawRestartPoint(this.sizes, this.random, (indices) => this.cache.has(indices.join(',')));
    if (drawn === null) throw new SearchEnd('exhausted');
    this.moveTo(drawn, this.evaluate(drawn, 'restart'));
  }

  // The current point with each listed hole moved by its step, or null when a move falls off its hole's list.
  private shifted(moves: [hole: number, step: number][]): number[] | null {
    const indices = [...this.current];
    for (const [hole, step] of moves) {
      indices[hole] += step;
      if (indices[hole] < 0 || indices[hole] >= this.sizes[hole]) return null;
    }
    return indices;
  }

  private tryMove(indices: number[], phase: SearchCandidate['phase']): boolean {
    const breakdown = this.evaluate(indices, phase);
    if (!beats(breakdown, this.currentBreakdown)) return false;
    this.moveTo(indices, breakdown);
    return true;
  }

  private moveTo(indices: number[], breakdown: ScoreBreakdown): void {
    this.current = indices;
    this.currentBreakdown = breakdown;
  }

  // A cached point answers from the cache: no budget, no candidate, no stop check.
  private evaluate(indices: number[], phase: SearchCandidate['phase']): ScoreBreakdown {
    const key = indices.join(',');
    const cached = this.cache.get(key);
    if (cached !== undefined) return cached;
    if (this.candidates.length >= this.budget) throw new SearchEnd('budget');
    if (this.options.shouldStop?.() === true) throw new SearchEnd('stopped');
    const point: SearchPoint = Object.fromEntries(this.template.holes.map((hole, at) => [hole.name, hole.values[indices[at]]]));
    const { breakdown, text } = this.score(point);
    const candidate: SearchCandidate = { index: this.candidates.length, point, phase, breakdown, improved: beats(breakdown, this.best?.breakdown ?? null) };
    this.candidates.push(candidate);
    this.cache.set(key, breakdown);
    if (candidate.improved) {
      this.best = candidate;
      this.bestText = text;
    }
    this.options.onCandidate?.(candidate);
    return breakdown;
  }

  private score(point: SearchPoint): { breakdown: ScoreBreakdown; text: string | null } {
    const expanded = expandSearchTemplate(this.template, point);
    if (!expanded.ok) return { breakdown: invalidBreakdown(this.template, expanded.reason), text: null };
    const order = textToBuildOrder(expanded.text, this.catalog);
    if (!order.ok) return { breakdown: invalidBreakdown(this.template, order.issues[0].message), text: null };
    const result = simulateBuildOrder(order.order, this.data, this.inputs);
    return { breakdown: scoreSearchResult(result, this.template), text: expanded.text };
  }
}

/** Runs the seeded search over the template's holes until the budget is spent, no unevaluated restart point is found, or `shouldStop` returns true; keeps nothing between calls. */
export function searchBuilds(template: SearchTemplate, data: GameData, options: SearchOptions = {}): SearchOutcome {
  const search = new Search(template, data, options.budget ?? template.budget, options.seed ?? template.seed, options);
  try {
    return search.run();
  } catch (error) {
    if (!(error instanceof SearchEnd)) throw error;
    return { best: search.best, bestText: search.bestText, evaluated: search.candidates.length, stoppedBy: error.reason, candidates: search.candidates };
  }
}
