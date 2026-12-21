// Paste text <-> BuildOrder, with an optional first `civ: <id>` line naming the civ. Grammar only: ids, bounds and
// cross-field rules are checked by validation.
import { formatMinSec } from './format-time';
import { DEFAULT_CIV, NODE_REFS, isCivId, shortText } from './model';
import type { BuildOrder, BuildOrderIssue, BuildOrderLines, BuildStart, BuildStep, CivId, FiniteNodeRef, NodeRef, ResourceKind, Trigger } from './model';

/** The result of parsing paste text: the order with its line numbers, or syntax issues with the partial order (Build order input). */
export type ParseTextResult =
  | { ok: true; order: BuildOrder; lines: BuildOrderLines }
  | { ok: false; issues: BuildOrderIssue[]; partial: { order: BuildOrder; lines: BuildOrderLines } };

type StepOf<A extends BuildStep['action']> = Extract<BuildStep, { action: A }>;

const PASTED_ORDER_NAME = 'Pasted build order';
// Every pattern is anchored with no nested quantifier over the same characters, so matching is linear.
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Validation classifies whatever follows `#`.
const NODE_TOKEN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:#\S*)?$/;
const INSTANCE_REF = /^([a-z0-9]+(?:-[a-z0-9]+)*)(?:#(\d+))?$/;
const NUMBER = /^\d+$/;
const TIME = /^@(\d+):(\d\d)$/;
const COUNT = /^x(\d+)$/;
export const SECONDS = /^(\d+)s$/;
// \r is whitespace, so a CRLF break needs no separate split and a stray \r never joins a token.
// U+00A0 and U+202F (no-break spaces) arrive from copied web text.
const WHITESPACE = /[ \t\r\u00a0\u202f]+/;

class LineError extends Error {}

export function quote(token: string | undefined): string {
  if (token === undefined) {
    return 'end of line';
  }
  return `'${shortText(token)}'`;
}

class Tokens {
  private index = 0;

  constructor(private readonly tokens: string[]) {}

  peek(): string | undefined {
    return this.tokens[this.index];
  }

  accept(word: string): boolean {
    if (this.peek() !== word) {
      return false;
    }
    this.index++;
    return true;
  }

  optional(pattern: RegExp): RegExpExecArray | null {
    const token = this.peek();
    const match = token === undefined ? null : pattern.exec(token);
    if (match) {
      this.index++;
    }
    return match;
  }

  take(what: string, pattern: RegExp): RegExpExecArray {
    const match = this.optional(pattern);
    if (!match) {
      throw new LineError(`expected ${what}, got ${quote(this.peek())}`);
    }
    return match;
  }

  keyword(word: string): void {
    if (!this.accept(word)) {
      throw new LineError(`expected '${word}', got ${quote(this.peek())}`);
    }
  }

  id(what: string): string {
    return this.take(what, ID)[0];
  }

  node(): NodeRef {
    return this.take('a node name', NODE_TOKEN)[0] as NodeRef;
  }

  number(what: string): number {
    return Number(this.take(what, NUMBER)[0]);
  }

  producer(): { producer: string; instance?: number } {
    const match = this.take('a producer id', INSTANCE_REF);
    return match[2] === undefined ? { producer: match[1] } : { producer: match[1], instance: Number(match[2]) };
  }

  end(): void {
    if (this.peek() !== undefined) {
      throw new LineError(`unexpected token ${quote(this.peek())}`);
    }
  }
}

function withWalk<S extends { walkSeconds?: number }>(t: Tokens, step: S): S {
  if (t.accept('walk')) {
    step.walkSeconds = Number(t.take('walk seconds like 4s', SECONDS)[1]);
  }
  return step;
}

function parseProduce(t: Tokens): BuildStep {
  const unit = t.id('a unit id');
  t.keyword('from');
  const step: StepOf<'produce'> = { action: 'produce', ...t.producer(), unit };
  const count = t.optional(COUNT);
  if (count) {
    step.count = Number(count[1]);
  }
  if (t.accept('->')) {
    step.rally = t.node();
  }
  return withWalk(t, step);
}

function parsePause(t: Tokens): BuildStep {
  return { action: 'pause', ...t.producer() };
}

function parseBuild(t: Tokens): BuildStep {
  const building = t.id('a building id');
  const builders = t.accept('with') ? t.number('a builder count') : undefined;
  t.keyword('from');
  const step: StepOf<'build'> = { action: 'build', building, from: t.node() };
  if (builders !== undefined) {
    step.builders = builders;
  }
  if (t.accept('then')) {
    step.then = t.node();
  }
  return withWalk(t, step);
}

function parseResearch(t: Tokens): BuildStep {
  const step: StepOf<'research'> = { action: 'research', tech: t.id('a technology id') };
  if (t.accept('at')) {
    step.at = t.id('a building id');
  }
  return step;
}

function parseMove(t: Tokens): BuildStep {
  const count = t.accept('all') ? 'all' : t.number('a villager count or all');
  const from = t.node();
  t.keyword('to');
  const step: StepOf<'move'> = { action: 'move', count, from, to: t.node() };
  return withWalk(t, step);
}

function parseRally(t: Tokens): BuildStep {
  const ref = t.producer();
  t.keyword('->');
  const step: StepOf<'rally'> = { action: 'rally', ...ref, to: t.node() };
  return withWalk(t, step);
}

const ACTIONS = new Map<string, (t: Tokens) => BuildStep>([
  ['produce', parseProduce],
  ['pause', parsePause],
  ['build', parseBuild],
  ['research', parseResearch],
  ['move', parseMove],
  ['rally', parseRally],
]);

interface ParsedTrigger {
  trigger?: Trigger;
  reaction?: true;
}

function parseDepleted(t: Tokens, node: string): Trigger {
  t.keyword('runs');
  t.keyword('out');
  return { kind: 'depleted', node: node as FiniteNodeRef };
}

function parseWhen(t: Tokens): ParsedTrigger {
  const name = t.take('a node or resource name', NODE_TOKEN)[0];
  if (t.accept('>=')) {
    if (!ID.test(name)) {
      throw new LineError(`expected a resource id, got ${quote(name)}`);
    }
    return { trigger: { kind: 'bank', resource: name as ResourceKind, atLeast: t.number('an amount') } };
  }
  if (t.peek() === '>') {
    throw new LineError(`only '>=' is supported, got '>'`);
  }
  return { trigger: parseDepleted(t, name) };
}

function parseWhenever(t: Tokens): ParsedTrigger {
  const name = t.optional(NODE_TOKEN)?.[0];
  if (name === undefined || t.peek() !== 'runs') {
    throw new LineError('whenever takes only `<node> runs out`');
  }
  return { trigger: parseDepleted(t, name), reaction: true };
}

function parseTrigger(t: Tokens): ParsedTrigger {
  if (t.peek()?.startsWith('@')) {
    const match = t.take('a time like @1:30', TIME);
    const seconds = Number(match[2]);
    if (seconds > 59) {
      throw new LineError(`seconds over 59 in ${quote(match[0])}`);
    }
    return { trigger: { kind: 'time', seconds: Number(match[1]) * 60 + seconds } };
  }
  if (t.accept('at')) {
    const count = t.number('a villager count');
    t.keyword('vils');
    return { trigger: { kind: 'villagers', count } };
  }
  if (t.accept('when')) {
    return parseWhen(t);
  }
  if (t.accept('whenever')) {
    return parseWhenever(t);
  }
  return {};
}

function parseAction(t: Tokens, { trigger, reaction }: ParsedTrigger): BuildStep {
  const word = t.peek();
  const parse = word === undefined ? undefined : ACTIONS.get(word);
  if (!parse) {
    throw new LineError(`expected ${trigger ? 'an action' : 'a trigger or action'}, got ${quote(word)}`);
  }
  t.accept(word!);
  const step = parse(t);
  const repeat = word === 'produce' ? null : t.optional(COUNT);
  if (repeat) {
    step.repeat = Number(repeat[1]);
  }
  if (t.accept('skip')) {
    t.keyword('after');
    step.skipAfterSeconds = Number(t.take('skip seconds like 30s', SECONDS)[1]);
  }
  if (!trigger) {
    return step;
  }
  return reaction ? { trigger, reaction, ...step } : { trigger, ...step };
}

function parseStart(t: Tokens): BuildStart {
  const start: BuildStart = {};
  while (NUMBER.test(t.peek() ?? '')) {
    const count = t.number('a villager count');
    const node = t.node();
    start.villagers ??= {};
    if (Object.hasOwn(start.villagers, node)) {
      throw new LineError(`repeated start node ${quote(node)}`);
    }
    start.villagers[node] = count;
  }
  if (t.accept('->')) {
    start.rally = t.node();
  }
  if (start.villagers === undefined && start.rally === undefined) {
    throw new LineError(`expected a villager count or '->' after 'start', got ${quote(t.peek())}`);
  }
  return start;
}

const CIV_WORD = 'civ:';

type LineKind = 'skipped' | 'civ' | 'content';

function textLineTokens(text: string): string[][] {
  return text.split('\n').map((raw) => raw.split(WHITESPACE).filter((token) => token !== ''));
}

// Lexical only, so a line that fails to parse, or a search-template step holding `{...}` holes, is still content.
function lineKind(tokens: readonly string[]): LineKind {
  if (tokens.length === 0 || tokens[0].startsWith('#')) {
    return 'skipped';
  }
  return tokens[0] === CIV_WORD ? 'civ' : 'content';
}

interface CivScan {
  civ: CivId;
  line?: number;
  problems: Map<number, string>;
}

function civLineProblem(tokens: readonly string[], sawCivLine: boolean, sawContent: boolean): string | undefined {
  if (sawCivLine) {
    return 'only one civ line is allowed';
  }
  if (sawContent) {
    return 'the civ line must come before the start line and every step';
  }
  if (tokens.length < 2) {
    return `expected a civ id, got ${quote(undefined)}`;
  }
  if (tokens.length > 2) {
    return `unexpected token ${quote(tokens[2])}`;
  }
  return isCivId(tokens[1]) ? undefined : `unknown civ "${shortText(tokens[1])}"`;
}

function scanCivLines(lines: readonly string[][]): CivScan {
  const scan: CivScan = { civ: DEFAULT_CIV, problems: new Map() };
  let sawCivLine = false;
  let sawContent = false;
  lines.forEach((tokens, index) => {
    const kind = lineKind(tokens);
    sawContent ||= kind === 'content';
    if (kind !== 'civ') {
      return;
    }
    const problem = civLineProblem(tokens, sawCivLine, sawContent);
    sawCivLine = true;
    if (problem !== undefined) {
      scan.problems.set(index + 1, problem);
    } else {
      scan.civ = tokens[1] as CivId;
      scan.line = index + 1;
    }
  });
  return scan;
}

/** The civ parseBuildOrderText puts on the order for this text, read without a full parse; DEFAULT_CIV when no civ line is accepted (Build order input). */
export function textCiv(text: string): CivId {
  return scanCivLines(textLineTokens(text)).civ;
}

/** The 1-based line of the first line whose first token is `civ:`, accepted or not, or undefined when there is none. */
export function firstCivLine(text: string): number | undefined {
  const index = textLineTokens(text).findIndex((tokens) => lineKind(tokens) === 'civ');
  return index < 0 ? undefined : index + 1;
}

/** Parses paste text, an optional first `civ:` line then one step per line, into a BuildOrder with its source line numbers; grammar errors are `syntax` issues (Build order input). */
export function parseBuildOrderText(text: string): ParseTextResult {
  const steps: BuildStep[] = [];
  const lines: BuildOrderLines = { steps: [] };
  const issues: BuildOrderIssue[] = [];
  let start: BuildStart | undefined;
  let sawStart = false;
  let sawStep = false;
  const tokenLines = textLineTokens(text);
  const civ = scanCivLines(tokenLines);
  if (civ.line !== undefined) {
    lines.civ = civ.line;
  }

  tokenLines.forEach((tokens, index) => {
    const line = index + 1;
    const kind = lineKind(tokens);
    if (kind === 'skipped') {
      return;
    }
    if (kind === 'civ') {
      const problem = civ.problems.get(line);
      if (problem !== undefined) {
        issues.push({ code: 'syntax', message: `line ${line}: ${problem}`, line });
      }
      return;
    }
    let isStart = false;
    try {
      const t = new Tokens(tokens);
      const parsedTrigger = parseTrigger(t);
      if (t.accept('start')) {
        isStart = true;
        if (parsedTrigger.trigger) {
          throw new LineError(`'start' takes no trigger, got ${quote(tokens[0])}`);
        }
        if (sawStart) {
          throw new LineError(`second 'start' line`);
        }
        if (sawStep) {
          throw new LineError(`'start' must come before every step`);
        }
        const parsed = parseStart(t);
        if (t.peek() === 'skip') {
          throw new LineError(`'start' takes no 'skip after'`);
        }
        t.end();
        start = parsed;
        lines.start = line;
      } else {
        const step = parseAction(t, parsedTrigger);
        t.end();
        steps.push(step);
        lines.steps.push(line);
        sawStep = true;
      }
    } catch (error) {
      if (!(error instanceof LineError)) {
        throw error;
      }
      issues.push({ code: 'syntax', message: `line ${line}: ${error.message}`, line });
    }
    sawStart ||= isStart;
  });

  const order: BuildOrder = { civ: civ.civ, name: PASTED_ORDER_NAME, steps };
  if (start !== undefined) {
    order.start = start;
  }
  if (issues.length > 0) {
    return { ok: false, issues, partial: { order, lines } };
  }
  return { ok: true, order, lines };
}

function repeatWord(step: BuildStep): string | undefined {
  return step.repeat === undefined ? undefined : `x${step.repeat}`;
}

function words(...parts: (string | undefined)[]): string {
  return parts.filter((part) => part !== undefined).join(' ');
}

function ref(producer: string, instance: number | undefined): string {
  return instance === undefined ? producer : `${producer}#${instance}`;
}

function walk(seconds: number | undefined): string | undefined {
  return seconds === undefined ? undefined : `walk ${seconds}s`;
}

function formatStart(start: BuildStart): string | undefined {
  const villagers = start.villagers ?? {};
  const parts = NODE_REFS.filter((node) => villagers[node] !== undefined).map((node) => `${villagers[node]} ${node}`);
  if (start.rally !== undefined) {
    parts.push(`-> ${start.rally}`);
  }
  return parts.length > 0 ? `start ${parts.join(' ')}` : undefined;
}

function formatTrigger(step: BuildStep): string | undefined {
  const trigger = step.trigger;
  switch (trigger?.kind) {
    case 'time':
      return `@${formatMinSec(trigger.seconds)}`;
    case 'villagers':
      return `at ${trigger.count} vils`;
    case 'depleted':
      return `${step.reaction === true ? 'whenever' : 'when'} ${trigger.node} runs out`;
    case 'bank':
      return `when ${trigger.resource} >= ${trigger.atLeast}`;
    default:
      return undefined;
  }
}

function formatAction(step: BuildStep): string {
  switch (step.action) {
    case 'produce':
      return words(
        'produce',
        step.unit,
        'from',
        ref(step.producer, step.instance),
        step.count === undefined ? undefined : `x${step.count}`,
        step.rally === undefined ? undefined : `-> ${step.rally}`,
        walk(step.walkSeconds),
      );
    case 'pause':
      return words('pause', ref(step.producer, step.instance), repeatWord(step));
    case 'build':
      return words(
        'build',
        step.building,
        step.builders === undefined ? undefined : `with ${step.builders}`,
        'from',
        step.from,
        step.then === undefined ? undefined : `then ${step.then}`,
        walk(step.walkSeconds),
        repeatWord(step),
      );
    case 'research':
      return words('research', step.tech, step.at === undefined ? undefined : `at ${step.at}`, repeatWord(step));
    case 'move':
      return words('move', String(step.count), step.from, 'to', step.to, walk(step.walkSeconds), repeatWord(step));
    case 'rally':
      return words('rally', ref(step.producer, step.instance), '->', step.to, walk(step.walkSeconds), repeatWord(step));
    default:
      return String((step as { action?: unknown }).action);
  }
}

/** Formats one step as its paste line, trigger first and any `skip after` last (Build order input). */
export function formatBuildStep(step: BuildStep): string {
  const skip = step.skipAfterSeconds === undefined ? undefined : `skip after ${step.skipAfterSeconds}s`;
  return words(formatTrigger(step), formatAction(step), skip);
}

/** Formats a BuildOrder as paste text, one line per step; a civ other than DEFAULT_CIV is written as a first `civ:` line, and English is omitted. Total: never throws. Numbers print as String(n), so only non-negative integer orders re-parse equal (Build order input). */
export function formatBuildOrderText(order: BuildOrder): string {
  const out: string[] = [];
  if (order.civ !== DEFAULT_CIV) {
    out.push(`${CIV_WORD} ${order.civ}`);
  }
  const start = order.start === undefined ? undefined : formatStart(order.start);
  if (start !== undefined) {
    out.push(start);
  }
  for (const step of order.steps) {
    out.push(formatBuildStep(step));
  }
  return out.join('\n');
}
