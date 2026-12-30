# Project Settings and Usage

Covers project-level configuration and introspection: site, maintenance mode, public info, white-label, subscription limits/features, daily usage, usage counters.

> In CLI mode, endpoint shapes / payloads / TS signatures: `npx datocms cma:docs {site|maintenanceMode|publicInfo|whiteLabelSettings|subscriptionLimits|subscriptionFeatures|dailyUsages|usageCounters} <action>` (add `--expand-types '*'` for full TS definitions). Only what docs don't carry below.

## `site.locales` — order is meaning

`site.locales` is an ordered array, not a set. The **first element is the primary locale** for the project. Two operational consequences that surprise:

- **Reordering the array changes which locale is primary.** A diff that looks like cosmetic shuffling (`["en", "it", "fr"]` → `["it", "en", "fr"]`) is a primary-locale switch with all the implications (default for new records, the locale used by `filter.query` when `locale` isn't passed, etc.).
- **Adding a locale does not backfill content.** New locale entries are added to the project but every existing record still has empty values for that locale — and unless the new locale is added to all required fields' validators, those records may silently become invalid. Run a backfill or update validators alongside the locale add.

## Custom theme compatibility

Before changing the project's CMS color theme, use `site.meta.allow_custom_theme` to determine whether a custom palette is supported.

When custom palettes are unavailable, an explicit `theme.type: "custom"` is rejected; omitting `theme.type` also selects the legacy custom format and is rejected. Use the supported monochromatic theme shape from the site-update documentation when that is the requested change. Preserve an existing eligible custom theme rather than automatically converting it, and leave the theme untouched during unrelated settings updates.

## Maintenance mode and `force`

`client.maintenanceMode.activate()` puts the **primary** environment into read-only mode. CMS users see write errors; API CMA writes against primary fail. Use it as the "freeze" half of a controlled promote:

1. `maintenanceMode.activate()` — block writes to primary.
2. `environments.promote(sandboxId)` — atomic swap.
3. `maintenanceMode.deactivate()` — unfreeze the new primary.

Step 1 fails by default if collaborators are editing records. Pass `{ force: true }` to override — only safe if you've coordinated with the team or you're certain no one is in an editing session, since their unsaved work is lost.

## Subscription limits and features as pre-flight checks

- **What the plan allows:** `client.publicInfo.find()` → `extras`: record block limits, upload size, included allowances, [fixed roles and API tokens](access-control.md#fixed-roles-and-api-tokens), `sandbox_environments_available`.
- **Hard limits and usage:** `client.subscriptionLimits.list()` / `find(code)` answers only on legacy per-project plans; elsewhere 422 `NOT_ON_PER_SITE_PRICING`, and no project API returns the numbers. Before a large batch, ask the user to read them in the account dashboard (**Plan and Billing**).
- **Past a limit, or without a feature**, the write fails with 422 `PLAN_UPGRADE_REQUIRED`, `details.limit` naming it (`items`, `item_types`, `webhooks`, `roles`…). It is not transient: stop the batch and report the limit and what was already written, never retry.
- **Version history** goes back only as far as the plan retains it, a few days on some: list a record's versions before promising a restore, and export before a bulk change.

`client.subscriptionFeatures.list()` (needs a role with CMS-internals access): `enabled: false` means the API will reject calls that depend on the feature — check before scripting against SSO endpoints, workflow transitions, or locale operations on plans where they're gated.

### Included allowances and paid extras

A successful operation below a hard limit can still exceed the plan's included allowance. Before a batch that adds sandbox environments, collaborators, locales, or models, check the applicable allowance, current usage, and hard limit once per target project for the full planned batch. Reuse current verified information and existing cost authorization; recheck when the planned additions or relevant project state changes.

Where available, `client.publicInfo.find()` exposes `extras.overage_thresholds` with `environments`, `collaborators`, `locales`, and `models` thresholds for paid extras. These describe included allowances, not hard caps or prices. The environment threshold concerns sandboxes, excluding the primary environment. A missing key means the plan sells no extras of that resource: past the allowance the write is refused, not billed. `sandbox_environments_available: false`: no sandbox at all, included or paid. Missing thresholds, unavailable `extras`, or a failed read do not establish that an operation is free; use authorized plan information when needed, and state any remaining uncertainty without escalating credentials.

If the planned additions introduce a cost implication outside the user's existing authorization, explain it before proceeding and obtain authorization for that cost. Existing authorization remains valid: it permits the approved cost without raising the included allowance. On a verified plan that permits paid extras, [overage is billed automatically](https://www.datocms.com/pricing); do not invent a separate paid-resource activation step. Feature availability and hard limits still apply. Continue read-only planning while cost approval is pending; hold only the operations that would incur the unapproved cost. Preserve the chosen migration and rollback workflow; do not automatically delete resources, switch to in-place migrations, or upgrade the plan to handle an allowance issue.

## Project visibility

`extras.visibility` of `publicInfo.find()`: `private`, or `public` → anyone who knows the project ID reads the published content of every model through the Content Delivery API without a token ([what it exposes](../../datocms-cda/references/client-and-config.md#public-projects)). The owner changes it in the dashboard, not through the CMA.

## White-label depends on the plan

`whiteLabelSettings.find()` / `update()` and the white-label fields on `publicInfo` exist only on plans that include the feature. Elsewhere the call returns 403 (or similar) — gate scripts with a `subscriptionFeatures` check first when they're meant to run across multiple projects of varying plans.

## `usageCounters` vs `dailyUsages`

- `dailyUsages.list()` — one row per day, first day of last month to today: CDA/CMA calls, traffic bytes, Mux video seconds. No date-range filter: select by `entry.date`.
- Usage counters — top 50 consumers of a period (`today` | `current_month` | `last_month`) by API token, referrer, IP, CMA endpoint, asset. `usageCounters.find(id, { period })` answers 404 `INVALID_ENDPOINT` (client 6.8.0 and earlier call `/usage-log-counters`); send `client.request({ method: "GET", url: "/usage-counters/<id>", queryParams: { period } })`, rows under `data.attributes.result`.

Both need a role that can edit the schema. Explaining, forecasting or reducing consumption: **datocms-usage**.
