// `npm run build-search -- <template file>`: wires the build-search command to the file system, the network and the process.
import { readFileSync } from 'node:fs';
import { loadGameData } from '../lib/aoe4-build-order/data';
import { runBuildSearch } from '../lib/aoe4-build-order/search/cli-run';

runBuildSearch(
  process.argv.slice(2),
  {
    readFile: (path) => readFileSync(path, 'utf8'),
    write: (line) => process.stdout.write(`${line}\n`),
    fetch,
  },
  loadGameData('english'),
).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error);
    process.exit(70);
  },
);
