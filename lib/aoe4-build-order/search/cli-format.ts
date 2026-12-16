// The build-search command line: argument parsing, log and summary text, and the save request. Browser-safe: no node:*, fs or process.
import { formatMinSec } from '../format-time';
import { SAVED_NAME_MAX_CHARS } from '../saved-builds';
import type { CandidateRejection, ScoreBreakdown } from './score';
import type { SearchCandidate, SearchOutcome } from './optimize';
import type { SearchTemplate } from './template';

export const DEFAULT_SITE = 'https://wotr-combat-simulator-gamma.vercel.app';
export const BUDGET_RANGE = { min: 1, max: 20000 };
export const USAGE = 'usage: npm run build-search -- <template file> [--seed N] [--budget N] [--save [name]] [--site URL] [--quiet]';

export interface CliOptions {
  templatePath: string;
  seed: number | undefined;
  budget: number | undefined;
  /** Present when `--save` was given; `name` is null when it had no name. */
  save: { name: string | null } | null;
  site: string;
  quiet: boolean;
}

export type ParsedArguments = { ok: true; options: CliOptions } | { ok: false; message: string };

function parseInteger(flag: string, text: string): { ok: true; value: number } | { ok: false; message: string } {
  const value = Number(text);
  if (!/^-?\d+$/.test(text) || !Number.isSafeInteger(value)) return { ok: false, message: `${flag} must be an integer, got '${text}'` };
  return { ok: true, value };
}

function parseSaveName(name: string): { ok: true; name: string } | { ok: false; message: string } {
  const trimmed = name.trim();
  if (trimmed.length === 0) return { ok: false, message: '--save name must not be blank' };
  if (trimmed.length > SAVED_NAME_MAX_CHARS) return { ok: false, message: `--save name is ${trimmed.length} characters, more than ${SAVED_NAME_MAX_CHARS}` };
  return { ok: true, name: trimmed };
}

/** Reads `<template file> [--seed N] [--budget N] [--save [name]] [--site URL] [--quiet]`; `--save` takes the next token as its name unless that starts with `--`. */
export function parseCliArguments(argv: readonly string[]): ParsedArguments {
  const positionals: string[] = [];
  const options: CliOptions = { templatePath: '', seed: undefined, budget: undefined, save: null, site: DEFAULT_SITE, quiet: false };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith('--')) {
      positionals.push(token);
      continue;
    }
    if (token === '--quiet') {
      options.quiet = true;
      continue;
    }
    const next = argv[index + 1];
    const hasValue = next !== undefined && !next.startsWith('--');
    if (token === '--save') {
      const named = hasValue ? parseSaveName(next) : null;
      if (named?.ok === false) return named;
      options.save = { name: named?.name ?? null };
      if (hasValue) index += 1;
      continue;
    }
    if (token !== '--seed' && token !== '--budget' && token !== '--site') return { ok: false, message: `unknown flag ${token}` };
    if (!hasValue) return { ok: false, message: `${token} needs a value` };
    index += 1;
    if (token === '--site') {
      options.site = next.replace(/\/+$/, '');
      continue;
    }
    const parsed = parseInteger(token, next);
    if (!parsed.ok) return parsed;
    if (token === '--seed') options.seed = parsed.value;
    else if (parsed.value < BUDGET_RANGE.min || parsed.value > BUDGET_RANGE.max) return { ok: false, message: `--budget must be ${BUDGET_RANGE.min}..${BUDGET_RANGE.max}, got ${parsed.value}` };
    else options.budget = parsed.value;
  }
  if (positionals.length !== 1) return { ok: false, message: positionals.length === 0 ? 'missing template file' : `expected one template file, got ${positionals.length}` };
  options.templatePath = positionals[0];
  return { ok: true, options };
}

function number(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function pointText(point: SearchCandidate['point'], template: SearchTemplate): string {
  return template.holes.map((hole) => `${hole.name}=${point[hole.name]}`).join(' ');
}

function rejectionText(rejection: CandidateRejection): string {
  if (rejection.kind === 'invalid') return `rejected invalid: ${rejection.reason}`;
  if (rejection.kind === 'age') {
    const reached = rejection.reachedAt === null ? 'not reached' : `reached ${formatMinSec(rejection.reachedAt)}`;
    return `rejected age ${rejection.age}: ${reached}, deadline ${formatMinSec(rejection.deadline)}`;
  }
  return `rejected stall step ${rejection.step} armed ${formatMinSec(rejection.armedAt)} waiting on ${rejection.waitingOn ?? 'unknown'}`;
}

function spendText(breakdown: ScoreBreakdown): string {
  return breakdown.spendTerms.map((term) => number(term.spent)).join('+');
}

/** One log line: `#index phase A=1 B=2 | score 100 (spend 60+40, float -5)` or `| rejected <kind and details>`. */
export function candidateLine(candidate: SearchCandidate, template: SearchTemplate): string {
  const { breakdown } = candidate;
  const outcome =
    breakdown.rejection === null
      ? `score ${number(breakdown.score ?? 0)} (${template.score.category} ${spendText(breakdown)}, float ${number(-breakdown.floatPenalty)})`
      : rejectionText(breakdown.rejection);
  return `#${candidate.index} ${candidate.phase} ${pointText(candidate.point, template)} | ${outcome}`;
}

/** The kinds of rejection across the candidates with their counts, most common first. */
export function rejectionTally(candidates: readonly SearchCandidate[]): { kind: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const { breakdown } of candidates) {
    if (breakdown.rejection !== null) counts.set(breakdown.rejection.kind, (counts.get(breakdown.rejection.kind) ?? 0) + 1);
  }
  return [...counts].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count);
}

function endLines(outcome: SearchOutcome): string[] {
  return [`evaluated: ${outcome.evaluated}`, `stopped by: ${outcome.stoppedBy}`];
}

/** The summary of a search with a best: its point, score terms, age times, the evaluated count, the stop reason and the best build text. */
export function summaryLines(outcome: SearchOutcome & { best: SearchCandidate; bestText: string }, template: SearchTemplate): string[] {
  const { breakdown } = outcome.best;
  return [
    ...(template.name === '' ? [] : [`template: ${template.name}`]),
    `best point (#${outcome.best.index}): ${pointText(outcome.best.point, template)}`,
    `score: ${number(breakdown.score ?? 0)}`,
    ...breakdown.spendTerms.map((term) => `  ${template.score.category} at ${formatMinSec(term.at)}: ${number(term.spent)}`),
    `  float penalty: ${number(breakdown.floatPenalty)}`,
    ...breakdown.ages.map(({ age, reachedAt }) => `age ${age}: ${reachedAt === null ? 'not reached' : formatMinSec(reachedAt)}`),
    ...endLines(outcome),
    'best build:',
    outcome.bestText,
  ];
}

/** The summary of a search with no best: why it stopped and each rejection kind with its count. */
export function noBestLines(outcome: SearchOutcome): string[] {
  return ['no candidate passed the constraints', ...endLines(outcome), ...rejectionTally(outcome.candidates).map(({ kind, count }) => `  ${kind}: ${count}`)];
}

/** The name a saved build gets: the `--save` name, else the template's, else the template file's name, cut to the saved-name cap. */
export function saveName(explicit: string | null, template: SearchTemplate, templatePath: string): string {
  const fileName = templatePath.split('/').at(-1) ?? templatePath;
  return (explicit ?? (template.name === '' ? fileName : template.name)).slice(0, SAVED_NAME_MAX_CHARS);
}

/** The subset of `fetch` the save call uses, so a test passes a stub. */
export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ status: number; text(): Promise<string>; headers: { get(name: string): string | null } }>;

export type SaveResult = { ok: true; lines: string[] } | { ok: false; lines: string[] };

function isCreatedBody(body: unknown): body is { id: string; path: string; editSecret: string } {
  if (typeof body !== 'object' || body === null) return false;
  const found = body as Record<string, unknown>;
  return (
    typeof found.id === 'string' &&
    typeof found.path === 'string' &&
    typeof found.editSecret === 'string' &&
    typeof found.revision === 'number' &&
    typeof found.updatedAt === 'string'
  );
}

function parsedJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** POSTs a named build to `<site>/api/aoe4-build-order/named-builds` once; a 201 with the create-response keys succeeds, anything else is a failure with its status and body or error. */
export async function saveNamedBuild(fetchImpl: FetchLike, site: string, body: unknown): Promise<SaveResult> {
  try {
    const response = await fetchImpl(`${site}/api/aoe4-build-order/named-builds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    const created = parsedJson(text);
    if (response.status === 201 && isCreatedBody(created)) return { ok: true, lines: [`saved: ${site}${created.path}`, `edit secret: ${created.editSecret}`] };
    const retryAfter = response.headers.get('Retry-After');
    return { ok: false, lines: [`save failed: HTTP ${response.status}`, ...(retryAfter === null ? [] : [`Retry-After: ${retryAfter}`]), text] };
  } catch (error) {
    return { ok: false, lines: [`save failed: ${error instanceof Error ? error.message : String(error)}`] };
  }
}
