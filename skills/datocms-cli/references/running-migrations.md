# Running Migrations

Executing pending migration scripts with `migrations:run`.

## Contents

- Inputs to confirm before running commands
- Command
- Default Behavior (Fork-and-Run)
- Plans Without Sandboxes
- In-Place Execution
- Dry Run
- Migration Tracking
- File Discovery
- TypeScript Execution
- Legacy Client Support
- Return Value

## Inputs to confirm before running commands

Confirm these inputs when they are not already clear:

- source environment
- fork-and-run vs `--in-place`
- dry-run first vs real execution
- custom migrations dir / tracking model / migrations tsconfig, if the repo already uses them
- whether `--fast-fork` is needed for a large environment
- whether active editors make `--force` risky

## Command

```bash
npx datocms migrations:run [flags]
```

Runs migration scripts that have not been executed yet.

### Flags

| Flag | Type | Description |
| - | - | - |
| `--source=<env>` | string | Environment to fork from (defaults to primary) |
| `--destination=<env>` | string | Name for the new forked environment: lowercase letters, numbers, dashes; default `<source>-post-migrations` (exclusive with `--in-place`) |
| `--in-place` | boolean | Run in the source environment without forking (exclusive with `--destination`) |
| `--allow-primary` | boolean | Required for `--in-place` on primary (requires `--in-place`); additive-only, no rollback |
| `--dry-run` | boolean | Simulate execution without making actual changes |
| `--fast-fork` | boolean | Fast fork (requires `--destination`; blocks source writes during fork) |
| `--force` | boolean | Force fast fork even with active editing sessions (requires `--fast-fork`) |
| `--migrations-dir=<path>` | string | Directory where migration scripts are stored |
| `--migrations-model=<key>` | string | API key of the model used to track migration data |
| `--migrations-tsconfig=<path>` | string | Path to tsconfig.json for running TS migrations |

## Default Behavior (Fork-and-Run)

Include every sandbox planned by the workflow in one [allowance check per target project](../../datocms-cma/references/project-settings-and-usage.md#included-allowances-and-paid-extras); reuse current verified information and cost authorization. On a verified plan permitting paid extras, approved overage is billed automatically: approval does not increase the included allowance, and no separate extra-resource activation is needed. Keep the selected migration strategy rather than switching to `--in-place` solely to avoid an allowance issue.

By default, `migrations:run` forks the source environment into a new sandbox, then runs pending migrations on the fork:

```bash
# Fork primary → new sandbox, run migrations there
npx datocms migrations:run

# Fork primary → sandbox named "release-v2"
npx datocms migrations:run --destination=release-v2

# Fork a specific source environment
npx datocms migrations:run --source=staging --destination=staging-migrated
```

This is the safest approach: if migrations fail, the source environment is untouched.

Destination id already existing → run fails (`Environment "…" already exists!`) before forking. Without `--destination`, every run after the first hits this until `<source>-post-migrations` is promoted or destroyed: pass a fresh `--destination` per run.

## Plans Without Sandboxes

`npx datocms cma:call publicInfo find` → `extras.sandbox_environments_available: false`, or a fork refused with `PLAN_UPGRADE_REQUIRED`: no fork is possible, so pending migrations run on primary. Dry-run first, get explicit confirmation, keep each run additive ([order of the steps](../../datocms-cma/references/environments.md#without-sandboxes)):

```bash
npx datocms maintenance:on
npx datocms migrations:run --in-place --allow-primary
npx datocms maintenance:off # also when the run fails
```

There is no rollback environment: a failed script leaves its completed operations on primary.

## In-Place Execution

Run migrations directly on an environment without forking:

```bash
# Primary: only after explicit user confirmation
npx datocms migrations:run --in-place --allow-primary

# Run on a specific sandbox
npx datocms migrations:run --source=staging --in-place
```

Use `--in-place` during local development iteration or when you've already forked manually.

## Dry Run

Preview which migrations would run without executing them:

```bash
npx datocms migrations:run --dry-run
```

Lists pending scripts only: no fork, no tracking-model creation, no tracking records, scripts never loaded or executed (syntax/type errors surface only on real run). Reads the source environment's tracking model (missing → every script listed as pending). Still needs a token, and still fails when the destination id already exists or the migrations directory is missing.

## Migration Tracking

The CLI uses a DatoCMS model to track which migrations have already been executed. By default, this model has the API key `schema_migration`.

- Each migration that runs creates a record in this model
- On subsequent runs, only migrations without a corresponding record are executed
- Override the tracking model with `--migrations-model=<api_key>`
- The first run creates the model, so it needs credentials that can change the schema. `MIGRATIONS_MODEL_NOT_CREATED` → no script ran: run `datocms login`, or use a token whose role can edit models and fields (none exists with [fixed API tokens](../../datocms-cma/references/access-control.md#fixed-roles-and-api-tokens))

## File Discovery

The CLI discovers migration files by scanning the migrations directory for files matching:

```
/^\d+.*\.(js|ts)$/
```

Files must start with digits (the timestamp prefix). They are sorted by filename to determine execution order.

Default migrations directory: `./migrations/` (configurable via `--migrations-dir` or `datocms.config.json`).

Missing directory → `migrations:run` (`--dry-run` too) fails with `Directory "…" does not exist!`; `migrations:new` creates it.

## TypeScript Execution

TypeScript migrations are executed using `tsx`, which reads the `tsconfig.json` found from the working directory upward. `--migrations-tsconfig` / `migrations.tsconfig` does not change how a migration runs: `migrations:run` only checks that the file exists, and `migrations:new` uses it to pick `.ts` over `.js`. To name one:

```bash
npx datocms migrations:run --migrations-tsconfig=tsconfig.migrations.json
```

Or configure it in `datocms.config.json`:

```json
{
  "profiles": {
    "default": {
      "migrations": {
        "tsconfig": "tsconfig.migrations.json"
      }
    }
  }
}
```

## Legacy Client Support

For backward compatibility with older DatoCMS client versions, the CLI also checks for migration files in a `legacyClient/` subdirectory within the migrations directory. These use the older client API signature.

New projects should always use the standard migrations directory.

## Return Value

The command returns the environment ID where migrations ran and absolute paths of executed scripts:

```json
{
  "environmentId": "release-v2",
  "runMigrationScripts": ["/app/migrations/1709312400_addBlogModel.ts", "/app/migrations/1709312500_seedContent.ts"]
}
```
