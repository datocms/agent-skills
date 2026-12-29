# Draft Mode Concepts

Reference for implementing draft mode across frameworks.

## Contents

- Overview
- The Site Token
- Token Validation Pattern
- Open Redirect Prevention
- Cookie Attributes for Iframe Support
- Query Function Modification
- Error Handling
- Environment Variables
- JWT-Based Draft Mode (Nuxt, SvelteKit, Astro)

## Overview

Draft mode lets editors preview unpublished content.

Flow: enable endpoint receives secret token → sets draft cookie → redirects → query function detects draft mode → sets `includeDrafts: true`. The API token is the same in both modes.

## The Site Token

A site uses one read-only DatoCMS API token, `DATOCMS_READONLY_API_TOKEN` (Nuxt: `NUXT_DATOCMS_READONLY_API_TOKEN`; SvelteKit: `PRIVATE_DATOCMS_READONLY_API_TOKEN`), for published content, drafts, and the CMA reads of preview links, SEO checks and generated types.

- **The token stays on the server**, also in draft mode: never in a public variable, prop, HTML, payload, cookie or client bundle. What the browser must fetch goes through a route of the site, which adds the token: [content](nuxt.md#content-route), [real-time updates](realtime-concepts.md#the-subscription-route).
- **The server chooses the content**: it sets `includeDrafts` from the draft mode session, with the same helper in pages and routes. Never take it from the body, the query string or a header.
- **A route that answers visitors accepts any query**, so it exposes what the role of the token can read: exclude from that role the models that must not be public.
- **Where it comes from**: Project settings → API tokens. Any token with a role that only reads content and all three API accesses on (CDA, CDA preview, CMA). `CDA Only (Draft)`, which new projects have, lacks only the CMA access. No such token → create one, or turn on the missing access, with the user's approval ([access-control.md](../../datocms-cma/references/access-control.md#api-tokens)).
- **Existing site that gives a token to the browser** → propose moving that read or subscription to a route, then replacing the exposed token.
- **Existing site with separate server tokens** (`DATOCMS_PUBLISHED_CONTENT_CDA_TOKEN`, `DATOCMS_DRAFT_CONTENT_CDA_TOKEN`, `DATOCMS_CMA_TOKEN`): keep its names and its switch, and adapt the snippets. Move to one token only when asked.
- A client-only app, with no server, cannot keep a token secret: tell the user.

## Token Validation Pattern

Enable endpoint validates requests via shared secret:

```ts
// Parse query string parameters
const token = request.searchParams.get('token');

// Ensure that the request is coming from a trusted source
if (!SECRET_API_TOKEN || token !== SECRET_API_TOKEN) {
  // Return 401 unauthorized
}
```

`SECRET_API_TOKEN` is a random string in env vars. Not a DatoCMS token — shared secret between app and DatoCMS.

**Important:** Disable endpoint needs NO token validation. Just removes cookie and redirects. Safe because it only reduces access.

## Open Redirect Prevention

Validate the decoded redirect parameter before passing that same value to the framework redirect. Accept relative paths, queries, and fragments; reject absolute URLs, protocol-relative URLs, backslashes, control characters, and surrounding whitespace. Parsing against a base alone is insufficient: `//example.org` parses successfully but changes the destination origin.

```ts
function isRelativeUrl(path: string): boolean {
  if (
    path !== path.trim() ||
    /[\u0000-\u001F\u007F\\]/.test(path) ||
    path.startsWith('//') ||
    /^[a-z][a-z0-9+.-]*:/i.test(path)
  ) {
    return false;
  }

  try {
    const base = new URL('https://preview.invalid/');
    return new URL(path, base).origin === base.origin;
  } catch {
    return false;
  }
}
```

Use in every endpoint that redirects:

```ts
const redirectUrl = request.searchParams.get('redirect') || '/';

if (!isRelativeUrl(redirectUrl)) {
  // Return 422 - "URL must be relative!"
}
```

## Cookie Attributes for Iframe Support

DatoCMS loads your site in an iframe. Third-party cookies need specific attributes:

- **`partitioned: true`** — CHIPS (Cookies Having Independent Partitioned State), separate cookie jar per top-level site
- **`sameSite: 'none'`** — cross-site context (your site in DatoCMS iframe)
- **`secure: true`** — required when `sameSite` is `'none'`

Must set on all cookie operations (set, delete) for draft mode.

### Next.js Special Case

Next.js `draftMode()` API sets `__prerender_bypass` cookie but NOT `partitioned`. Rewrite after `draft.enable()` or `draft.disable()`:

```ts
async function makeDraftModeWorkWithinIframes() {
  const cookie = (await cookies()).get('__prerender_bypass')!;

  (await cookies()).set({
    name: '__prerender_bypass',
    value: cookie?.value,
    httpOnly: true,
    path: '/',
    secure: true,
    sameSite: 'none',
    partitioned: true,
  });
}
```

### Other Frameworks (Nuxt, SvelteKit, Astro)

These frameworks use a custom cookie with a JWT token. The cookie attributes are set directly when creating/deleting the cookie.

## Query Function Modification

Modify `executeQuery` wrapper (or create one):

1. Accept `includeDrafts` option
2. Send the same [site token](#the-site-token) in both cases (a repo with two tokens keeps its switch)
3. Default to `excludeInvalid: true` (stable schema; while validations are changing it can error for minutes: use `filter: { _isValid: { eq: true } }` then, see `datocms-cda`)

```ts
const result = await executeQuery(query, {
  variables: options?.variables,
  excludeInvalid: true,
  includeDrafts: options?.includeDrafts,
  token: READONLY_API_TOKEN,
});
```

## Error Handling

Catch errors with shared `handleUnexpectedError` utility:

```ts
import { serializeError } from 'serialize-error';

function handleUnexpectedError(error: unknown) {
  try {
    throw error;
  } catch (e) {
    console.error(e);
  }

  // Return 500 with serializeError(error)
}
```

Logs error, serializes to response-safe shape. Requires `serialize-error` package.

## Environment Variables

Core env variables (names vary by framework):

| Variable | Description | Where to find it |
| - | - | - |
| Read-only API token | Reads published and draft content; server only | DatoCMS → Project settings → API tokens ([details](#the-site-token)) |
| Secret API Token | Shared secret for endpoint authentication | Generate with `openssl rand -hex 32` |
| Signed Cookie JWT Secret | Secret for signing the draft mode JWT cookie (non-Next.js only) | Generate with `openssl rand -hex 32` |
| Draft Mode Cookie Name | Name of the draft mode cookie (non-Next.js only) | Choose any name, e.g., `datocms-draft-mode` |

Next.js doesn't need JWT secret or cookie name — uses built-in `draftMode()` with `__prerender_bypass` cookie.

## JWT-Based Draft Mode (Nuxt, SvelteKit, Astro)

JWT-signed cookie for frameworks without built-in draft mode:

### Enable

1. Sign JWT with draft mode state (`{ enabled: true }`)
2. Set as cookie with CHIPS-compatible attributes

### Disable

1. Delete cookie (same attributes)

### Check

1. Read cookie
2. Verify JWT signature
3. Return payload's `enabled` state (falsy if missing/invalid)

JWT secret must be strong random string in env vars.
