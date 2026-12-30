---
name: datocms-usage
description: >-
  Load BEFORE estimating, explaining or reducing what a project consumes on
  DatoCMS: monthly API calls, asset bandwidth, video streaming minutes, plan
  limits, overage charges, a usage alert, a suspended free project. Reads real
  usage, audits how the code fetches content, images and video, estimates per
  page view and build, proposes savings with trade-offs. A 429 or rate-limit
  error: `datocms-cda`, `datocms-cma`.
---

# DatoCMS Usage Skill

Explain, forecast or reduce what a project consumes: CDA calls, CMA calls, bandwidth, video streaming time. Audit and report; the fix belongs to the skill owning that code (routing at end). Follow steps in order: an answer given before the usage read and the code read is a guess.

**No price, plan quota or overage figure from memory** — they change. Need one: read `https://www.datocms.com/pricing.md` at that moment, say when read. The account's own limits and totals: dashboard only (Step 1).

## How DatoCMS counts

| Resource | Counted |
| - | - |
| CDA calls | Every request, served from DatoCMS's CDN cache or not ([technical limits](https://www.datocms.com/docs/content-delivery-api/technical-limits)). Only caching on the site's side (pre-rendering, framework data cache, the site's CDN) lowers the count |
| CMA calls | Every request, whoever sends it: scripts, CI, scheduled jobs, plugins, the site's server code |
| Bandwidth | Bytes of assets + CDA responses + CMA responses |
| Video | HLS streaming: time watched, not bytes; above 1080p counts 3x (only where 4K streaming was enabled for the account). A video file served by its upload `url`: bandwidth ([streaming](https://www.datocms.com/docs/streaming-videos/how-to-stream-videos-efficiently)) |
| Real-time | Each re-fetch after a relevant content change = 1 CDA call, shared by all clients whose request is identical (query, variables, every other request detail); open connections capped per project ([limits](https://www.datocms.com/docs/real-time-updates-api/limits-and-pricing)) |

Quotas: monthly, reset on the 1st, shared by every project of the account. Plan that sells no extra for a resource: at the limit the account's projects are suspended until the 1st or an upgrade. Otherwise service continues, excess billed ([overages](https://www.datocms.com/docs/plans-pricing-and-billing/overcharges-on-api-and-bandwidth), [free plan](https://www.datocms.com/docs/plans-pricing-and-billing/free-developer-plan-limits-and-deactivations)).

## Step 1: Measure first

Usage data shows where consumption is; code shows why. Read the data before the code, or the audit chases the wrong thing. Run read 1 before judging access: the CLI may be logged in and linked (`datocms login`, `datocms link`) with no token in `.env`. Only a failed read means no access. Commands, fields, counter ids: `references/measure.md`.

1. Per-day totals, first day of last month to today: `npx datocms cma:call dailyUsages list`.
2. Top consumers (API token, referrer, IP, CMA endpoint and user, asset, transformation, video): `GET /usage-counters/<id>` through `client.request`. `usageCounters.find()` and `cma:call usageCounters find` answer 404 `INVALID_ENDPOINT`. Run it too, even when the code already explains the totals: totals say how much, only counters say who (another token, another site, a script outside this repo).
3. Plan limits and account totals: not in the project API (`subscriptionLimits` answers 422 `NOT_ON_PER_SITE_PRICING` on account plans). Ask the user to read them in the account dashboard.

Read failed (401, CLI not logged in or linked, project suspended): say so with the error, audit the code, ask the user for the dashboard figures. Never present an estimate as a measurement.

## Step 2: From consumer to code

| Data shows | Look for |
| - | - |
| CDA calls with empty referrer | Server or build code: rendering per request with no cache, a build fetching per page, a scheduled job |
| CDA calls with the site's origin as referrer | Browser code: client-side fetch, polling, real-time subscription. A token there is public: report it, more urgently if it reads drafts |
| CDA counter value `anonymous` | Requests without a token: public projects answer them ([what is open](../datocms-cda/references/client-and-config.md#public-projects)). The site's own code → send its token; else a third party (check referrer and IP counters): only making the project private stops it |
| One CDA token dominant | The deployment or tool holding it (counter gives the token id, not its name) |
| Many CMA rows like `GET /items/<id>`, each small | A loop reading records one by one. Rows carry real ids and stop at 50: their sum far below the day's total means a long tail of per-id calls |
| CMA calls from one `AccessToken:` or `User:` | A script, CI job, scheduled job, plugin, or site code writing to the CMS |
| Asset rows with no transformation query | Originals served at full size |
| Asset rows with huge `w`, `q=100`, `fm=png` | Oversized transformations |
| A video file among top assets | Raw file in a `<video>` tag instead of the stream |
| `mux_high_resolution_delivered_seconds` above 0 | Streams above 1080p (zero: a resolution cap saves nothing) |
| One tall day | A one-off: script, import, migration — search `scripts/`, CI workflows, migrations for the endpoint the counter shows; or a crawler (check the IP counters) |

Then find what triggers each call site — the trigger is the multiplier: build (x builds), server render (x page views), browser (x visits), timer (x open clients x runs), content change (x changes x distinct subscriptions), manual (once). Search patterns and signs per framework: `references/audit-code.md`.

## Step 3: Estimate

Per month = requests (or bytes, seconds) per trigger x triggers per month. Use the user's own traffic figures; missing: ask (page views, builds a day, screens open, plays and watch time) or derive from measured usage. Show formula and assumptions. Estimate far from measured: a call site is missing — keep looking.

## Step 4: Savings

Largest measured share first, each with what it costs (freshness, quality, build time, complexity): `references/reduce.md`. Nothing wasteful found: say so, do not invent work.

## Report

1. Measured: totals and top consumers (token, referrer, endpoint, asset), period, source — or "not measured" and why.
2. Where it comes from: file, trigger, share of the total.
3. Estimate: formula, assumptions.
4. Changes, biggest saving first, each with its trade-off.
5. Unknowns, and what the user should read in the dashboard.

## Cross-Skill Routing

| Condition | Route to |
| - | - |
| Applying a fix in queries: fewer requests, pagination, image and video fields | **datocms-cda** |
| Applying a fix in site code: framework caching, cache tags, Image and VideoPlayer components, real-time only in draft mode | **datocms-frontend-integrations** |
| Applying a fix in CMA code: lists instead of per-record reads, bulk calls, webhooks | **datocms-cma** |
| A 429 or rate-limit error (a per-second limit, not a monthly quota) | **datocms-cda** or **datocms-cma** |
