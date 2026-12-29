# Real-Time Updates Concepts

Reference for real-time content updates in DatoCMS — live content streaming without page reloads.

## Contents

- What Real-Time Updates Are
- How It Works
- When to Use
- Client Libraries
- Pattern: Fetch Initial + Subscribe
- The Subscription Route
- Initialization Options
- Connection Status
- Error Object
- Critical: The `fetcher` Gotcha
- Rate Limiting
- Error Handling

## What Real-Time Updates Are

DatoCMS Real-time Updates API pushes content changes via Server-Sent Events (SSE). Frontend receives updates when editors modify records, no page reload needed.

## How It Works

1. **Client POSTs GraphQL query** to a route of the site, which registers it on `https://graphql-listen.datocms.com` with the API token
2. **Server returns ephemeral channel URL** (expires 15 seconds)
3. **Client connects via EventSource** (SSE) to channel URL
4. **Server pushes events:**
   - `update` — New query result data
   - `channelError` — Error occurred, includes `fatal` flag

DatoCMS client libraries abstract SSE connection, reconnection, and event parsing.

## When to Use

- **Draft mode previews** — Editors see changes as they type, no refresh. The common case
- **Visitor-facing live content** — Only when the user wants it (e.g., live events, breaking news), page by page: every open page holds one connection

## Client Libraries

Framework-specific libraries wrap SSE subscription:

| Framework | Package | API |
| - | - | - |
| React / Next.js | `react-datocms` | `useQuerySubscription` hook |
| SvelteKit | `@datocms/svelte` | `querySubscription` store |
| Nuxt | `datocms-listen` | `subscribeToQuery` with explicit Vue scope disposal; see `nuxt.md` |
| Vue components | `vue-datocms` | `useQuerySubscription` composable; see lifecycle guidance in `vue-realtime.md` |
| Astro | `@datocms/astro` | `QueryListener` component |

## Pattern: Fetch Initial + Subscribe

Same pattern in draft mode and, when the user wants it, for visitors:

```
Server: executeQuery(query, { token, includeDrafts })            includeDrafts: from the draft mode session
         ↓ initialData
Client: useQuerySubscription({ query, variables, initialData, channelCreationUrl })
         ↓ query + variables
Route:  createChannel(query, { token, variables, includeDrafts })   same session, same options
         ↓ channel URL
Client: display data (auto-updates on changes)
```

## The Subscription Route

A route of the site creates the channel with `createChannel()` from `datocms-listen`, so [the token stays on the server](draft-mode-concepts.md#the-site-token). The browser subscribes with `channelCreationUrl` set to the route.

```ts
import { createChannel, RequestRefusedError, TooManyRequestsError } from 'datocms-listen';

/**
 * Registers a query of an editor in draft mode and returns the URL of its
 * channel. The browser sends only the query and its variables.
 */
export async function POST(request: Request): Promise<Response> {
  const draftModeEnabled = isDraftModeEnabled(request);
  // Live updates are for editors in draft mode.
  if (!draftModeEnabled) {
    return new Response('Draft mode is off', { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.query !== 'string') {
    return new Response('Missing query', { status: 400 });
  }
  try {
    const { url } = await createChannel(body.query, {
      token: READONLY_API_TOKEN,
      variables: body.variables,
      includeDrafts: draftModeEnabled,
      excludeInvalid: true,
    });
    return Response.json({ url }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof RequestRefusedError || error instanceof TooManyRequestsError) {
      // The browser tries again after a 429, and stops after another 4xx status.
      const retryAfter = error.response.headers.get('Retry-After');
      return new Response(null, {
        status: error.response.status,
        headers: retryAfter ? { 'Retry-After': retryAfter } : {},
      });
    }
    throw error;
  }
}
```

- Per framework: [Next.js](nextjs.md#subscription-route), [Nuxt](nuxt.md#subscription-route), [SvelteKit 2](sveltekit.md#subscription-route) and [3](sveltekit-3.md#subscription-route), [Astro](astro.md#subscription-route).
- The route answers in draft mode only: `isDraftModeEnabled` is the helper of the pages. Live updates for visitors → leave out the 403 check: with no session the channel has published content. If the pages need a login, the route checks it too.
- Give `createChannel()` the same options as the site's query wrapper (`environment`, `contentLink`, `baseEditingUrl`): share one `buildRequestOptions()` between the two, as the framework references do. A missing `environment` reads the primary one.
- Never cache the response: the URL lives 15 seconds, and the browser asks for a new one at every connection.
- `datocms-listen` without `createChannel`, or an SDK without `channelCreationUrl` in its types → update the package: `datocms-listen` 1.1.0, `react-datocms` 8.2.0, `vue-datocms` 8.2.0, `@datocms/svelte` 4.3.0, `@datocms/astro` 0.8.0, or later. Never give the token to the browser instead.

## Initialization Options

All framework implementations accept same core options:

| Option | Type | Required | Default | Description |
| - | - | - | - | - |
| `enabled` | boolean | No | `true` | Whether subscription is active |
| `query` | string \| `TypedDocumentNode` | Yes | — | GraphQL query to subscribe to |
| `channelCreationUrl` | string | Yes | — | URL of the [subscription route](#the-subscription-route) |
| `variables` | Object | No | — | GraphQL variables for query |
| `initialData` | Object | No | — | Initial data for first render (e.g., server-fetched) |
| `reconnectionPeriod` | number | No | `1000` | Milliseconds to wait before reconnecting on network error |
| `fetcher` | fetch-like function | No | `window.fetch` | Custom fetch function for registration query |
| `eventSourceClass` | EventSource-like class | No | `window.EventSource` | Custom EventSource class for SSE connection |

The route sets the other options (`includeDrafts`, `excludeInvalid`, `environment`, `contentLink`, `baseEditingUrl`): the types refuse them next to `channelCreationUrl`.

## Connection Status

| Status | Description |
| - | - |
| `connecting` | Subscription channel trying to connect |
| `connected` | Channel open, receiving live updates |
| `closed` | Channel closed: fatal error (e.g., invalid query), [refused request](#error-handling), `enabled: false`, or the wait before a reconnection |

## Error Object

| Property | Type | Description |
| - | - | - |
| `code` | string | Error code (e.g., `INVALID_QUERY`, `SUBSCRIPTION_NOT_STARTED`, `SUBSCRIPTION_STOPPED`: see [Error Handling](#error-handling)) |
| `message` | string | Human-friendly error description |
| `response` | Object | Raw response from endpoint (if available) |

## Critical: The `fetcher` Gotcha

**Define `fetcher` as stable reference outside component render cycle.** Inline definitions create new function references on every render/re-evaluation, causing infinite reconnection loop.

- **React:** Define `fetcher` as `const` outside component function
- **Vue:** Define `fetcher` as `const` before calling `useQuerySubscription`
- **Svelte:** Define `fetcher` at top of `<script>` block
- **Astro:** Define `fetcher` before passing to `<QueryListener>`

## Rate Limiting

- **Max 500 concurrent SSE connections** per DatoCMS project — each active subscription holds one (a page with several subscribed components uses several)
- **Update events consume CDA API requests** — each update re-executes query
- **Homogeneous connections** (same query, variables and options) share load efficiently — DatoCMS deduplicates identical subscriptions

## Error Handling

Subscription libraries surface errors with `fatal` flag:

- **`fatal: true`** — Connection cannot recover. Reconnection won't help. In draft mode, show the error.
- **`fatal: false`** — Transient error. Library automatically attempts to reconnect.

When the route refuses a request (3xx/4xx, but not 429), the subscription stops:

| Refused request | React, Vue, Svelte (`status: 'closed'`) |
| - | - |
| First one | `error.code: 'SUBSCRIPTION_NOT_STARTED'` |
| Reconnection | `error.code: 'SUBSCRIPTION_STOPPED'` |

- Keep the content on the page in both cases: only the updates stop, and `data` holds `initialData` or the last update.
- 429, 5xx and network errors: no `error`, the library tries again.
- A first response that is not JSON or has no `url` is final too (`SUBSCRIPTION_NOT_STARTED`).
- Astro `<QueryListener />` writes the refused request to the browser console, one time.
- `subscribeToQuery` from `datocms-listen`: a refused first request rejects the promise, a refused reconnection goes to `onError`. `unsubscribe()` stops the subscription at any moment, also after a reconnection (`datocms-listen` 1.1.0 or later).

See [Error Object](#error-object) table for full error shape.
