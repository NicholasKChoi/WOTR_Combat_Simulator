// `npm run guide-check`: wires the guide-check command to the file system and the process.
import { writeFileSync } from 'node:fs';
import { loadGameData } from '../lib/aoe4-build-order/data';
import { runGuideCheck } from '../lib/aoe4-build-order/guides/cli-run';
import { listGuides } from '../lib/aoe4-build-order/guides/guides';

const io = {
  write: (line: string) => void process.stdout.write(`${line}\n`),
  writeFile: (path: string, text: string) => writeFileSync(path, text),
};

// Set rather than passed to process.exit, which can cut off a report still being written to a pipe.
process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData);
