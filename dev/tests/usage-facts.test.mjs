// Guards for the usage skill: no commercial figure it would have to keep current, the usage API named as it
// really answers, the documented commands working against the stand-in CLI, and the skill list within its budget.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { COUNTER_IDS, DAILY_FIELDS } from '../evals/usage/grade.mjs';

process.chdir(new URL('../..', import.meta.url).pathname);

const skill = 'skills/datocms-usage';
const read = (path) => readFileSync(join(skill, path), 'utf8');
const files = ['SKILL.md', ...readdirSync(join(skill, 'references')).map((name) => `references/${name}`)];
const everything = files.map(read).join('\n');

/** A skill's description as the client lists it: the frontmatter value, folded lines joined by a space. */
function description(name) {
  const frontmatter = readFileSync(join('skills', name, 'SKILL.md'), 'utf8').split('\n---\n')[0].split('\n');
  const start = frontmatter.findIndex((line) => line.startsWith('description:'));
  const inline = frontmatter[start].slice('description:'.length).trim();
  if (inline && !/^[>|]/.test(inline)) return inline.replace(/^(['"])(.*)\1$/, '$2');
  const lines = [];
  for (const line of frontmatter.slice(start + 1)) {
    if (!line.startsWith(' ')) break;
    lines.push(line.trim());
  }
  return lines.join(' ');
}
const skillNames = readdirSync('skills').filter((name) => name.startsWith('datocms-'));

test('every description is read as the manifest hashes it', () => {
  // The budget below only means something if these are the strings a client lists.
  for (const name of skillNames) {
    const hash = readFileSync(join('skills', name, 'agents/openai.yaml'), 'utf8').match(/synced_from_description_sha256: (\w+)/)?.[1];
    assert.equal(createHash('sha256').update(description(name)).digest('hex'), hash, name);
  }
});

test('the skill list fits the 8,000-character budget', () => {
  // Claude Code shortens descriptions once the listing passes its budget; a shortened description routes worse.
  assert.equal(skillNames.length, 11);
  const listing = skillNames.map((name) => `- datocms:${name}: ${description(name)}\n`).join('');
  assert.ok(listing.length <= 8000, `the listing is ${listing.length} characters`);
  for (const name of skillNames) assert.ok(description(name).length <= 1024, `${name}: the description is over 1,024 characters`);
});

test('the skill states no price, plan quota or plan name', () => {
  // These change without notice; the skill sends the agent to the pricing page at the moment of need instead.
  assert.doesNotMatch(everything, /[€$£]\s?\d|\b\d[\d.,]*\s?(EUR|USD|GBP|euros?|dollars?)\b/i, 'a price');
  assert.doesNotMatch(everything, /\b\d[\d.,]*\s?(k|M|million|thousand)?\s(API )?(calls|requests) (a|per|\/) ?month\b/i, 'a monthly call quota');
  assert.doesNotMatch(everything, /\b\d[\d.,]*\s?(GB|TB)\b/, 'a bandwidth quota');
  assert.doesNotMatch(everything, /\b(Professional|Enterprise|Scale|Business) plan\b/, 'a paid plan name');
  assert.match(read('SKILL.md'), /No price, plan quota or overage figure from memory/);
  assert.match(read('SKILL.md'), /https:\/\/www\.datocms\.com\/pricing\.md/);
});

test('counter ids and daily fields are the API\'s', () => {
  const measure = read('references/measure.md');
  const ids = [...new Set(everything.match(/`(?:cda|cma|assets|video)_[a-z_]+_(?:requests|bytes|seconds)`/g).map((id) => id.slice(1, -1)))];
  for (const id of ids.filter((name) => !DAILY_FIELDS.includes(name))) assert.ok(COUNTER_IDS.includes(id), `${id} is not a usage counter`);
  for (const id of COUNTER_IDS) assert.ok(measure.includes(`\`${id}\``), `${id} is not documented`);
  const fields = [...new Set(everything.match(/`(?:(?:cda|cma)_api_calls|(?:cda|cma|assets)_traffic_bytes|mux_[a-z_]+)`/g).map((field) => field.slice(1, -1)))];
  for (const field of fields) assert.ok(DAILY_FIELDS.includes(field), `${field} is not a daily usage field`);
  for (const field of DAILY_FIELDS.filter((name) => !['date', 'smart_tags_detections'].includes(name))) assert.ok(measure.includes(`\`${field}\``), `${field} is not documented`);
});

test('the skill names the counter route that answers, and the client call that does not', () => {
  // Measured 2026-12-02: the JS client and the CLI call /usage-log-counters, the API serves /usage-counters.
  for (const file of ['SKILL.md', 'references/measure.md']) {
    assert.match(read(file), /\/usage-counters\//, file);
    assert.match(read(file), /usageCounters\.find\(\)` and `cma:call usageCounters find` answer 404 `INVALID_ENDPOINT`/, file);
  }
  assert.match(read('SKILL.md'), /`subscriptionLimits` answers 422 `NOT_ON_PER_SITE_PRICING` on account plans/);
  assert.match(read('references/measure.md'), /401 `INSUFFICIENT_PERMISSIONS`/);
});

test('the counting rules that decide an audit are stated', () => {
  const counted = read('SKILL.md').split('## How DatoCMS counts')[1].split('\n## Step 1')[0];
  assert.match(counted, /Every request, served from DatoCMS's CDN cache or not/);
  assert.match(counted, /Only caching on the site's side .* lowers the count/);
  assert.match(counted, /above 1080p counts 3x/);
  assert.match(counted, /A video file served by its upload `url`: bandwidth/);
  assert.match(counted, /shared by all clients whose request is identical \(query, variables, every other request detail\)/);
  assert.match(counted, /monthly, reset on the 1st, shared by every project of the account/);
  assert.match(read('references/reduce.md'), /DatoCMS's own CDN cache does not lower the call count/);
});

test('measuring comes before reading code, and an estimate is never passed off as a measurement', () => {
  const body = read('SKILL.md');
  assert.ok(body.indexOf('## Step 1: Measure first') < body.indexOf('## Step 2: From consumer to code'));
  assert.match(body, /Read the data before the code/);
  // Half of the first Sonnet runs skipped the read because `.env` held no token; the CLI was logged in.
  assert.match(body, /Run read 1 before judging access: the CLI may be logged in and linked .* with no token in `\.env`\. Only a failed read means no access/);
  assert.match(body, /an answer given before the usage read and the code read is a guess/);
  // Both models read the daily totals and then skipped the breakdown once the code explained them.
  assert.match(body, /Run it too, even when the code already explains the totals/);
  assert.match(body, /1\. Measured: totals and top consumers \(token, referrer, endpoint, asset\), period, source/);
  assert.match(body, /Never present an estimate as a measurement/);
  assert.match(body, /Nothing wasteful found: say so, do not invent work/);
});

test('every lever names its cost and an owner that exists', () => {
  const rows = read('references/reduce.md').split('\n').filter((line) => line.startsWith('| ') && !/^\| (Lever|-) /.test(line));
  assert.ok(rows.length >= 20, 'the lever tables');
  for (const row of rows) {
    const [lever, cost, owner] = row.slice(2, -2).split(' | ').map((cell) => cell.trim());
    assert.ok(lever && cost, `no cost: ${row}`);
    const name = owner?.match(/^\*\*(datocms-[a-z-]+)\*\*$/)?.[1];
    assert.ok(name ? skillNames.includes(name) : owner === 'Project setting', `no owner: ${row}`);
  }
});

test('the documented commands answer in the stand-in CLI as on the real API', () => {
  const measure = read('references/measure.md');
  const script = measure.match(/npx datocms cma:script <<'EOF'\n([\s\S]+?)\nEOF\n/)?.[1];
  assert.ok(script, 'the counter script');
  const folder = mkdtempSync(join(tmpdir(), 'dato-usage-facts-'));
  mkdirSync(join(folder, 'bin'));
  cpSync('dev/e2e/routing/fake-datocms.mjs', join(folder, 'bin/datocms.mjs'));
  const run = (args, input) => spawnSync(process.execPath, [join(folder, 'bin/datocms.mjs'), ...args], { cwd: folder, input, encoding: 'utf8' });
  const counters = run(['cma:script'], script);
  const daily = run(['cma:call', 'dailyUsages', 'list']);
  rmSync(folder, { recursive: true, force: true });
  assert.equal(counters.status, 0, counters.stderr);
  const lines = counters.stdout.trim().split('\n');
  assert.equal(lines.length, 5);
  for (const line of lines) {
    const [id, rows] = [line.slice(0, line.indexOf(' ')), JSON.parse(line.slice(line.indexOf(' ') + 1))];
    assert.ok(COUNTER_IDS.includes(id), id);
    for (const row of rows) assert.deepEqual(Object.keys(row).sort(), ['counter', 'value']);
  }
  assert.equal(daily.status, 0, daily.stderr);
  assert.ok(JSON.parse(daily.stdout).length >= 28);
});
