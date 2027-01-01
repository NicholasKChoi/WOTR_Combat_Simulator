// The whole guide-check command with its output and data injected, so it runs without a process. Browser-safe.
import type { GameData } from '../data';
import type { CivId } from '../model';
import { compareGuide } from './compare';
import type { GuideComparison } from './compare';
import type { Guide } from './guide-schema';
import { reportLines } from './report';
import { summarizeGuides } from './summary';

export interface GuideCheckIo {
  write(line: string): void;
  /** Replaces the file's contents; throws when it cannot be written. */
  writeFile(path: string, text: string): void;
}

export const EXIT = { ok: 0, failed: 1, usage: 2 } as const;
export const SUMMARY_PATH = 'data/aoe4-build-order/guides/summary.json';
const USAGE = 'usage: npm run guide-check -- [--guide <slug>] [--write]';

type Options = { ok: true; slug: string | null; write: boolean } | { ok: false; message: string };

function parseArguments(argv: readonly string[]): Options {
  let slug: string | null = null;
  let write = false;
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--write') {
      write = true;
    } else if (token === '--guide') {
      index += 1;
      const value = argv[index];
      if (value === undefined || value.startsWith('--')) return { ok: false, message: '--guide needs a value' };
      slug = value;
    } else {
      return { ok: false, message: `unknown argument ${token}` };
    }
  }
  // The summary describes every guide, so it cannot be written from a run of one.
  if (write && slug !== null) return { ok: false, message: '--write cannot be used with --guide' };
  return { ok: true, slug, write };
}

function passes({ checkpoints, problems }: GuideComparison): boolean {
  return problems.length === 0 && checkpoints.every(({ status }) => status !== 'outside' && status !== 'not-reached');
}

/**
 * Runs the command: compares the guides, each on the data `loadData` gives for its civ, prints the report and with
 * `--write` writes their summary. Returns the exit code: 0 every guide passes, 1 one fails or the summary cannot be
 * written, 2 bad arguments.
 */
export function runGuideCheck(argv: readonly string[], io: GuideCheckIo, guides: readonly Guide[], loadData: (civ: CivId) => GameData): number {
  const usageError = (message: string) => {
    io.write(message);
    io.write(USAGE);
    return EXIT.usage;
  };
  const options = parseArguments(argv);
  if (!options.ok) return usageError(options.message);
  const selected = options.slug === null ? guides : guides.filter(({ slug }) => slug === options.slug);
  if (options.slug !== null && selected.length === 0) return usageError(`unknown guide ${options.slug}`);

  let patch = '';
  const comparisons = selected.map((guide) => {
    const data = loadData(guide.build.civ);
    patch = data.source.patch;
    return compareGuide(guide, data);
  });
  for (const line of reportLines(comparisons)) io.write(line);
  if (options.write) {
    try {
      io.writeFile(SUMMARY_PATH, `${JSON.stringify(summarizeGuides(comparisons, patch), null, 2)}\n`);
    } catch (error) {
      io.write(`cannot write ${SUMMARY_PATH}: ${error instanceof Error ? error.message : String(error)}`);
      return EXIT.failed;
    }
  }
  return comparisons.every(passes) ? EXIT.ok : EXIT.failed;
}
