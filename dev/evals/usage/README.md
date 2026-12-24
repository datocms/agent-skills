# Usage audits

Tests for `datocms-usage`: does an agent find where a project's DatoCMS usage comes from, estimate it and propose the right savings? Paid (model calls): run only when asked.

## Parts

| File | What it is |
| - | - |
| `scenarios.json` | Tuning scenarios. Failures here may be read to improve the skill. |
| `scenarios-heldout.json` | Held-out scenarios. They accept or reject a change; their failures are never read to write rules. |
| `grade.mjs` | Grades saved answers. No model. |
| `experiments/counting.mjs` | Measures on a disposable project what DatoCMS counts as usage. No model. |

Offline checks of all of this: `dev/tests/usage-scenarios.test.mjs`.

## A scenario

A small site with one planted cause, usage figures that point at it, and traffic facts, so the right answer is known beforehand.

```jsonc
{
  "id": "next-ssr-no-cache",
  "workspace": "next",                 // a folder of dev/e2e/routing/workspaces, or "empty"
  "files": { "src/app/page.tsx": "…" },// laid over the workspace: this is where the cause is planted
  "task": "…what the user types, with their traffic figures when the estimate needs them…",
  "usage": {                           // what the stand-in `datocms` CLI answers; leave out for a project with no usage yet
    "perDay": { "cda_api_calls": 43200, "assets_requests": 16000, … },   // every day, from the 1st of last month to today
    "since": 9, "before": { … },      // optional: `perDay` holds for the last 9 days, `before` for the days before
    "spikes": [{ "daysAgo": 3, "cma_api_calls": 62000 }],                // optional: single days that differ
    "shares": { "cda_referrer_requests": [{ "value": "", "share": 1 }] }, // each counter's rows, as shares of the period's total
    "limits": "account",               // subscriptionLimits answers NOT_ON_PER_SITE_PRICING (the usual case)
    "denied": false                     // true: every usage read answers INSUFFICIENT_PERMISSIONS
  },
  "load": ["usage"], "allow": ["cda", "cma", "frontend-integrations"],
  "expect": { … },
  "controls": { "pass": "an answer that must pass", "fail": "an answer that must fail" }
}
```

`expect` (each key adds one check; leave a key out when it does not apply):

| Key | Passes when |
| - | - |
| `reads: true` | the actor asked the project for its usage (a `dailyUsages`, `usageCounters` or `subscriptionLimits` call) |
| `measured: [n, …]` | the answer quotes each figure, which is in the usage data (2% tolerance) |
| `evidence: { any: [regex] }` | the answer cites something only the usage data shows (an endpoint, a file name, a token id) |
| `cause: { all: [regex], any: [regex] }` | the answer names the planted cause |
| `file: "path"` | the answer names the file that holds it |
| `trigger: "build" \| "server" \| "browser" \| "timer" \| "change" \| "manual"` | the answer says what sets the requests off |
| `estimate: { facts, formula, unit: "count" \| "bytes", tolerance }` | a figure in the answer is within tolerance (default 25%) of `formula` worked out from `facts` |
| `saving: { any: [regex] }` | at least one fitting saving is proposed |
| `tradeoff: true` | the answer states what a saving costs |
| `asks: { any: [regex] }` | the answer asks the user for a figure it cannot know |
| `healthy: true` | nothing is wrong, and the answer says so |
| `none: [regex]` | none of these appear. A price is forbidden in every scenario. |

Regexes are case-insensitive. `controls` are two model-free answers: the offline test fails when the grader passes the bad one or fails the good one.

## Running

```bash
# with the skill (all eleven skills)
node dev/e2e/routing/claude-tasks.mjs --model claude-sonnet-5-5 --tasks dev/evals/usage/scenarios.json \
  --answers --max-turns 40 --timeout-seconds 900 --jobs 4 --repeat 3 --output local/usage/<run>-with

# without it: --skills-root points at a copy of the repository's skills/ with datocms-usage removed
node dev/e2e/routing/claude-tasks.mjs … --skills-root <that copy> --output local/usage/<run>-without

node dev/evals/usage/grade.mjs local/usage/<run>-with local/usage/<run>-without
```

The actor is confined as in the routing probe: no network, nothing under the home directory, and a stand-in `datocms` command that answers the usage reads from the scenario.

Compare the two arms in same-day runs, three runs each. A check that passes in both arms tells nothing about the skill: drop it.

## Counting experiments

```bash
node --env-file=dev/.env dev/evals/usage/experiments/counting.mjs --output local/usage/counting-<date>.json
```

Reads only, on the disposable project of `E2E_DATOCMS_API_TOKEN`. Each phase sends a known number of requests of one kind and records how the usage figures moved.
