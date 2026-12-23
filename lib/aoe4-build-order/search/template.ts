// Build-search templates: paste text with `{expr}` holes, `#search` directive lines and `#if`/`#repeat` blocks.
import type { GameData } from '../data';
import { formatMinSec } from '../format-time';
import type { SpendCategory } from '../model';
import { SECONDS, firstCivLine, quote, textCiv } from '../parse-text';
import { SIM_INPUT_BOUNDS, buildOrderCatalog } from '../schema';
import { textToBuildOrder } from '../text-to-build';

/** One value per declared hole, keyed by hole name. */
export type SearchPoint = Readonly<Record<string, number>>;

/** A declared hole: the values it may take, in the order written, and its starting value. */
export interface SearchHole {
  name: string;
  values: number[];
  start: number;
}

/** A problem that rejects a template; `line` is the 1-based template line. */
export interface TemplateIssue {
  code: 'directive' | 'hole' | 'expr' | 'block' | 'paste' | 'empty';
  message: string;
  line: number;
}

/** The spend term and float penalty of a candidate's score; times in seconds, `times` in the order written. */
export interface ScoreSpec {
  category: SpendCategory;
  times: number[];
  floatWeight: number;
  floatFrom: number;
  floatTo: number;
}

/** The constraints a candidate must meet; `ages` sorted by age ascending, times in seconds. */
export interface SearchConstraints {
  ages: { age: 2 | 3 | 4; by: number }[];
  stallSeconds: number;
}

type Operator = '+' | '-' | '*' | '/' | '==' | '!=' | '<' | '<=' | '>' | '>=' | 'and' | 'or';

// Postfix order, so evaluation needs no recursion however long the expression is.
type ExprItem = { num: number } | { name: string } | { op: Operator };

type TextPart = string | { expr: ExprItem[]; time: boolean };

type TemplateNode =
  | { kind: 'text'; line: number; parts: TextPart[] }
  | { kind: 'if' | 'repeat'; line: number; expr: ExprItem[]; body: TemplateNode[] };

/** A parsed template: plain data, so it survives structuredClone. */
export interface SearchTemplate {
  name: string;
  lines: TemplateNode[];
  holes: SearchHole[];
  durationSeconds: number;
  score: ScoreSpec;
  constraints: SearchConstraints;
  budget: number;
  seed: number;
}

export const SPEND_CATEGORIES: readonly SpendCategory[] = Object.keys({
  villagers: 0,
  military: 0,
  buildings: 0,
  research: 0,
} satisfies Record<SpendCategory, 0>) as SpendCategory[];

export const isSpendCategory = (value: string): value is SpendCategory => (SPEND_CATEGORIES as readonly string[]).includes(value);

const LIMITS = { holes: 16, values: 100, depth: 8, scoreTimes: 8, budget: { min: 1, max: 20000 } };
export const BUDGET_LIMITS = LIMITS.budget;
const DEFAULT_DURATION = 1200;
const DEFAULT_SCORE: Readonly<ScoreSpec> = { category: 'military', times: [900, 1200], floatWeight: 4, floatFrom: 480, floatTo: 960 };
// Lines that write nothing count too, so nested `#repeat` blocks with empty bodies stay bounded; expression
// items count because the template text has no length cap, so one visit can cost as much as its expression.
const MAX_EXPANSION_WORK = 10 * SIM_INPUT_BOUNDS.textChars.max;

const NAME = /^[A-Za-z][A-Za-z0-9]*$/;
const KEYWORDS = new Set(['and', 'or']);
export const INTEGER = /^-?\d+$/;
const DECIMAL = /^\d+(\.\d+)?$/;
const TIME = /^(\d+):(\d\d)$/;
const RANGE = /^(-?\d+)\.\.(-?\d+)$/;
const EXPR_TOKENS = /\d+|[A-Za-z][A-Za-z0-9]*|==|!=|<=|>=|[-+*/()<>]|\S/g;
// A Map, not an object, so a hole-shaped token like `constructor` is never read as an operator.
const PRECEDENCE: ReadonlyMap<string, number> = new Map([
  ['or', 1], ['and', 2], ['==', 3], ['!=', 3], ['<', 3], ['<=', 3], ['>', 3], ['>=', 3], ['+', 4], ['-', 4], ['*', 5], ['/', 5],
]);
const LOGIC_PRECEDENCE = 3;
const SINGLE_DIRECTIVES = new Set(['duration', 'score', 'float', 'stall', 'budget', 'seed', 'name']);

class LineIssue extends Error {
  constructor(
    readonly code: TemplateIssue['code'],
    message: string,
  ) {
    super(message);
  }
}

class ExpandFailure extends Error {}

const directiveError = (message: string) => new LineIssue('directive', message);

/** Reads `#search` arguments in order, throwing a `directive` issue for a missing, wrong or extra one. */
class Args {
  private at = 0;

  constructor(private readonly tokens: readonly string[]) {}

  next(what: string): string {
    const token = this.tokens[this.at++];
    if (token === undefined) throw directiveError(`expected ${what}, got end of line`);
    return token;
  }

  word(expected: string): void {
    const token = this.tokens[this.at++];
    if (token !== expected) throw directiveError(`expected '${expected}', got ${quote(token)}`);
  }

  rest(): string[] {
    const rest = this.tokens.slice(this.at);
    this.at = this.tokens.length;
    return rest;
  }

  end(): void {
    if (this.at < this.tokens.length) throw directiveError(`unexpected ${quote(this.tokens[this.at])}`);
  }
}

function integer(token: string | undefined, what: string): number {
  const value = Number(token);
  if (token === undefined || !INTEGER.test(token) || !Number.isSafeInteger(value)) throw directiveError(`${what} must be an integer, got ${quote(token)}`);
  return value;
}

function seconds(token: string | undefined): number {
  const match = TIME.exec(token ?? '');
  if (match === null || Number(match[2]) >= 60) throw directiveError(`expected a time as m:ss, got ${quote(token)}`);
  const total = Number(match[1]) * 60 + Number(match[2]);
  if (!Number.isSafeInteger(total)) throw directiveError(`time ${quote(token)} is past the safe integer range`);
  return total;
}

/** A template time (`m:ss`) in seconds, or null when the parser would reject it; the range is not checked. */
export function parseTemplateSeconds(text: string): number | null {
  try {
    return seconds(text);
  } catch {
    return null;
  }
}

function within(value: number, min: number, max: number, what: string): number {
  if (value < min || value > max) throw directiveError(`${what} ${value} is outside ${min}..${max}`);
  return value;
}

function rangeValues(match: RegExpExecArray, stepArgs: readonly string[]): number[] {
  const from = integer(match[1], 'a range start');
  const to = integer(match[2], 'a range end');
  let step = 1;
  if (stepArgs.length > 0) {
    if (stepArgs[0] !== 'step' || stepArgs.length !== 2) throw directiveError(`expected 'step <k>' after the range, got ${quote(stepArgs.join(' '))}`);
    step = integer(stepArgs[1], 'a range step');
  }
  if (to < from) throw directiveError(`range ${from}..${to} ends before it starts`);
  if (step <= 0) throw directiveError(`range step ${step} must be above 0`);
  const count = Math.floor((to - from) / step) + 1;
  if (count > LIMITS.values) throw directiveError(`${count} values, more than ${LIMITS.values}`);
  return Array.from({ length: count }, (_, index) => from + index * step);
}

function listValues(spec: readonly string[]): number[] {
  const values = spec.join(' ').split(',').map((token) => token.trim());
  if (values.length > LIMITS.values) throw directiveError(`${values.length} values, more than ${LIMITS.values}`);
  const seen = new Set<number>();
  for (const token of values) {
    const value = integer(token, 'a hole value');
    if (seen.has(value)) throw directiveError(`value ${value} is listed twice`);
    seen.add(value);
  }
  return [...seen];
}

function holeValues(spec: readonly string[]): number[] {
  if (spec.length === 0) throw directiveError('expected the hole values, got end of line');
  const range = RANGE.exec(spec[0]);
  return range === null ? listValues(spec) : rangeValues(range, spec.slice(1));
}

/** Turns expression text into postfix order (shunting-yard), or throws an `expr` issue. */
function compileExpr(source: string, arithmetic: boolean): ExprItem[] {
  const output: ExprItem[] = [];
  const pending: string[] = [];
  let wantOperand = true;
  const fail = (message: string) => new LineIssue('expr', `${message} in ${quote(source.trim())}`);
  if (source.trim() === '') throw new LineIssue('expr', 'missing expression');
  for (const token of source.match(EXPR_TOKENS) ?? []) {
    if (wantOperand) {
      if (token === '(') {
        pending.push(token);
        continue;
      }
      if (INTEGER.test(token)) {
        if (!Number.isSafeInteger(Number(token))) throw fail(`number ${token} is too large`);
        output.push({ num: Number(token) });
      } else if (NAME.test(token) && !KEYWORDS.has(token)) output.push({ name: token });
      else throw fail(`unexpected ${quote(token)}`);
      wantOperand = false;
    } else if (token === ')') {
      while (pending.length > 0 && pending[pending.length - 1] !== '(') output.push({ op: pending.pop() as Operator });
      if (pending.pop() !== '(') throw fail(`unbalanced ')'`);
    } else {
      const precedence = PRECEDENCE.get(token);
      if (precedence === undefined) throw fail(`unexpected ${quote(token)}`);
      if (arithmetic && precedence <= LOGIC_PRECEDENCE) throw fail(`'${token}' is only allowed in #if`);
      while (pending.length > 0 && (PRECEDENCE.get(pending[pending.length - 1]) ?? 0) >= precedence) output.push({ op: pending.pop() as Operator });
      pending.push(token);
      wantOperand = true;
    }
  }
  if (wantOperand) throw fail('expression ends early');
  for (const op of pending.reverse()) {
    if (op === '(') throw fail(`unbalanced '('`);
    output.push({ op: op as Operator });
  }
  return output;
}

function apply(op: Operator, left: number, right: number): number {
  switch (op) {
    case '+': return left + right;
    case '-': return left - right;
    case '*': return left * right;
    case '/':
      if (right === 0) throw new ExpandFailure('division by zero');
      return Math.trunc(left / right);
    case '==': return Number(left === right);
    case '!=': return Number(left !== right);
    case '<': return Number(left < right);
    case '<=': return Number(left <= right);
    case '>': return Number(left > right);
    case '>=': return Number(left >= right);
    case 'and': return Number(left !== 0 && right !== 0);
    case 'or': return Number(left !== 0 || right !== 0);
  }
}

function evaluate(expr: readonly ExprItem[], point: SearchPoint): number {
  const stack: number[] = [];
  for (const item of expr) {
    if ('num' in item) stack.push(item.num);
    else if ('name' in item) stack.push(point[item.name]);
    else {
      const right = stack.pop() as number;
      const value = apply(item.op, stack.pop() as number, right);
      if (!Number.isSafeInteger(value)) throw new ExpandFailure(`value ${value} is past the safe integer range`);
      stack.push(value);
    }
  }
  return stack[0];
}

interface ParseState {
  issues: TemplateIssue[];
  root: TemplateNode[];
  open: Extract<TemplateNode, { kind: 'if' | 'repeat' }>[];
  holes: SearchHole[];
  holeLines: Map<string, number>;
  uses: { name: string; line: number }[];
  seen: Map<string, number>;
  explicit: Set<string>;
  ages: Map<number, number>;
  template: Omit<SearchTemplate, 'lines' | 'holes'>;
}

type LineState = Pick<ParseState, 'root' | 'open' | 'uses'>;

function useNames(state: LineState, expr: ExprItem[], line: number): ExprItem[] {
  for (const item of expr) if ('name' in item) state.uses.push({ name: item.name, line });
  return expr;
}

function textParts(state: LineState, raw: string, line: number): TextPart[] {
  const parts: TextPart[] = [];
  let at = 0;
  for (let open = raw.indexOf('{'); open >= 0; open = raw.indexOf('{', at)) {
    const close = raw.indexOf('}', open + 1);
    if (close < 0) throw new LineIssue('expr', `unclosed '{' in ${quote(raw.trim())}`);
    if (open > at) parts.push(raw.slice(at, open));
    parts.push({ expr: useNames(state, compileExpr(raw.slice(open + 1, close), true), line), time: raw[open - 1] === '@' });
    at = close + 1;
  }
  if (at < raw.length) parts.push(raw.slice(at));
  return parts;
}

function readHole(state: ParseState, args: Args, line: number): void {
  const name = args.next('a hole name');
  if (!NAME.test(name) || KEYWORDS.has(name)) throw directiveError(`hole name ${quote(name)} must be a letter then letters or digits, and not 'and' or 'or'`);
  if (state.holeLines.has(name)) throw directiveError(`hole ${quote(name)} is already declared on line ${state.holeLines.get(name)}`);
  state.holeLines.set(name, line);
  const rest = args.rest();
  const equals = rest.indexOf('=');
  const values = holeValues(equals < 0 ? rest : rest.slice(0, equals));
  let start = values[0];
  if (equals >= 0) {
    if (rest.length !== equals + 2) throw directiveError(`expected one start value after '=', got ${quote(rest.slice(equals + 1).join(' ') || undefined)}`);
    start = integer(rest[equals + 1], 'the start value');
    if (!values.includes(start)) throw directiveError(`start value ${start} is not one of the values of ${quote(name)}`);
  }
  if (state.holes.length >= LIMITS.holes) throw directiveError(`more than ${LIMITS.holes} holes`);
  state.holes.push({ name, values, start });
}

function readScore(state: ParseState, args: Args): void {
  const category = args.next('a spend category');
  if (!isSpendCategory(category)) throw directiveError(`unknown spend category ${quote(category)}, expected one of ${SPEND_CATEGORIES.join(', ')}`);
  args.word('at');
  const times = args.rest();
  if (times.length < 1 || times.length > LIMITS.scoreTimes) throw directiveError(`${times.length} score times, expected 1..${LIMITS.scoreTimes}`);
  state.template.score = { ...state.template.score, category, times: times.map(seconds) };
}

function readFloat(state: ParseState, args: Args): void {
  args.word('weight');
  const weight = args.next('a float weight');
  if (!DECIMAL.test(weight) || !Number.isFinite(Number(weight))) throw directiveError(`float weight must be a number of at least 0, got ${quote(weight)}`);
  args.word('from');
  const from = seconds(args.next('a time'));
  args.word('to');
  const to = seconds(args.next('a time'));
  args.end();
  if (from >= to) throw directiveError(`float window must end after it starts, got ${formatMinSec(from)} to ${formatMinSec(to)}`);
  state.template.score = { ...state.template.score, floatWeight: Number(weight), floatFrom: from, floatTo: to };
}

function readAge(state: ParseState, args: Args, line: number): void {
  const age = integer(args.next('an age'), 'the age');
  if (age !== 2 && age !== 3 && age !== 4) throw directiveError(`age ${age} must be 2, 3 or 4`);
  if (state.ages.has(age)) throw directiveError(`age ${age} already has a deadline on line ${state.ages.get(age)}`);
  args.word('by');
  const by = seconds(args.next('a time'));
  args.end();
  state.ages.set(age, line);
  state.template.constraints.ages.push({ age, by });
}

function readSetting(state: ParseState, word: string, args: Args, text: string): void {
  const { template } = state;
  if (word === 'duration') {
    const { min, max } = SIM_INPUT_BOUNDS.durationSeconds;
    template.durationSeconds = within(seconds(args.next('a time')), min, max, 'duration');
  } else if (word === 'stall') {
    const match = SECONDS.exec(args.next('a stall time'));
    if (match === null) throw directiveError(`stall must be whole seconds like '120s'`);
    template.constraints.stallSeconds = integer(match[1], 'stall');
  } else if (word === 'budget') {
    template.budget = within(integer(args.next('a budget'), 'budget'), LIMITS.budget.min, LIMITS.budget.max, 'budget');
  } else if (word === 'seed') {
    template.seed = integer(args.next('a seed'), 'seed');
  } else {
    template.name = text;
    if (template.name === '') throw directiveError('expected a name, got end of line');
    args.rest();
  }
  args.end();
}

/** A `#search` line: its 1-based line, the word after `#search` (empty when none) and the rest of the line, trimmed. */
export interface SearchDirective {
  line: number;
  word: string;
  args: string;
}

/** Splits a text into its `#search` lines, wherever they sit, and every other line unmodified and in order. */
export function readSearchDirectives(text: string): { directives: SearchDirective[]; rest: string[] } {
  const directives: SearchDirective[] = [];
  const rest: string[] = [];
  text.split('\n').forEach((raw, index) => {
    const trimmed = raw.trim();
    const [head, word = ''] = trimmed.split(/\s+/);
    if (head === '#search') directives.push({ line: index + 1, word, args: trimmed.replace(/^\S+\s*\S*\s*/, '') });
    else rest.push(raw);
  });
  return { directives, rest };
}

function readDirective(state: ParseState, { word, args: text }: SearchDirective, line: number): void {
  const args = new Args(text === '' ? [] : text.split(/\s+/));
  const single = SINGLE_DIRECTIVES.has(word);
  if (single) {
    const first = state.seen.get(word);
    if (first !== undefined) throw directiveError(`second '#search ${word}' line; the first is on line ${first}`);
    state.seen.set(word, line);
  }
  if (word === 'hole') readHole(state, args, line);
  else if (word === 'score') readScore(state, args);
  else if (word === 'float') readFloat(state, args);
  else if (word === 'age') readAge(state, args, line);
  else if (single) readSetting(state, word, args, text);
  else throw directiveError(`unknown '#search' word ${quote(word === '' ? undefined : word)}`);
  if (single) state.explicit.add(word);
}

function readBlockLine(state: LineState, tokens: readonly string[], raw: string, line: number): void {
  const body = state.open.length > 0 ? state.open[state.open.length - 1].body : state.root;
  if (tokens[0] === '#end') {
    if (state.open.pop() === undefined) throw new LineIssue('block', `'#end' with no open block`);
    return;
  }
  const kind = tokens[0] === '#if' ? 'if' : 'repeat';
  const node: TemplateNode = { kind, line, expr: [], body: [] };
  body.push(node);
  state.open.push(node);
  node.expr = useNames(state, compileExpr(raw.replace(/^\s*\S+/, ''), kind === 'repeat'), line);
  if (state.open.length > LIMITS.depth) throw new LineIssue('block', `blocks nest more than ${LIMITS.depth} deep`);
}

function readLine(state: LineState, raw: string, line: number): void {
  const tokens = raw.trim().split(/\s+/);
  const head = tokens[0];
  if (head === '#if' || head === '#repeat' || head === '#end') readBlockLine(state, tokens, raw, line);
  else {
    const body = state.open.length > 0 ? state.open[state.open.length - 1].body : state.root;
    body.push({ kind: 'text', line, parts: head.startsWith('#') ? [raw] : textParts(state, raw, line) });
  }
}

/** For each name used in a body line's `{...}`, `@{...}`, `#if` or `#repeat` expression, its distinct 1-based lines (ascending) and its number of references; a line the grammar rejects on its own counts nothing (each line is read apart from the others, so a block nested too deep still counts). */
export function holeUses(body: string): Map<string, { lines: number[]; count: number }> {
  const found = new Map<string, { lines: number[]; count: number }>();
  body.split('\n').forEach((raw, index) => {
    const line = index + 1;
    const state: LineState = { root: [], open: [], uses: [] };
    try {
      readLine(state, raw, line);
    } catch (error) {
      if (error instanceof LineIssue) return;
      throw error;
    }
    for (const { name } of state.uses) {
      const entry = found.get(name) ?? { lines: [], count: 0 };
      if (entry.lines[entry.lines.length - 1] !== line) entry.lines.push(line);
      entry.count += 1;
      found.set(name, entry);
    }
  });
  return found;
}

/** How many values a hole's values text gives (the text a `#search hole` line carries after the name), or null when the parser rejects it or it is blank. */
export function holeValueCount(valuesText: string): number | null {
  try {
    return holeValues(valuesText.trim().split(/\s+/)).length;
  } catch (error) {
    if (error instanceof LineIssue && error.code === 'directive') return null;
    throw error;
  }
}

/** The number of points the hole rows' values texts make together: null when any text does not parse, 1 for no rows. */
export function combinationCount(valuesTexts: readonly string[]): number | null {
  let product = 1;
  for (const text of valuesTexts) {
    const count = holeValueCount(text);
    if (count === null) return null;
    product *= count;
  }
  return product;
}

// A default that no longer fits is reported on the `duration` line; a written score or float line on its own line.
function fitIssues(state: ParseState): TemplateIssue[] {
  const { durationSeconds, score } = state.template;
  if (state.seen.has('duration') && !state.explicit.has('duration')) return [];
  const late: [string, string, number | undefined][] = [
    ['score', 'score time', score.times.find((at) => at > durationSeconds)],
    ['float', 'float window end', score.floatTo > durationSeconds ? score.floatTo : undefined],
  ];
  const found: TemplateIssue[] = [];
  for (const [word, what, at] of late) {
    const line = state.seen.get(word);
    if (at === undefined || (line !== undefined && !state.explicit.has(word))) continue;
    found.push({
      code: 'directive',
      message: `${line === undefined ? 'default ' : ''}${what} ${formatMinSec(at)} is past the duration ${formatMinSec(durationSeconds)}`,
      line: line ?? state.seen.get('duration') ?? 1,
    });
  }
  return found;
}

function holeIssues(state: ParseState): TemplateIssue[] {
  const found: TemplateIssue[] = [];
  const reported = new Set<string>();
  for (const { name, line } of state.uses) {
    if (state.holeLines.has(name) || reported.has(`${line} ${name}`)) continue;
    reported.add(`${line} ${name}`);
    found.push({ code: 'hole', message: `${quote(name)} is not a declared hole`, line });
  }
  const used = new Set(state.uses.map((use) => use.name));
  for (const hole of state.holes) {
    if (!used.has(hole.name)) found.push({ code: 'hole', message: `hole ${quote(hole.name)} is used nowhere`, line: state.holeLines.get(hole.name) as number });
  }
  return found;
}

function pasteIssues(template: SearchTemplate, data: GameData): TemplateIssue[] {
  const start = Object.fromEntries(template.holes.map((hole) => [hole.name, hole.start]));
  const expanded = expandSearchTemplate(template, start);
  if (!expanded.ok) return [{ code: 'paste', message: `at start point: ${expanded.reason}`, line: 1 }];
  const checked = textToBuildOrder(expanded.text, buildOrderCatalog(data));
  if (checked.ok) return [];
  const templateLine = (line: number) => expanded.lineMap[line - 1] ?? line;
  return checked.issues
    .map((found) => ({
      code: 'paste' as const,
      message: `at start point: ${found.message.replace(/\bline (\d+)\b/g, (_, line: string) => `line ${templateLine(Number(line))}`)}`,
      line: found.line === undefined ? 1 : templateLine(found.line),
    }))
    .sort((a, b) => a.line - b.line);
}

/** Parses a search template in one pass, returning it or its issues sorted by template line; `data` gives the civ the template must have (its `textCiv`) and the catalog for the start-point paste check, which runs only when no other issue was found. */
export function parseSearchTemplate(text: string, data: GameData): { ok: true; template: SearchTemplate } | { ok: false; issues: TemplateIssue[] } {
  const state: ParseState = {
    issues: [],
    root: [],
    open: [],
    holes: [],
    holeLines: new Map(),
    uses: [],
    seen: new Map(),
    explicit: new Set(),
    ages: new Map(),
    template: {
      name: '',
      durationSeconds: DEFAULT_DURATION,
      score: { ...DEFAULT_SCORE, times: [...DEFAULT_SCORE.times] },
      constraints: { ages: [], stallSeconds: 120 },
      budget: 1500,
      seed: 1,
    },
  };
  const directiveAt = new Map(readSearchDirectives(text).directives.map((directive) => [directive.line, directive]));
  text.split('\n').forEach((raw, index) => {
    try {
      const directive = directiveAt.get(index + 1);
      if (directive === undefined) readLine(state, raw, index + 1);
      else readDirective(state, directive, index + 1);
    } catch (error) {
      if (!(error instanceof LineIssue)) throw error;
      state.issues.push({ code: error.code, message: error.message, line: index + 1 });
    }
  });
  for (const node of state.open) state.issues.push({ code: 'block', message: `#${node.kind} block is never closed with '#end'`, line: node.line });
  state.issues.push(...fitIssues(state));
  if (state.holeLines.size === 0) state.issues.push({ code: 'empty', message: "no holes declared; add a '#search hole' line", line: 1 });
  state.issues.push(...holeIssues(state));
  const civ = textCiv(text);
  if (civ !== data.civ) {
    state.issues.push({ code: 'paste', message: `template civ "${civ}" does not match the search data "${data.civ}"`, line: firstCivLine(text) ?? 1 });
  }
  if (state.issues.length > 0) return { ok: false, issues: state.issues.sort((a, b) => a.line - b.line) };
  state.template.constraints.ages.sort((a, b) => a.age - b.age);
  const template: SearchTemplate = { ...state.template, lines: state.root, holes: state.holes };
  const issues = pasteIssues(template, data);
  return issues.length > 0 ? { ok: false, issues } : { ok: true, template };
}

interface Output {
  lines: string[];
  lineMap: number[];
  chars: number;
  work: number;
}

function charge(out: Output, cost: number): void {
  out.work += cost;
  if (out.work > MAX_EXPANSION_WORK) {
    throw new ExpandFailure(`expansion work passes ${MAX_EXPANSION_WORK} (template lines visited plus expression items evaluated)`);
  }
}

function chargedValue(expr: readonly ExprItem[], point: SearchPoint, out: Output): number {
  charge(out, expr.length);
  return evaluate(expr, point);
}

function partText(part: TextPart, point: SearchPoint, line: number, out: Output): string {
  if (typeof part === 'string') return part;
  const value = chargedValue(part.expr, point, out);
  if (!part.time) return String(value);
  if (value < 0) throw new ExpandFailure(`time ${value} on line ${line} is negative`);
  return formatMinSec(value);
}

function writeNodes(nodes: readonly TemplateNode[], point: SearchPoint, out: Output): void {
  for (const node of nodes) {
    charge(out, 1);
    if (node.kind === 'text') {
      const text = node.parts.map((part) => partText(part, point, node.line, out)).join('');
      out.chars += text.length + (out.lines.length > 0 ? 1 : 0);
      if (out.chars > SIM_INPUT_BOUNDS.textChars.max) throw new ExpandFailure(`expanded text passes ${SIM_INPUT_BOUNDS.textChars.max} characters`);
      out.lines.push(text);
      out.lineMap.push(node.line);
    } else if (node.kind === 'if') {
      if (chargedValue(node.expr, point, out) !== 0) writeNodes(node.body, point, out);
    } else {
      const count = chargedValue(node.expr, point, out);
      const { max } = SIM_INPUT_BOUNDS.repeat;
      if (count < 0 || count > max) throw new ExpandFailure(`#repeat count ${count} on line ${node.line} is outside 0..${max}`);
      for (let copy = 0; copy < count; copy += 1) {
        charge(out, 1);
        writeNodes(node.body, point, out);
      }
    }
  }
}

/** Writes a template out for one point; throws for a point that is not on the template's grid, and returns the first failure reason otherwise. */
export function expandSearchTemplate(template: SearchTemplate, point: SearchPoint): { ok: true; text: string; lineMap: number[] } | { ok: false; reason: string } {
  for (const hole of template.holes) {
    const value = Object.hasOwn(point, hole.name) ? point[hole.name] : undefined;
    if (value === undefined || !hole.values.includes(value)) throw new Error(`point gives ${hole.name} = ${value}, not one of its values`);
  }
  const out: Output = { lines: [], lineMap: [], chars: 0, work: 0 };
  try {
    writeNodes(template.lines, point, out);
  } catch (error) {
    if (error instanceof ExpandFailure) return { ok: false, reason: error.message };
    throw error;
  }
  return { ok: true, text: out.lines.join('\n'), lineMap: out.lineMap };
}
