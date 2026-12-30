# Access Control

Covers roles, API tokens, users, invitations, and SSO.

Consult endpoint documentation for payloads, permission enums, inheritance and environment scoping. Resources here: `roles`, `accessTokens`, `users`, `siteInvitations`, `ssoUsers`, `ssoGroups`, `ssoSettings`. This file carries operational advice.

Invitation e-mails (`siteInvitations` create and resend) are capped per project owner per 24 hours: 20 on free plans, 300 on paid ones. Past the cap the API answers 429 `RATE_LIMIT_EXCEEDED` with `X-RateLimit-Reset` set to the seconds left in the window; `autoRetry` cannot fix it, so stop and report instead of looping.

> In CLI mode: `npx datocms cma:docs <resource> [<action>]` (add `--expand-types '*'` for full TS definitions).

## Fixed roles and API tokens

Some plans fix both: only the built-in roles, and only the built-in API token types. Check before designing access, with any credential that can access the project: `npx datocms cma:call publicInfo find`, or `client.publicInfo.find()`. In `extras`:

| Key | Meaning |
| - | - |
| `hardcoded_role_types` | A list (`admin`, `editor`, `contributor`, `viewer`, or fewer) → only those roles exist and every API token takes a built-in type. `null` → custom roles, and tokens with a role |
| `assignable_hardcoded_access_token_types` | The [token types](#token-types) you can assign. `[]` (legacy per-project plans): only tokens with a role |
| `sandbox_environments_available` | `false` → the plan has no sandboxes: [without sandboxes](environments.md#without-sandboxes). `null` → unknown |

`extras` is `null` without access to the project; the installed client's types may lack these keys (read the raw JSON, no casts). Not readable → the error tells: `PLAN_UPGRADE_REQUIRED` with `details.limit: "roles"` from `roles.create` / `update` / `duplicate`, `INVALID_ACCESS_TOKEN_TYPE` from `accessTokens.create` / `update`.

With fixed roles and tokens:

- Never create, change or duplicate a role: pick the built-in one closest to the need and say what it allows beyond it. Deleting an unused role works.
- Per-model, per-locale, per-environment or per-action limits do not exist, for people or tokens. A need for one → tell the user it takes a plan with custom roles; no workaround.
- No assignable token edits the schema or manages webhooks, build triggers, environments, maintenance mode, plugins, roles or tokens, nor reads usage counters. That work runs through the login of an owner or an Admin collaborator (`datocms login`), so not unattended in CI.
- SSO is unavailable.

Built-in roles: **Admin** everything; **Editor** all record and upload actions; **Contributor** the same without publishing, unpublishing and deleting; **Viewer** reads. A role is built-in by its exact permissions, not its name. `client.roles.setUpHardcodedRoles()` (`POST /roles/set-up-hardcoded-roles`, needs `can_manage_users`) adds the missing ones: with fixed roles under their plain names, on other plans as `[Built-in] …` roles, renaming the project's own matching roles. It is a project write: approval first.

## Roles

Custom roles only: [check first](#fixed-roles-and-api-tokens).

The biggest footgun is **wholesale array replacement on `roles.update`** — every `positive_*` / `negative_*` array sent in the payload replaces the stored one as a unit, so a naive "patch one entry" update silently erases everything else. Read the role first and forward the entries you don't want to change, or use the `client.roles.updateCurrentEnvironmentPermissions(...)` helper (records + uploads in the current environment only — build trigger / search index / other-environment entries still need a raw `update`). Consult the role-update method documentation for the full warning and helper signature.

The standard "custom role" recipe is `roles.duplicate` → rename → `update`, not constructing a permission tree from scratch. To make targeted adjustments, prefer a single positive `action: "all"` entry plus `negative_*` entries to subtract — the resolved set lives in `meta.final_permissions` on every role response and is what to read when debugging "why can't this credential do X?".

## API tokens

A token has either a role or a built-in type (`hardcoded_type`), never both.

### Token types

| `hardcoded_type` | Name | Does | APIs |
| - | - | - | - |
| `readonly` | Content read-only | Reads every record, **drafts included**, and every asset, in every environment; Site Search | CDA, CDA drafts, CMA |
| `content_editor` | Content editor | All of `readonly`, plus every record and upload action (publish and delete included), firing build triggers, SEO settings | CDA, CDA drafts, CMA |
| `site_search` | Site Search | Searches; reads no record and no asset | CMA only |
| `admin` | Full access | Everything. On existing tokens only: not assignable | – |

The assignable types cannot read the project configuration (asset collections, workflows, menus, saved filters, plugins). All can read the schema. `client.hardcodedAccessTokenTypes.list()` (`GET /hardcoded-access-token-types`) returns the exact permissions.

```ts
await client.accessTokens.create({
  name: "Content read-only",
  hardcoded_type: "readonly",
  can_access_cda: true,
  can_access_cda_preview: true,
  can_access_cma: true,
});
```

- Send no `role`. With fixed tokens the three API flags must be exactly the type's (`site_search`: only `can_access_cma: true`); elsewhere they are free.
- Prefer a type over a role whenever it fits: it works on every account plan. A role is for limits no type has (some models, some locales, schema changes, project settings). Types not assignable → a role with the same permissions and flags.
- An installed client whose types require `role` or miss a value: `client.request({ method: "POST", url: "/access_tokens", body })` with the JSON:API payload.
- `accessTokens.update` changes name and type and keeps the secret; `NON_EDITABLE_ACCESS_TOKEN` (legacy per-project plans) → that token can only be rotated or deleted.
- `INVALID_ACCESS_TOKEN_TYPE` (`details.hardcoded_type`): a role and a type together, neither, a type the plan does not assign, any role where tokens are fixed, or API flags that are not the type's.
- Reuse before creating: look for the `hardcoded_type`, or for a role with the same permissions and the same API flags, not for the name.

A new empty project holds one `readonly` token named "Content read-only" where tokens are fixed, else `CDA Only (Published)` and `CDA Only (Draft)`, both with a read role. Creating a project from a starter whose tokens fit no type fails with `INCOMPATIBLE_TEMPLATE_ACCESS_TOKENS` (`details.access_tokens` names them) and creates nothing: change those tokens in the source project, or use a plan with custom roles. Duplicating, transferring or moving a project with roles or tokens the target plan does not allow fails with `INCOMPATIBLE_SUBSCRIPTION` (`details.incompatible_limits`); nothing is converted automatically: give people and tokens a built-in role or type first, then delete the unused custom roles.

### Rotation

`regenerateToken` invalidates the previous secret immediately. Schedule the rollout to every consumer (deploys, CI secrets, edge configs, mobile builds) **before** calling it on a production token, otherwise traffic between the rotation and the rollout 401s.

## SSO

**`ssoUsers` attributes are managed by the IdP, not the CMA** — there is no `update` action on the resource. First name, last name, email, active status, and group membership all sync from SAML/SCIM; role assignment is the only human-controllable lever, typically driven through group mapping rather than directly per user.

**Always set `ssoGroups.priority` explicitly** when an SSO user can land in multiple groups. The role from the highest-priority group wins; relying on undefined ordering between equal priorities is not stable across requests.

**Set `ssoSettings.default_role` to a low-privilege role** (e.g. read-only). It applies to any new SSO user that doesn't match a group — leaving it as a full editor turns "we forgot to map this group" into a silent privilege escalation.

`client.ssoUsers.copyUsers()` and `client.ssoGroups.copyRoles(groupId)` are one-shot migration helpers — useful when first enabling SSO on a project that already has email-based collaborators, not part of normal operation.
