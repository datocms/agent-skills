// Assembles scenarios/<id>/{scenario.json, files/**} into scenarios.json (tuning) and scenarios-heldout.json.
// The folders are the source: edit them, then run `node dev/evals/usage/build.mjs`. `--check` fails when the
// built files are stale (the offline test runs it).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const here = import.meta.dirname;
const source = join(here, 'scenarios');

function filesUnder(dir, base = dir) {
  return readdirSync(dir).sort().flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path, base) : [[relative(base, path), readFileSync(path, 'utf8')]];
  });
}

export function build() {
  const sets = { tuning: [], heldout: [] };
  for (const id of readdirSync(source).sort()) {
    if (!statSync(join(source, id)).isDirectory()) continue;
    const { set, ...scenario } = JSON.parse(readFileSync(join(source, id, 'scenario.json'), 'utf8'));
    if (!sets[set]) throw Error(`${id}: "set" must be "tuning" or "heldout"`);
    let files = {};
    try { files = Object.fromEntries(filesUnder(join(source, id, 'files'))); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    sets[set].push({ id, ...scenario, files });
  }
  return { 'scenarios.json': sets.tuning, 'scenarios-heldout.json': sets.heldout };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let stale = false;
  for (const [name, scenarios] of Object.entries(build())) {
    const text = `${JSON.stringify(scenarios, null, 2)}\n`;
    const path = join(here, name);
    if (process.argv.includes('--check')) {
      let current = '';
      try { current = readFileSync(path, 'utf8'); } catch {}
      if (current !== text) { stale = true; console.error(`${name} is stale: run node dev/evals/usage/build.mjs`); }
    } else {
      writeFileSync(path, text);
      console.log(`${name}: ${scenarios.length} scenarios`);
    }
  }
  if (stale) process.exit(1);
}
