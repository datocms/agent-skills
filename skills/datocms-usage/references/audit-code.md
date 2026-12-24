# Auditing Code for Usage

## Find every call site

```bash
rg -n "graphql\.datocms\.com|@datocms/cda-client|executeQuery|react-datocms|vue-datocms|@datocms/svelte|@datocms/astro|datocms-listen|@datocms/cma-client|site-api\.datocms\.com|datocms-assets\.com|stream\.mux\.com" --glob '!node_modules'
```

Usage also comes from outside the app folder: `.github/workflows`, scheduled jobs, `scripts/`, serverless functions, uptime monitors, staging and preview deployments, plugins, mobile apps, other repositories sharing a token. The token and IP counters tell which exist.

## What triggers each call site

| Trigger | Signs | Per month |
| - | - | - |
| Build | Next `generateStaticParams`, Astro `getStaticPaths`, SvelteKit `prerender`, Eleventy / Gatsby data files | requests per build x builds |
| Server render | Next `force-dynamic`, `cache: "no-store"`, `cookies()` / `headers()` in the route, `getServerSideProps`; Astro `output: "server"`; Nuxt server routes, `useAsyncData` / `useFetch` on first load; SvelteKit `+page.server` / `+layout.server` load; Remix loaders | requests per page view x page views, crawlers included |
| Browser | `"use client"` + `fetch` / `useEffect`, a `NEXT_PUBLIC_` / `PUBLIC_` / `VITE_` token, `ssr: false`, Nuxt `useAsyncData` and SvelteKit universal loads re-run on client-side navigation, mobile apps | requests per visit or navigation x visits |
| Timer | `setInterval`, `refetchInterval`, `refreshInterval`, cron, scheduled workflow, monitoring ping | open clients x runs a day x days |
| Content change | `useQuerySubscription`, `subscribeToQuery`, webhook handlers | relevant changes x distinct subscriptions |
| Manual | scripts, imports, migrations | once |

Count requests, not queries in the source:

- A loop paging 20 at a time over 2,000 records = 100 requests; pages of 500 = 4.
- A query inside a layout or shared component runs once per page built or rendered.
- Path generation plus a second fetch per page = records + pages requests each build.
- Framework cache defaults differ by version (Next 15 and later: `fetch` is not cached unless opted in): read the cache setup, do not assume. Details: **datocms-frontend-integrations**.
- Real-time: a per-visitor value in the variables or any other request detail (a timestamp, a user id, a header) makes every subscription distinct, so nothing is shared.

## Assets and video

- `<img src={upload.url}>` or a CSS background with a bare asset URL: the original file, every view.
- Transformation parameters far above the displayed size (`w`, `dpr`, `q=100`, `fm=png` for photos).
- Carousels, galleries, tabs loading every item eagerly (no `loading="lazy"`).
- `<video src={upload.url}>` or any `datocms-assets.com` `.mp4` URL: the whole file as bandwidth, per visitor when it autoplays.
- Players with `autoPlay`, `loop`, `preload="auto"`, many players on one page, hover previews: streaming time without a click.
- No resolution cap, where 4K streaming is enabled for the account (elsewhere a cap changes nothing).
- Large downloads (PDF, zip) preloaded or linked on every page.

## Estimates

| Resource | Formula |
| - | - |
| CDA calls | Sum over call sites: requests per trigger x triggers per month |
| CMA calls | Requests per run x runs per month, plus site code x page views |
| Bandwidth | Sum of bytes per file x files per view x views, plus API response bytes |
| Video | Plays x seconds watched / 60; seconds above 1080p x 3 |

Bytes per file: measure (`curl -sI '<url>' | grep -i content-length`, or the upload's `size` for an untransformed file), do not guess. Returning visitors reuse the browser cache: the bandwidth figure is an upper bound — say so.
