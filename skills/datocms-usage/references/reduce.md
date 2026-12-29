# Reducing Usage

Order by measured share: a saving on a resource far from its limit changes nothing. Each lever lists what it costs; the owner skill implements it.

## CDA calls

| Lever | Costs | Owner |
| - | - | - |
| Pre-render or cache on the site, invalidate with cache tags on publish | Short delay after publish; a webhook and a purge route to maintain | **datocms-frontend-integrations** |
| Time-based revalidation | Content stale up to the interval; at most one refresh per page per interval | **datocms-frontend-integrations** |
| Move browser-side fetches to the server or the build | No per-visitor freshness; the token leaves the browser (a gain) | **datocms-frontend-integrations** |
| Polling: longer interval, or one cached server endpoint the clients poll, or the Real-time Updates API | Less fresh, or one open connection per client under a per-project cap | **datocms-frontend-integrations** |
| Real-time: only in draft mode for editors, unless visitors need it; identical request (query, variables, every other detail) for every client | Visitors lose live updates | **datocms-frontend-integrations** |
| One request per page: merge queries, fetch shared data once, pass data from path generation to the page | Bigger queries (complexity limit) | **datocms-cda** |
| Pages of up to 500 records instead of the default 20 | Larger responses | **datocms-cda** |
| Build on publish (webhook) instead of on a timer | Build trigger to wire | **datocms-setup** |
| Staging, previews, monitors: own token each, cache them too, ping a static route | Setup work | **datocms-frontend-integrations** |

DatoCMS's own CDN cache does not lower the call count: only requests that never reach DatoCMS do.

## CMA calls

| Lever | Costs | Owner |
| - | - | - |
| Use the records a list call already returned instead of a `find` per record; pages of up to 500 (30 with `nested: true`) | None | **datocms-cma** |
| Ask only for changed records (filter, or react to a webhook) instead of re-reading everything | A webhook endpoint to host | **datocms-cma** |
| Run on change instead of on a timer; lower the frequency | Slower propagation | **datocms-cma** |
| Bulk publish, unpublish, destroy: up to 200 records per request | Errors handled per batch | **datocms-cma** |
| Keep high-frequency writes out of the CMS (view counts, likes, stock ticks): analytics or a key-value store | Another system to run | **datocms-cma** |
| CI: run content jobs only when content or schema changed; cache exports between jobs | Stale exports | **datocms-cli** |

## Bandwidth

| Lever | Costs | Owner |
| - | - | - |
| `responsiveImage` with the Image components: sized `srcset`, modern formats, lazy loading | None for visitors | **datocms-frontend-integrations** |
| Project-wide default: Project settings > Asset CDN settings > Automatic Image Optimization — DatoCMS preset = `auto=format` on every image URL, no code change (default on new projects; check older ones); Custom settings add `q` | Affects every image; opt one out with `skip-default-optimizations=true` | Project setting |
| Explicit `w` / `h` / `fit` near the displayed size, `auto=format`, moderate `q`, no `fm=png` for photos, capped `dpr` | Visible loss only at very low `q` | **datocms-cda** |
| Lazy-load below the fold; carousels load the visible slide only | Late images appear a moment later | **datocms-frontend-integrations** |
| Raw video file: stream it over HLS instead; block raw video serving in Asset CDN settings | Moves the cost to streaming time; raw URLs then answer 422 | **datocms-frontend-integrations** |
| Select only needed fields, paginate large lists | None | **datocms-cda** |

## Video streaming time

| Lever | Costs | Owner |
| - | - | - |
| Only with `mux_high_resolution_delivered_seconds` above 0: cap at 1080p (`max_resolution=1080p` on the playback URL, or the player's `maxResolution` prop) | Less sharp on large screens | **datocms-frontend-integrations** |
| No autoplay; `preload="none"` or `"metadata"`; poster image; play on click | Fewer plays — the point; no motion on load | **datocms-frontend-integrations** |
| Hover previews and loops: a short muted clip, paused off-screen and when the tab is hidden | Implementation work | **datocms-frontend-integrations** |

Details: [streaming efficiently](https://www.datocms.com/docs/streaming-videos/how-to-stream-videos-efficiently), [Asset CDN settings](https://www.datocms.com/docs/asset-api/asset-cdn-settings), [overages](https://www.datocms.com/docs/plans-pricing-and-billing/overcharges-on-api-and-bandwidth).
