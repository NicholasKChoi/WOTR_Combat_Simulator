// The whole build-search command with its input and output injected, so it runs without a process. Browser-safe.
import type { GameData } from '../data';
import type { CivId } from '../model';
import { textCiv } from '../parse-text';
import { buildOrderCatalog } from '../schema';
import { textToBuildOrder } from '../text-to-build';
import { USAGE, candidateLine, noBestLines, parseCliArguments, saveName, saveNamedBuild, summaryLines } from './cli-format';
import type { CliOptions, FetchLike } from './cli-format';
import { searchBuilds } from './optimize';
import { parseSearchTemplate } from './template';

export interface CliIo {
  /** Returns the file's text; throws when it cannot be read. */
  readFile(path: string): string;
  write(line: string): void;
  fetch: FetchLike;
}

export const EXIT = { ok: 0, templateIssues: 1, usage: 2, noBest: 3, saveFailed: 4 } as const;

function readTemplateText(options: CliOptions, io: CliIo): { ok: true; text: string } | { ok: false; message: string } {
  try {
    return { ok: true, text: io.readFile(options.templatePath) };
  } catch (error) {
    return { ok: false, message: `cannot read ${options.templatePath}: ${error instanceof Error ? error.message : String(error)}` };
  }
}

/** Runs the command: arguments, template, search, summary and `--save`, on the data `loadData` gives for the template's civ; returns the exit code (0 ok, 1 template issues, 2 usage or unreadable file, 3 no best, 4 save failed). */
export async function runBuildSearch(argv: readonly string[], io: CliIo, loadData: (civ: CivId) => GameData): Promise<number> {
  const args = parseCliArguments(argv);
  if (!args.ok) {
    io.write(args.message);
    io.write(USAGE);
    return EXIT.usage;
  }
  const { options } = args;
  const file = readTemplateText(options, io);
  if (!file.ok) {
    io.write(file.message);
    return EXIT.usage;
  }
  const data = loadData(textCiv(file.text));
  const parsed = parseSearchTemplate(file.text, data);
  if (!parsed.ok) {
    for (const issue of parsed.issues) io.write(`line ${issue.line}: ${issue.message}`);
    return EXIT.templateIssues;
  }
  const { template } = parsed;
  const outcome = searchBuilds(template, data, {
    seed: options.seed,
    budget: options.budget,
    onCandidate: options.quiet ? undefined : (candidate) => io.write(candidateLine(candidate, template)),
  });
  if (outcome.best === null || outcome.bestText === null) {
    for (const line of noBestLines(outcome)) io.write(line);
    return EXIT.noBest;
  }
  for (const line of summaryLines({ ...outcome, best: outcome.best, bestText: outcome.bestText }, template)) io.write(line);
  if (options.save === null) return EXIT.ok;

  const converted = textToBuildOrder(outcome.bestText, buildOrderCatalog(data));
  if (!converted.ok) throw new Error(`the best build does not convert to a build order: ${JSON.stringify(converted.issues)}`);
  const name = saveName(options.save.name, template, options.templatePath);
  const saved = await saveNamedBuild(io.fetch, options.site, { buildOrder: { ...converted.order, name }, durationSeconds: template.durationSeconds });
  for (const line of saved.lines) io.write(line);
  return saved.ok ? EXIT.ok : EXIT.saveFailed;
}
