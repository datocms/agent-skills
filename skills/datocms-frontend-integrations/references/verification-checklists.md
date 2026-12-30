# Verification Checklists

Use only the sections that match the work you actually performed.

When real credentials and routes are available, run the app and check a representative public page and the affected preview flow, including response status and rendered content. Use a browser for client features such as click-to-edit and subscriptions. A successful build alone does not verify server rendering or request context. State which runtime checks remain unverified if execution is unavailable.

## Contents

- Setup Flows
- Component Integrations
- Search and Crawl

## Setup Flows

### Draft Mode

- Enable flow validates the shared secret token.
- Disable flow clears draft state without requiring authentication.
- The decoded redirect target passes `isRelativeUrl()` before that same value is redirected: relative destinations work; absolute, protocol-relative, backslash, and control-character variants are rejected.
- Cookies use iframe-safe attributes where required.
- The shared query wrapper supports `includeDrafts` and `excludeInvalid: true`; `includeDrafts` depends on a server-verified draft check.
- Secrets come from environment variables only. The API token is in no HTML, payload, cookie or bundle, also in draft mode: load a page in both modes, navigate to another one, and search for it.

### Web Previews

- Preview-links endpoint validates the shared secret token; verification asserts the response without printing its secret-bearing URLs.
- CORS headers and `OPTIONS` handling are present.
- Unexpected errors are serialized consistently.
- If `frame-ancestors` is present, it allows both the exact DatoCMS project origin and `https://plugins-cdn.datocms.com`; if absent, no CSP directive was added solely for Web Previews.
- Record-to-route mappings are complete, or the missing mappings are called out clearly.

### Content Link

- Draft queries enable `contentLink: 'v1'` and `baseEditingUrl`.
- Production queries do not ship stega output.
- The root `ContentLink` component is mounted in the right place.
- Router integration matches the framework:
  - React / Next.js uses `onNavigateTo` and `currentPath`.
  - Vue uses `on-navigate-to` and `current-path`.
  - Nuxt uses the client-only `createController` wrapper calling `setCurrentPath` in `router.afterEach`, mounted in `<ClientOnly>` only in draft mode.
  - SvelteKit uses `onNavigateTo` and `currentPath`.
  - Astro uses only its supported props.
- Structured Text boundaries are present only where the framework expects them.
- **Editing targets:** Check resolved targets and collision warnings with encoded input. Each group has one owner; independent fields retain their own targets; intentionally non-editable text contains no stega in the rendered DOM.
- **Stega leakage:** Apply the [per-use stripping rules](./content-link-concepts.md#when-to-strip-stega), including non-render values, known slug-field exemptions, and source-side opt-out where appropriate. Use `revealStega()` to inspect invisible metadata; a successful build alone does not verify editing behavior.

### Real-Time Updates

- The correct subscription primitive is used for the framework.
- The browser subscribes with `channelCreationUrl`; the options of the route (`excludeInvalid` included) match the query wrapper.
- A subscription request with no draft mode session gets a 403, or published content if visitors have live updates.
- A request to these routes (content route included) with no draft mode session never gets drafts, also when its body, query string or headers ask for them. A body with no `query` gets a 400 or 422.
- Outside draft mode, the payload of a page with no live updates for visitors has no query and no variables.
- If the pages need a login, these routes refuse a request without it.
- Only the pages that need it are live for visitors.
- A refused subscription request leaves the content on the page.
- Navigation and unmounting release the previous subscription, including connections still opening.
- React / Vue custom fetchers are defined outside reactive render scope.
- Astro uses page reload behavior through `<QueryListener />`, not live data hooks.

### Cache Tags

- The framework uses the correct raw query pattern for tags.
- Webhook auth is enforced.
- Tag extraction reads the Dato payload shape correctly.
- Invalidations target a concrete database, CDN, or purge adapter, or the missing provider choice is called out.
- Tags include every contributing query and use the provider's delimiter.
- Draft requests bypass shared caches and cannot replace published tag mappings.
- Every purge batch is awaited; retries are bounded and failures do not return success.
- Deployment invalidation covers caches that survive deploys.

## Component Integrations

### Responsive Images

- GraphQL uses `responsiveImage` with `imgixParams: { auto: format }`.
- The component choice matches the framework and desired behavior.
- The query avoids redundant payload fields where possible.
- Astro imports use `@datocms/astro/Image`.

### Structured Text

- The query includes `value`, `links`, `blocks`, and `inlineBlocks` when custom rendering needs them.
- Every referenced record includes `id` and `__typename`.
- Renderer strategy matches the framework:
  - React uses renderers or node rules.
  - Vue uses `h()`-based renderers.
  - Svelte uses predicate-component tuples.
  - Astro uses `__typename`-keyed component maps.
- Content Link boundaries appear only on supported block or inline record components.

### Video

- The project installs the correct peer dependency for the framework.
- The query includes at least `muxPlaybackId`.
- Astro-only projects without React integration use a supported fallback instead of a nonexistent native player.

### SEO and Meta Tags

- Page-level SEO tags are combined with site favicon tags.
- Canonical tag is absolute and built by the single [site URL helper](./seo-concepts.md#canonical-urls-and-site-url).
- The framework-specific helper is correct:
  - React: `renderMetaTags()`, `toNextMetadata()`, or `toRemixMeta()`
  - Vue: `toHead()`
  - Svelte: `<Head />`
  - Astro: `<Seo />`
- Astro imports use the correct subpath.

### Site Search

- React / Vue widget-based setups use `@datocms/cma-client-browser`.
- Svelte, Astro, and custom stacks use the low-level Search API pattern.
- `search_index_id` is always explicit.
- Browser code uses a search-only token (type `site_search`, or a role that allows nothing else).
- Missing index ids, tokens, or route wiring are called out clearly.

## Search and Crawl

### Robots and Sitemaps

- Dato crawler `Allow` rules appear before any catch-all `Disallow: /`.
- One group per crawler user agent; `robots.txt` has an absolute `Sitemap:` directive.
- Sitemap output only contains URLs under the configured public site URL.
- Each public section has an explicit route builder and `lastmod` source.
- Suffix-specific Dato crawler groups are emitted only when they are actually needed.
