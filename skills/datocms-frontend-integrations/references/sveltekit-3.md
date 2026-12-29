# SvelteKit 3 — Draft Mode Reference

This reference contains the exact code patterns for implementing draft mode in a SvelteKit project with DatoCMS. Sections are organized by feature — always follow `## Core`, then follow optional sections only for features the user selected.

The snippets are written for SvelteKit 3 (`@sveltejs/kit@3`, `latest`; peers: Svelte ^5.57.1, Vite ^8.0.12, TypeScript ^6 (not 7), `@sveltejs/vite-plugin-svelte` ^7; Node >=22.17), type-checked and built on 3.4.0. A SvelteKit 2 project (`@sveltejs/kit@2`): use [sveltekit.md](./sveltekit.md), these snippets do not build there. Kit 3 project setup they rely on: `"extends": "$app/tsconfig"` in `tsconfig.json`, `sveltekit({ adapter })` in `vite.config.ts` (no `svelte.config.js`), `#lib` in `package.json` `imports` (`"#lib": "./src/lib/index.js"`, `"#lib/*": "./src/lib/*"`; `$lib` is gone) and every variable declared in `src/env.ts`. Check the installed `@sveltejs/kit` version before editing.

## Contents

- Core
- Web Previews (Optional)
- Content Link (Optional)
- Real-Time Updates (Optional)
- Cache Tags (Optional)

## Core

### File Structure

```
src/routes/api/
├── draft-mode/
│   ├── enable/+server.ts
│   └── disable/+server.ts
└── utils.ts
src/lib/
├── draftMode.server.ts
└── datocms/
    └── queries.ts            (modify existing or create)
```

### Enable Endpoint

**File:** `src/routes/api/draft-mode/enable/+server.ts`

```ts
import { PRIVATE_SECRET_API_TOKEN } from '$app/env/private';
import { enableDraftMode } from '#lib/draftMode.server.js';
import { redirect } from '@sveltejs/kit';
import { handleUnexpectedError, invalidRequestResponse, isRelativeUrl } from '../../utils';
import type { RequestHandler } from './$types';

/**
 * This route handler enables Draft Mode and redirects to the given URL.
 */
export const GET: RequestHandler = (event) => {
  const { url } = event;

  const token = url.searchParams.get('token');
  const redirectUrl = url.searchParams.get('redirect') || '/';

  try {
    if (!PRIVATE_SECRET_API_TOKEN || token !== PRIVATE_SECRET_API_TOKEN) {
      return invalidRequestResponse('Invalid token', 401);
    }

    if (!isRelativeUrl(redirectUrl)) {
      return invalidRequestResponse('URL must be relative!', 422);
    }

    enableDraftMode(event);
  } catch (error) {
    return handleUnexpectedError(error);
  }

  redirect(307, redirectUrl);
};
```

Key points:

- Uses named imports from `$app/env/private` for environment variables (declared in `src/env.ts`, see Core Environment Variables)
- Uses SvelteKit's `redirect(307, url)` for redirects
- Exports `GET` as a `RequestHandler`

### Disable Endpoint

**File:** `src/routes/api/draft-mode/disable/+server.ts`

```ts
import { disableDraftMode } from '#lib/draftMode.server.js';
import { redirect } from '@sveltejs/kit';
import { handleUnexpectedError, invalidRequestResponse, isRelativeUrl } from '../../utils';
import type { RequestHandler } from './$types';

/**
 * This route handler disables Draft Mode and redirects to the given URL.
 */
export const GET: RequestHandler = (event) => {
  const { url } = event;
  const redirectUrl = url.searchParams.get('redirect') || '/';

  try {
    if (!isRelativeUrl(redirectUrl)) {
      return invalidRequestResponse('URL must be relative!', 422);
    }

    disableDraftMode(event);
  } catch (error) {
    return handleUnexpectedError(error);
  }

  redirect(307, redirectUrl);
};
```

### Draft Mode Helper

**File:** `src/lib/draftMode.server.ts`

```ts
import { PRIVATE_SIGNED_COOKIE_JWT_SECRET } from '$app/env/private';
import { PUBLIC_DRAFT_MODE_COOKIE_NAME } from '$app/env/public';
import type { Cookies, RequestEvent } from '@sveltejs/kit';
import jwt, { type JwtPayload } from 'jsonwebtoken';

type CookieOptions = NonNullable<Parameters<Cookies['set']>[2]>;

/**
 * Generates a JSON Web Token (JWT) that is used as a signed cookie for
 * entering Draft Mode.
 */
function jwtToken() {
  return jwt.sign({ enabled: true }, PRIVATE_SIGNED_COOKIE_JWT_SECRET);
}

const DRAFT_MODE_COOKIE_SERIALIZE_OPTIONS: CookieOptions = {
  path: '/',
  partitioned: true,
  sameSite: 'none',
  secure: true,
  httpOnly: false,
};

/**
 * Sets the signed cookie required to enter Draft Mode.
 */
export function enableDraftMode(event: RequestEvent) {
  event.cookies.set(
    PUBLIC_DRAFT_MODE_COOKIE_NAME,
    jwtToken(),
    DRAFT_MODE_COOKIE_SERIALIZE_OPTIONS,
  );
}

/**
 * Disables Draft Mode by deleting the cookie.
 */
export function disableDraftMode(event: RequestEvent) {
  event.cookies.delete(
    PUBLIC_DRAFT_MODE_COOKIE_NAME,
    DRAFT_MODE_COOKIE_SERIALIZE_OPTIONS,
  );
}

/**
 * Checks if Draft Mode is enabled for a given request by verifying the JWT.
 */
export function isDraftModeEnabled(event: RequestEvent) {
  const cookie = event.cookies.get(PUBLIC_DRAFT_MODE_COOKIE_NAME);

  if (!cookie) {
    return false;
  }

  try {
    const payload = jwt.verify(cookie, PRIVATE_SIGNED_COOKIE_JWT_SECRET) as JwtPayload;
    return payload.enabled as boolean;
  } catch (e) {
    return false;
  }
}

/**
 * Returns the HTTP headers needed to enable Draft Mode.
 */
export function draftModeHeaders(): HeadersInit {
  return {
    Cookie: `${PUBLIC_DRAFT_MODE_COOKIE_NAME}=${jwtToken()};`,
  };
}
```

Key points:

- JWT payload is `{ enabled: true }`
- Private env vars from `$app/env/private`, public from `$app/env/public` (named exports)
- Cookie options type is derived from `Cookies['set']` because the `cookie` package types differ by Kit major (Kit 3: cookie 2 `SerializeOptions`, where importing `CookieSerializeOptions` fails; Kit 2: cookie 0.x `CookieSerializeOptions`). Kit 3 defaults `path` to `/`; Kit 2 needs `& { path: string }`
- `httpOnly: false` — the cookie needs to be readable by client-side JavaScript for draft mode detection

### Utils

**File:** `src/routes/api/utils.ts`

```ts
import { serializeError } from 'serialize-error';

export function withCORS(responseInit?: ResponseInit): ResponseInit {
  return {
    ...responseInit,
    headers: {
      ...responseInit?.headers,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'OPTIONS, POST, GET',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  };
}

export function handleUnexpectedError(error: unknown) {
  try {
    throw error;
  } catch (e) {
    console.error(e);
  }

  return invalidRequestResponse(serializeError(error), 500);
}

export function invalidRequestResponse(error: unknown, status = 422) {
  return Response.json(
    {
      success: false,
      error,
    },
    withCORS({ status }),
  );
}

export function successfulResponse(data?: unknown, status = 200) {
  return Response.json(
    {
      success: true,
      data,
    },
    withCORS({ status }),
  );
}

export function isRelativeUrl(path: string): boolean {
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

Key points:

- Uses `Response.json()` instead of `NextResponse.json()` (`json()` from `@sveltejs/kit` is deprecated in Kit 3)
- Same `withCORS`, `handleUnexpectedError`, `isRelativeUrl` pattern as other frameworks

### Query Function

**File:** `src/lib/datocms/queries.ts`

This is the main query helper for fetching DatoCMS content with draft mode support.

```ts
import { PRIVATE_DATOCMS_READONLY_API_TOKEN } from '$app/env/private';
import { isDraftModeEnabled } from '#lib/draftMode.server.js';
import { executeQuery } from '@datocms/cda-client';
import type { RequestEvent } from '@sveltejs/kit';
import type { TadaDocumentNode } from 'gql.tada';

/** Options of a request to DatoCMS. The pages and their real-time updates share them. */
export function buildRequestOptions(includeDrafts = false) {
  return {
    token: PRIVATE_DATOCMS_READONLY_API_TOKEN,
    includeDrafts,
    excludeInvalid: true,
  };
}

/**
 * Executes a GraphQL query against the DatoCMS CDA. Draft mode selects
 * draft or published content; the API token is the same.
 *
 * Use in `+page.server.ts` load functions.
 */
export async function performQuery<Result, Variables>(
  event: RequestEvent,
  query: TadaDocumentNode<Result, Variables>,
  variables?: Variables,
) {
  const draftModeEnabled = isDraftModeEnabled(event);

  return executeQuery(query, {
    variables,
    ...buildRequestOptions(draftModeEnabled),
  });
}
```

Published-only variant (no draft mode yet): drop `event` and the `#lib/draftMode.server.js` import (it doesn't exist before draft mode), no `includeDrafts`, also in `buildRequestOptions()`. [The token](draft-mode-concepts.md#the-site-token) is the same in both modes and stays on the server.

### Usage in `+page.server.ts`

```ts
import { performQuery } from '#lib/datocms/queries.js';
import { myQuery } from './query';

export async function load(event) {
  return {
    data: await performQuery(event, myQuery),
  };
}
```

### Core Environment Variables

```
PRIVATE_DATOCMS_READONLY_API_TOKEN=            # Read-only API token: published and draft content, server only
PRIVATE_SECRET_API_TOKEN=                       # Shared secret for endpoint auth
PRIVATE_SIGNED_COOKIE_JWT_SECRET=               # JWT signing secret
PUBLIC_DRAFT_MODE_COOKIE_NAME=                  # Cookie name, e.g. "datocms-draft-mode"
```

Kit 3 reads only variables declared in `src/env.ts` (`defineEnvVars` from `@sveltejs/kit/env`); each is a named export of `$app/env/private`, or of `$app/env/public` with `public: true`. Declare only the variables of the selected features:

**File:** `src/env.ts`

```ts
import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  PRIVATE_DATOCMS_READONLY_API_TOKEN: {},
  PRIVATE_SECRET_API_TOKEN: {},
  PRIVATE_SIGNED_COOKIE_JWT_SECRET: {},
  PUBLIC_DRAFT_MODE_COOKIE_NAME: { public: true },
  // Content Link (Optional)
  PRIVATE_DATOCMS_BASE_EDITING_URL: { schema: (value) => value },
  // Cache Tags (Optional)
  PRIVATE_CACHE_INVALIDATION_WEBHOOK_SECRET: {},
});
```

SvelteKit convention:

- Without a `schema`, a variable must be set (empty string allowed) or the build and app start fail; `schema: (value) => value` makes it optional
- `PRIVATE_`/`PUBLIC_` prefixes are naming convention only — privacy comes from `public: true`; no `privatePrefix`/`publicPrefix` in Kit 3

### Core Dependencies

Required (install if missing):

- `@datocms/cda-client` — `executeQuery`
- `jsonwebtoken` — For signing/verifying JWT cookies
- `@types/jsonwebtoken` — TypeScript types (dev dependency)
- `serialize-error` — For serializing error objects

`gql.tada` — `TadaDocumentNode`, only when the repo uses gql.tada typed queries.

## Web Previews (Optional)

### Preview Links Endpoint

**File:** `src/routes/api/preview-links/+server.ts`

```ts
import { PRIVATE_SECRET_API_TOKEN } from '$app/env/private';
import { recordToWebsiteRoute } from '#lib/datocms/recordInfo.js';
import { deserializeRawItem } from '@datocms/rest-client-utils';
import { handleUnexpectedError, invalidRequestResponse, withCORS } from '../utils';
import type { RequestHandler } from './$types';

export const OPTIONS: RequestHandler = ({ request }) => {
  return new Response('OK', withCORS());
};

type PreviewLink = {
  label: string;
  url: string;
  reloadPreviewOnRecordUpdate?: boolean | { delayInMs: number };
};

type WebPreviewsResponse = {
  previewLinks: PreviewLink[];
};

/**
 * Implements the Previews webhook required for the "Web Previews" plugin:
 *
 * https://www.datocms.com/marketplace/plugins/i/datocms-plugin-web-previews#the-previews-webhook
 */
export const POST: RequestHandler = async ({ request }) => {
  try {
    // The plugin sends the secret as a request header (Custom Headers: `Authorization: Bearer <secret>`)
    const token = request.headers.get('authorization')?.replace(/^Bearer /, '');

    if (!token || token !== PRIVATE_SECRET_API_TOKEN) {
      return invalidRequestResponse('Invalid token', 401);
    }

    const { item, locale } = await request.json();

    const recordUrl = await recordToWebsiteRoute(deserializeRawItem(item), locale);

    const response: WebPreviewsResponse = { previewLinks: [] };

    if (recordUrl) {
      if (item.meta.status !== 'published') {
        const draftUrl = new URL('/api/draft-mode/enable', request.url);
        draftUrl.searchParams.set('redirect', recordUrl);
        draftUrl.searchParams.set('token', token);
        response.previewLinks.push({
          label: 'Draft version',
          url: draftUrl.toString(),
        });
      }

      if (item.meta.status !== 'draft') {
        const publishedUrl = new URL('/api/draft-mode/disable', request.url);
        publishedUrl.searchParams.set('redirect', recordUrl);
        response.previewLinks.push({
          label: 'Published version',
          url: publishedUrl.toString(),
        });
      }
    }

    return Response.json(response, withCORS());
  } catch (error) {
    return handleUnexpectedError(error);
  }
};
```

Key points:

- Uses `deserializeRawItem` from `@datocms/rest-client-utils` so `recordToWebsiteRoute` can switch on `item.__itemTypeId`
- Uses `redirect` as the query parameter name (same as Next.js)

### `recordToWebsiteRoute`

**File:** `src/lib/datocms/recordInfo.ts`

Requires generated `cma-types` ([how](./web-previews-concepts.md#recordtowebsiteroute-pattern)).

```ts
import type { RawApiTypes } from '@datocms/cma-client';
import * as Schema from '#lib/datocms/cma-types.js';

/**
 * Maps a DatoCMS record to its frontend URL. Used by the preview-links endpoint.
 */
export async function recordToWebsiteRoute(
  item: RawApiTypes.Item<Schema.AnyModel>,
  _locale: string,
): Promise<string | null> {
  switch (item.__itemTypeId) {
    // Replace with your project's models. Each `case Schema.X.ID` narrows
    // `item.attributes` to that model's fields — no `as` casts needed.
    //
    // case Schema.Page.ID:
    //   return `/${item.attributes.slug}`;
    //
    // case Schema.BlogPost.ID:
    //   return `/blog/${item.attributes.slug}`;

    default:
      return null;
  }
}
```

### Web Previews Dependencies

Required: `@datocms/rest-client-utils`, `@datocms/cma-client` (`RawApiTypes`)

## Content Link (Optional)

### Query Function Content Link Addition

Add these two options to `buildRequestOptions()` from Core, and import `PRIVATE_DATOCMS_BASE_EDITING_URL` from `$app/env/private` — [subscription route](#subscription-route) uses the same function:

```ts
contentLink: includeDrafts ? ('v1' as const) : undefined,
baseEditingUrl: PRIVATE_DATOCMS_BASE_EDITING_URL,
```

The full query function with Content Link enabled:

```ts
import {
  PRIVATE_DATOCMS_BASE_EDITING_URL,
  PRIVATE_DATOCMS_READONLY_API_TOKEN,
} from '$app/env/private';
import { isDraftModeEnabled } from '#lib/draftMode.server.js';
import { executeQuery } from '@datocms/cda-client';
import type { RequestEvent } from '@sveltejs/kit';
import type { TadaDocumentNode } from 'gql.tada';

/** Options of a request to DatoCMS. The pages and their real-time updates share them. */
export function buildRequestOptions(includeDrafts = false) {
  return {
    token: PRIVATE_DATOCMS_READONLY_API_TOKEN,
    includeDrafts,
    excludeInvalid: true,
    contentLink: includeDrafts ? ('v1' as const) : undefined,
    baseEditingUrl: PRIVATE_DATOCMS_BASE_EDITING_URL,
  };
}

export async function performQuery<Result, Variables>(
  event: RequestEvent,
  query: TadaDocumentNode<Result, Variables>,
  variables?: Variables,
) {
  const draftModeEnabled = isDraftModeEnabled(event);

  return executeQuery(query, {
    variables,
    ...buildRequestOptions(draftModeEnabled),
  });
}
```

### ContentLink Component Setup

**File:** `src/lib/components/ContentLink.svelte` — the `@datocms/svelte` `<ContentLink>` from [svelte-content-link.md § SvelteKit Integration](./svelte-content-link.md#sveltekit-integration), plus `enableClickToEdit={true}`.

Then add it to your root layout (`src/routes/+layout.svelte`), only rendering when draft mode is enabled:

```svelte
<script lang="ts">
  import ContentLink from '#lib/components/ContentLink.svelte';

  let { data, children } = $props();
</script>

{#if data.isDraftMode}
  <ContentLink />
{/if}

{@render children()}
```

Pass `isDraftMode` from `+layout.server.ts`:

```ts
import { isDraftModeEnabled } from '#lib/draftMode.server.js';

export async function load(event) {
  return {
    isDraftMode: isDraftModeEnabled(event),
  };
}
```

### Structured Text with Content Link

Group/boundary rules and example: [svelte-content-link.md § Structured Text Integration](./svelte-content-link.md#structured-text-integration).

### Non-Text Field Example

For fields that cannot contain stega encoding (numbers, booleans, dates, JSON), use `data-datocms-content-link-url` with the record's `_editingUrl`:

```graphql
query {
  product {
    name
    price
    _editingUrl
  }
}
```

```svelte
<span data-datocms-content-link-url={product._editingUrl}>
  ${product.price}
</span>
```

### CSP Header for Web Previews Visual Tab

If the site already sends a `frame-ancestors` directive, make sure it allows both the exact DatoCMS project origin and the plugin CDN. Browsers check every ancestor in the nested iframe chain. If the directive is absent, do not add it solely for Web Previews.

For example, update the existing Content-Security-Policy header in `src/hooks.server.ts`, replacing `your-project` with the project's actual subdomain (or use its custom DatoCMS admin origin):

```ts
import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);

  response.headers.set(
    'Content-Security-Policy',
    "frame-ancestors 'self' https://your-project.admin.datocms.com https://plugins-cdn.datocms.com",
  );

  return response;
};
```

### Stega Stripping

Content Link embeds invisible characters in text fields. Use `stripStega()` from `@datocms/content-link` before string comparisons, SEO metadata, analytics, or URL generation from stega-carrying text. DatoCMS `slug` field type never carries stega — use directly. See `content-link-concepts.md` for full details and field-type exception list.

### Content Link Environment Variables

```
PRIVATE_DATOCMS_BASE_EDITING_URL=              # For Content Link
```

### Content Link Dependencies

- `@datocms/svelte` — `<ContentLink />`
- `@datocms/content-link` — stega utilities

## Real-Time Updates (Optional)

### Subscription Route

See [the concept](realtime-concepts.md#the-subscription-route).

**File:** `src/routes/api/realtime-subscriptions/+server.ts`

```ts
import { buildRequestOptions } from '#lib/datocms/queries.js';
import { isDraftModeEnabled } from '#lib/draftMode.server.js';
import { createChannel, RequestRefusedError, TooManyRequestsError } from 'datocms-listen';
import { handleUnexpectedError, invalidRequestResponse } from '../utils';
import type { RequestHandler } from './$types';

/**
 * Registers a query of an editor in draft mode and returns the URL of its
 * channel. The browser sends only the query and its variables.
 */
export const POST: RequestHandler = async (event) => {
  const draftModeEnabled = isDraftModeEnabled(event);

  // Live updates are for editors in draft mode.
  if (!draftModeEnabled) {
    return invalidRequestResponse('Draft mode is off', 403);
  }

  const body = await event.request.json().catch(() => null);

  if (typeof body?.query !== 'string') {
    return invalidRequestResponse('Missing query', 400);
  }

  try {
    const { url } = await createChannel(body.query, {
      variables: body.variables,
      ...buildRequestOptions(draftModeEnabled),
    });

    return Response.json({ url });
  } catch (error) {
    if (error instanceof RequestRefusedError || error instanceof TooManyRequestsError) {
      // The browser tries again after a 429, and stops after another 4xx status.
      const retryAfter = error.response.headers.get('Retry-After');
      return new Response(null, {
        status: error.response.status,
        headers: retryAfter ? { 'Retry-After': retryAfter } : {},
      });
    }

    return handleUnexpectedError(error);
  }
};
```

`buildRequestOptions()` is the function of the [pages](#query-function): page and updates always read the same content.

Live updates for visitors: leave out the 403 check. With no session the channel has published content.

### `generateRealtimeSubscription`

Replace Core `performQuery` with this version (returns data and subscription options); keep [`buildRequestOptions()`](#query-function) in the file, with its imports and Content Link options:

**File:** `src/lib/datocms/queries.ts`

```ts
import { PRIVATE_DATOCMS_READONLY_API_TOKEN } from '$app/env/private';
import { isDraftModeEnabled } from '#lib/draftMode.server.js';
import { executeQuery } from '@datocms/cda-client';
import type { QuerySubscriptionOptions } from '@datocms/svelte';
import type { RequestEvent } from '@sveltejs/kit';
import type { TadaDocumentNode } from 'gql.tada';
import { print } from 'graphql';

// Keep buildRequestOptions() here. The subscription route also imports it.

/**
 * Returns the options of the `querySubscription` store from @datocms/svelte.
 * Outside draft mode the browser receives only the data.
 *
 * Use in `+page.server.ts` load functions.
 */
export async function generateRealtimeSubscription<Result, Variables>(
  event: RequestEvent,
  query: TadaDocumentNode<Result, Variables>,
  variables?: Variables,
): Promise<QuerySubscriptionOptions<Result, Variables>> {
  const draftModeEnabled = isDraftModeEnabled(event);

  const data = await executeQuery(query, {
    variables,
    ...buildRequestOptions(draftModeEnabled),
  });

  if (!draftModeEnabled) {
    return { enabled: false, initialData: data };
  }

  return {
    enabled: true,
    query: print(query),
    variables,
    initialData: data,
    channelCreationUrl: '/api/realtime-subscriptions',
  };
}
```

### Usage in `+page.server.ts`

```ts
import { generateRealtimeSubscription } from '#lib/datocms/queries.js';
import { myQuery } from './query';

export async function load(event) {
  return {
    subscription: await generateRealtimeSubscription(event, myQuery),
  };
}
```

### Usage in `+page.svelte`

SvelteKit reuses page components when route parameters change. `querySubscription` captures its options at component initialization; it does not follow later prop changes. Put it in a child keyed by the server's subscription options so navigation replaces the old subscription and its initial data.

```svelte
<script lang="ts">
  import LiveContent from '#lib/LiveContent.svelte';

  let { data } = $props();
</script>

{#key data.subscription}
  <LiveContent options={data.subscription} />
{/key}
```

**File:** `src/lib/LiveContent.svelte`

```svelte
<script lang="ts">
  import { querySubscription } from '@datocms/svelte';

  let { options } = $props();
  const subscription = querySubscription(options);
</script>

{#if $subscription.data}
  <!-- Render your query's fields from $subscription.data -->
{/if}
```

The return value is one readable store, not an object of stores; use `$subscription.data`. Verify navigation between two slugs as well as a live edit on the current page. If the query selects `_editingUrl`, `baseEditingUrl` is required for published reads too.

Key points:

- The returned object reaches the browser: `query` is serialized with `print()` from `graphql`
- Live updates for visitors on a page: skip the early return for that page (an option of the helper), and [the 403 check of the route](#subscription-route)
- Uses `@datocms/svelte`'s `querySubscription` store on the client

### Real-Time Dependencies

- `@datocms/svelte` — For `querySubscription` store
- `datocms-listen` — For `createChannel()`
- `graphql` — For `print()` to serialize queries (needed by subscription)

## Cache Tags (Optional)

CDN-first cache tag invalidation for SvelteKit. Instead of revalidating all content on every change, this forwards DatoCMS cache tags to your CDN, which purges only the affected pages when content changes.

### When to Use

- Your SvelteKit site is deployed behind a CDN that supports tag-based purging (Netlify, Cloudflare, Fastly, Bunny)
- You want per-record granularity in cache invalidation

For the webhook payload structure and CDN header table, see [CDA cache tags](../../datocms-cda/references/draft-caching-environments.md#cache-tags).

### Modified Query Function

Switch from `executeQuery` to `rawExecuteQuery` to access the `x-cache-tags` response header. Keep [`buildRequestOptions()`](#query-function) in the file, with its imports and Content Link options.

The example assumes preview mode exists. For a published-only project, omit the draft helper and set `includeDrafts: false`. Preserve authenticated preview handling when already configured; do not add preview mode just to enable caching.

**File:** `src/lib/datocms/queries.ts`

```ts
import { PRIVATE_DATOCMS_READONLY_API_TOKEN } from '$app/env/private';
import { isDraftModeEnabled } from '#lib/draftMode.server.js';
import { rawExecuteQuery } from '@datocms/cda-client';
import type { RequestEvent } from '@sveltejs/kit';
import type { TadaDocumentNode } from 'gql.tada';

// Keep buildRequestOptions() here. The subscription route also imports it.

export async function performQueryWithCacheTags<Result, Variables>(
  event: RequestEvent,
  query: TadaDocumentNode<Result, Variables>,
  variables?: Variables,
) {
  const draftModeEnabled = isDraftModeEnabled(event);

  const [data, response] = await rawExecuteQuery<Result, Variables>(query, {
    variables,
    ...buildRequestOptions(draftModeEnabled),
    returnCacheTags: !draftModeEnabled,
    requestInitOptions: draftModeEnabled ? { cache: 'no-store' } : undefined,
  });

  const cacheTags = response.headers.get('x-cache-tags') ?? '';

  return { data, cacheTags, includeDrafts: draftModeEnabled };
}
```

### Setting CDN Headers

Use `createPageCacheTags` from the [manual CDN adapter reference](cache-tag-adapters.md). Collect every query contributing to the response before setting headers once:

```ts
import { createPageCacheTags } from '#lib/datocms/cache-tags.js';
import { performQueryWithCacheTags } from '#lib/datocms/queries.js';

export async function load(event) {
  const collector = createPageCacheTags();
  const results = await Promise.all([
    performQueryWithCacheTags(event, pageQuery),
    performQueryWithCacheTags(event, navigationQuery),
  ]);
  for (const result of results) collector.add(result.cacheTags, result.includeDrafts);
  event.setHeaders(collector.headers('cloudflare'));
  return { page: results[0].data, navigation: results[1].data };
}
```

Select the actual CDN. If layouts and pages fetch independently, keep one collector in request locals and finalize in the response hook after `resolve(event)`; do not call `setHeaders` repeatedly for the same header. Bypass shared caching for draft requests before lookup.

### Webhook Handler

Implement the [purge adapter contract](cache-tag-adapters.md#purge-adapter-contract), including its failure handling and completion requirements.

**File:** `src/routes/api/invalidate-cache/+server.ts`

Receives the DatoCMS cache tag invalidation webhook and calls your CDN's purge API:

```ts
import { purgeInBatches } from '#lib/datocms/cache-tags.js';
import { purgeBatch, purgeBatchSize } from '#lib/datocms/purge-adapter.js';
import { PRIVATE_CACHE_INVALIDATION_WEBHOOK_SECRET } from '$app/env/private';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const authHeader = request.headers.get('authorization');

  if (!PRIVATE_CACHE_INVALIDATION_WEBHOOK_SECRET || authHeader !== `Bearer ${PRIVATE_CACHE_INVALIDATION_WEBHOOK_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const tags: string[] = body?.entity?.attributes?.tags;
  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string' || !tag)) {
    return Response.json({ error: 'Invalid tags' }, { status: 400 });
  }

  if (tags.length === 0) {
    return Response.json({ purged: false });
  }

  try {
    await purgeInBatches(tags, purgeBatchSize, purgeBatch);
  } catch {
    return Response.json({ error: 'Cache invalidation failed' }, { status: 502 });
  }

  return Response.json({ purged: true, tags });
};
```

### Cache Tags Environment Variables

```
PRIVATE_CACHE_INVALIDATION_WEBHOOK_SECRET=   # Shared secret to verify webhook requests
# CDN-specific vars (uncomment for your CDN):
# PRIVATE_FASTLY_SERVICE_ID=                 # Fastly service ID
# PRIVATE_FASTLY_KEY=                        # Fastly API key
```

### Cache Tags Dependencies

No additional dependencies — `rawExecuteQuery` is provided by `@datocms/cda-client` which should already be installed.
