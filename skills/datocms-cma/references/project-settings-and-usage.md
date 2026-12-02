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

Plan limits (records, uploadable_bytes, item_types, fields) and feature flags (sso, workflows, localization) are the canonical way to pre-check before bulk operations or before writing automation that depends on a gated feature.

```ts
const recordsLimit = await client.subscriptionLimits.find("records");
if (recordsLimit.limit !== null && recordsLimit.usage + plannedInserts > recordsLimit.limit) {
  throw new Error("would exceed plan record limit");
}
```

Cheaper and clearer than catching the `LIMIT_REACHED` error after the fact. Useful pattern when scripting migrations: list both, filter for what's near capacity, fail fast.

`subscriptionFeatures` `enabled: false` means the API will reject calls that depend on the feature — check before scripting against SSO endpoints, workflow transitions, or locale operations on plans where they're gated.

### Included allowances and paid extras

A successful operation below a hard limit can still exceed the plan's included allowance. Before a batch that adds sandbox environments, collaborators, locales, or models, check the applicable allowance, current usage, and hard limit once per target project for the full planned batch. Reuse current verified information and existing cost authorization; recheck when the planned additions or relevant project state changes.

Where available, `client.publicInfo.find()` exposes `extras.overage_thresholds` with `environments`, `collaborators`, `locales`, and `models` thresholds for paid extras. These describe included allowances, not hard caps or prices. The environment threshold concerns sandboxes, excluding the primary environment. Missing thresholds, unavailable `extras`, or a failed read do not establish that an operation is free; use authorized plan information when needed, and state any remaining uncertainty without escalating credentials.

If the planned additions introduce a cost implication outside the user's existing authorization, explain it before proceeding and obtain authorization for that cost. Existing authorization remains valid: it permits the approved cost without raising the included allowance. On a verified plan that permits paid extras, [overage is billed automatically](https://www.datocms.com/pricing); do not invent a separate paid-resource activation step. Feature availability and hard limits still apply. Continue read-only planning while cost approval is pending; hold only the operations that would incur the unapproved cost. Preserve the chosen migration and rollback workflow; do not automatically delete resources, switch to in-place migrations, or upgrade the plan to handle an allowance issue.

## White-label is Enterprise-only

`whiteLabelSettings.find()` / `update()` and the white-label fields on `publicInfo` are Enterprise-plan features. On any other plan the call returns 403 (or similar) — gate scripts with a `subscriptionFeatures` check first when they're meant to run across multiple projects of varying plans.

## `usageCounters` vs `dailyUsages`

- `dailyUsages.list()` — one row per day, first day of last month to today: CDA/CMA calls, traffic bytes, Mux video seconds. No date-range filter: select by `entry.date`.
- Usage counters — top 50 consumers of a period (`today` | `current_month` | `last_month`) by API token, referrer, IP, CMA endpoint, asset. `usageCounters.find(id, { period })` answers 404 `INVALID_ENDPOINT` (client 6.8.0 and earlier call `/usage-log-counters`); send `client.request({ method: "GET", url: "/usage-counters/<id>", queryParams: { period } })`, rows under `data.attributes.result`.

Both need a role that can edit the schema. Explaining, forecasting or reducing consumption: **datocms-usage**.
