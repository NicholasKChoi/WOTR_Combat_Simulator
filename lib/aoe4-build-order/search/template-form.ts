// The search form: writes its fields as `#search` lines, joins them to a template body, reads `#search` lines back into the form and maps parser issues to a field or body line.
import type { SpendCategory } from '../model';
import { shortText } from '../model';
import { SECONDS } from '../parse-text';
import { isSpendCategory, readSearchDirectives } from './template';
import type { SearchDirective, TemplateIssue } from './template';

/** One hole row: `values` is `5..10`, `4..24 step 2` or `0,240,300`; an empty `start` means the first value. */
export interface SearchFormHole {
  name: string;
  values: string;
  start: string;
}

/** Every text field holds the text as typed; nothing checks it until the parser decides validity at Run. */
export interface SearchForm {
  holes: SearchFormHole[];
  durationText: string;
  category: SpendCategory;
  scoreTimes: string;
  floatWeight: string;
  floatFrom: string;
  floatTo: string;
  ageBy: { 2: string; 3: string; 4: string };
  stallSeconds: string;
  budget: string;
  seed: string;
  name: string;
}

/** The values the parser uses for a template that omits the line. */
export const DEFAULT_SEARCH_FORM: SearchForm = {
  holes: [],
  durationText: '20:00',
  category: 'military',
  scoreTimes: '15:00 20:00',
  floatWeight: '4',
  floatFrom: '8:00',
  floatTo: '16:00',
  ageBy: { 2: '', 3: '', 4: '' },
  stallSeconds: '120',
  budget: '1500',
  seed: '1',
  name: '',
};

export type TemplateIssueLocation = { where: 'form'; field: keyof SearchForm | 'hole'; hole?: number } | { where: 'body'; line: number };

type FormLocation = Extract<TemplateIssueLocation, { where: 'form' }>;
type FloatField = 'floatWeight' | 'floatFrom' | 'floatTo';

const FLOAT_FIELDS: readonly FloatField[] = ['floatWeight', 'floatFrom', 'floatTo'];
const AGES = [2, 3, 4] as const;

export const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();
const joinWords = (...words: string[]) => words.filter((word) => word !== '').join(' ');

/** The `#search` line each set field writes, in order, with the field it came from; the float line is located at `floatWeight` first. */
function formLayout(form: SearchForm): { line: string; location: FormLocation }[] {
  const layout: { line: string; location: FormLocation }[] = [];
  const add = (field: FormLocation['field'], words: string[], hole?: number) =>
    layout.push({ line: joinWords('#search', ...words), location: hole === undefined ? { where: 'form', field } : { where: 'form', field, hole } });
  const name = tidy(form.name);
  if (name !== '') add('name', ['name', name]);
  form.holes.forEach((row, index) => {
    const [holeName, values, start] = [tidy(row.name), tidy(row.values), tidy(row.start)];
    if (holeName === '' && values === '') return;
    add('hole', ['hole', holeName, values, ...(start === '' ? [] : ['=', start])], index);
  });
  add('durationText', ['duration', tidy(form.durationText)]);
  add('scoreTimes', ['score', form.category, 'at', ...form.scoreTimes.split(/[\s,]+/).filter((time) => time !== '')]);
  add('floatWeight', ['float', 'weight', tidy(form.floatWeight), 'from', tidy(form.floatFrom), 'to', tidy(form.floatTo)]);
  for (const age of AGES) {
    const by = tidy(form.ageBy[age]);
    if (by !== '') add('ageBy', ['age', String(age), 'by', by]);
  }
  add('stallSeconds', ['stall', `${tidy(form.stallSeconds)}s`]);
  add('budget', ['budget', tidy(form.budget)]);
  add('seed', ['seed', tidy(form.seed)]);
  return layout;
}

/** One `#search` line per set field, in the order name, holes, duration, score, float, ages, stall, budget, seed. */
export function searchFormLines(form: SearchForm): string[] {
  return formLayout(form).map((entry) => entry.line);
}

/** The form lines then the body; body line `n` is template line `formLines + n`. */
export function composeSearchTemplate(form: SearchForm, body: string): { text: string; formLines: number } {
  const lines = searchFormLines(form);
  return { text: [...lines, body].join('\n'), formLines: lines.length };
}

type Reader = (form: SearchForm, tokens: string[], args: string) => boolean;

function readHoleLine(form: SearchForm, [name, ...rest]: string[]): boolean {
  const equals = rest.indexOf('=');
  const values = equals < 0 ? rest : rest.slice(0, equals);
  const after = equals < 0 ? [] : rest.slice(equals + 1);
  if (name === undefined || values.length === 0 || (equals >= 0 && after.length !== 1)) return false;
  const row = { name, values: values.join(' '), start: after[0] ?? '' };
  const at = form.holes.findIndex((hole) => hole.name.trim() === name);
  if (at < 0) form.holes.push(row);
  else form.holes[at] = row;
  return true;
}

function readScoreLine(form: SearchForm, [category, at, ...times]: string[]): boolean {
  if (category === undefined || !isSpendCategory(category) || at !== 'at' || times.length === 0) return false;
  form.category = category;
  form.scoreTimes = times.join(' ');
  return true;
}

function readFloatLine(form: SearchForm, tokens: string[]): boolean {
  const [weightWord, weight, fromWord, from, toWord, to] = tokens;
  if (tokens.length !== 6 || weightWord !== 'weight' || fromWord !== 'from' || toWord !== 'to') return false;
  Object.assign(form, { floatWeight: weight, floatFrom: from, floatTo: to });
  return true;
}

function readAgeLine(form: SearchForm, tokens: string[]): boolean {
  const [age, byWord, by] = tokens;
  const found = AGES.find((candidate) => String(candidate) === age);
  if (tokens.length !== 3 || found === undefined || byWord !== 'by') return false;
  form.ageBy[found] = by;
  return true;
}

function readStallLine(form: SearchForm, tokens: string[]): boolean {
  const match = tokens.length === 1 ? SECONDS.exec(tokens[0]) : null;
  if (match === null) return false;
  form.stallSeconds = match[1];
  return true;
}

const oneToken = (field: 'durationText' | 'budget' | 'seed'): Reader => (form, tokens) => {
  if (tokens.length !== 1) return false;
  form[field] = tokens[0];
  return true;
};

const READERS: Readonly<Record<string, Reader>> = {
  hole: readHoleLine,
  score: readScoreLine,
  float: readFloatLine,
  age: readAgeLine,
  stall: readStallLine,
  duration: oneToken('durationText'),
  budget: oneToken('budget'),
  seed: oneToken('seed'),
  name: (form, _tokens, args) => {
    if (args === '') return false;
    form.name = args;
    return true;
  },
};

function readDirectiveIntoForm(form: SearchForm, { word, args }: SearchDirective): boolean {
  const read = Object.hasOwn(READERS, word) ? READERS[word] : undefined;
  return read !== undefined && read(form, args === '' ? [] : args.split(/\s+/), args);
}

export function copySearchForm(form: SearchForm): SearchForm {
  return { ...form, holes: form.holes.map((hole) => ({ ...hole })), ageBy: { ...form.ageBy } };
}

/** Moves each readable `#search` line of the body into its form field; an unreadable line stays in the body and is reported at its body line. */
export function importSearchDirectives(form: SearchForm, body: string): { form: SearchForm; body: string; issues: TemplateIssue[] } {
  const next = copySearchForm(form);
  const moved = new Set<number>();
  const issues: TemplateIssue[] = [];
  for (const directive of readSearchDirectives(body).directives) {
    if (readDirectiveIntoForm(next, directive)) moved.add(directive.line);
    else {
      issues.push({
        code: 'directive',
        message: `the form cannot read this '#search ${shortText(directive.word)}' line; it stays in the template`,
        line: directive.line,
      });
    }
  }
  const kept = body.split('\n').filter((_, index) => !moved.has(index + 1));
  return { form: next, body: kept.join('\n'), issues };
}

function quotedToken(message: string): string | undefined {
  const match = /(?:got|unexpected) '(.*)'$|^time '(.*)' is past/.exec(message);
  return match === null ? undefined : (match[1] ?? match[2]);
}

function holdsToken(field: string, quoted: string): boolean {
  return field.split(/\s+/).some((token) => shortText(token) === quoted);
}

// The parser's float messages point at a token, not at a form field; an empty field shifts the tokens, so it is checked first.
function floatField(form: SearchForm, message: string): FloatField {
  const empty = FLOAT_FIELDS.find((field) => form[field].trim() === '');
  if (empty !== undefined) return empty;
  if (/^float window (must end|end )/.test(message)) return 'floatTo';
  if (/^(float weight|expected a float weight)/.test(message)) return 'floatWeight';
  const quoted = quotedToken(message);
  if (quoted !== undefined && holdsToken(form.floatFrom.trim(), quoted)) return 'floatFrom';
  if (quoted !== undefined && holdsToken(form.floatTo.trim(), quoted)) return 'floatTo';
  return 'floatWeight';
}

/** Maps an issue on the composed template to the form field or body line it came from. */
export function locateTemplateIssue(issue: TemplateIssue, formLines: number, form: SearchForm): TemplateIssueLocation {
  if (issue.line > formLines) return { where: 'body', line: issue.line - formLines };
  const entry = issue.code === 'empty' || issue.code === 'paste' ? undefined : formLayout(form)[issue.line - 1];
  if (entry === undefined) return { where: 'form', field: 'holes' };
  if (entry.location.field === 'floatWeight') return { where: 'form', field: floatField(form, issue.message) };
  return entry.location;
}

/** The issue's message with each `line <k>` past the form lines shown as the body line `k - formLines`. */
export function bodyIssueMessage(issue: TemplateIssue, formLines: number): string {
  return issue.message.replace(/\bline (\d+)\b/g, (whole, line: string) => (Number(line) > formLines ? `line ${Number(line) - formLines}` : whole));
}
