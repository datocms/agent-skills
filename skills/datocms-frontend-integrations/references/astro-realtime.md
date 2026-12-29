# Astro Real-Time Updates — `<QueryListener />`

Astro component for live content reloads via DatoCMS's [Real-time Updates API](https://www.datocms.com/docs/real-time-updates-api/api-reference). **Fundamentally different from React/Vue/Svelte** — instead of updating data in place, `<QueryListener />` triggers a **full page reload** when query content changes. This makes it ideal for instant previews while editing content in DatoCMS.

`<QueryListener />` is based on the `subscribeToQuery` helper from the [datocms-listen](https://www.npmjs.com/package/datocms-listen) package and automatically reconnects on network failures.

See `realtime-concepts.md` for shared initialization options and the `fetcher` gotcha.

## Setup

```js
import { QueryListener } from '@datocms/astro/QueryListener';
```

**Note:** `@datocms/astro` uses subpath imports — always import from `@datocms/astro/QueryListener`, not from `@datocms/astro`.

## Basic Usage

The pattern for `<QueryListener />` is fundamentally different from React's `useQuerySubscription`, Vue's `useQuerySubscription`, or Svelte's `querySubscription`:

1. **Fetch data server-side** in the Astro frontmatter (as usual)
2. **Render the page** with the server-fetched data (as usual)
3. **Add `<QueryListener />`** at the bottom, in draft mode — it subscribes client-side and triggers a page reload when content changes

```astro
---
import { QueryListener } from '@datocms/astro/QueryListener';
import { executeQuery } from '@datocms/cda-client';
import { buildRequestOptions } from '~/lib/datocms/executeQuery';
import { isDraftModeEnabled } from '~/lib/draftMode';

const draftMode = isDraftModeEnabled(Astro.cookies);

const query = `
  query {
    homepage {
      title
    }
  }
`;

// Result: this query's shape; a string query returns `unknown` without it.
const data = await executeQuery<Result>(query, buildRequestOptions(draftMode));
---

<h1>{data.homepage.title}</h1>

{draftMode && <QueryListener query={query} channelCreationUrl="/api/realtime-subscriptions" />}
```

When content changes in DatoCMS, `<QueryListener />` detects the change and reloads the page, causing Astro to re-fetch the data server-side with the updated content. `channelCreationUrl` is a [route of the site](astro.md#subscription-route) that creates the channel: no token in the browser. The page and the route share [`buildRequestOptions()`](astro.md#query-function-modification), so both read the same content.

## Conditional Rendering

Render `<QueryListener />` in draft mode. For visitors only when the user wants live published pages: then the [route](astro.md#subscription-route) answers them too.

## Initialization Options

See `realtime-concepts.md` for the full options table. `<QueryListener />` accepts the same core options as props, except `fetcher`, `eventSourceClass` and the callbacks (`onUpdate`, `onStatusChange`, `onChannelError`, `onError`, `onEvent`): the page reloads instead. It adds `reloadDelayMs` (default 2000): the wait before that reload.

## Key Differences from React, Vue, and Svelte

| Feature | React / Vue / Svelte | Astro |
| - | - | - |
| Mechanism | Live data update in place | Page reload on content change |
| Component/hook | `useQuerySubscription` / `querySubscription` | `<QueryListener />` |
| State management | Returns reactive `data`, `error`, `status` | No client state — server re-renders on reload |
| Connection status | Available via returned state | Not exposed (internal) |
| Error handling | Available via `error` state | Not exposed (internal) |
| Use case | SPAs with live-updating UI | SSR/SSG pages with draft preview reloading |

The page-reload approach is a natural fit for Astro's server-first architecture. Content is always rendered server-side, and `<QueryListener />` simply triggers a re-render when changes are detected.
