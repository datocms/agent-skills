# Measuring Usage

Project-level reads. Need a role that can edit the schema (CLI login of an owner or an Admin, or an API token with such a role; no built-in API token type has it, so none exists where [API tokens are fixed](../../datocms-cma/references/access-control.md#fixed-roles-and-api-tokens)); otherwise 401 `INSUFFICIENT_PERMISSIONS`. Figures cover one project; quotas are per account.

## Per-day totals

```bash
npx datocms cma:call dailyUsages list
```

In code: `client.dailyUsages.list()`. One row per day with activity, first day of last month to today — a day with no traffic has no row; today always present (live, about a minute behind; video excluded). No date filter: select rows by `date`. `cma:docs` names the action `instances`; `cma:call` takes the client method, `list`.

| Field | Meaning |
| - | - |
| `cda_api_calls`, `cma_api_calls` | Requests that day |
| `cda_traffic_bytes`, `cma_traffic_bytes`, `assets_traffic_bytes` | Response bytes; their sum is the bandwidth figure |
| `mux_delivered_seconds` | HLS seconds watched, up to 1080p |
| `mux_high_resolution_delivered_seconds` | HLS seconds above 1080p, already weighted 3x |
| `mux_encoded_seconds` | Video encoded on upload |

Streaming time = `mux_delivered_seconds` + `mux_high_resolution_delivered_seconds`, in seconds. Video figures arrive about 12 hours late: a zero for today proves nothing.

## Top consumers

`usageCounters.find()` and `cma:call usageCounters find` answer 404 `INVALID_ENDPOINT`: the client (6.8.0 and earlier) calls `/usage-log-counters`, the API serves `/usage-counters`. Raw request instead:

```bash
npx datocms cma:script <<'EOF'
type Counter = { data: { attributes: { result: { value: string; counter: number }[] } } };
for (const id of ["cda_access_token_id_requests", "cda_referrer_requests", "cma_endpoint_requests", "cma_user_requests", "assets_full_path_bytes"]) {
  const { data } = await client.request<Counter>({ method: "GET", url: `/usage-counters/${id}`, queryParams: { period: "current_month" } });
  console.log(id, JSON.stringify(data.attributes.result.slice(0, 15)));
}
EOF
```

`period`: `today`, `current_month`, `last_month`. Up to 50 rows `{ value, counter }`, highest first, updated within a minute. Pick the counters matching the resource in question:

| Counter id | `value` |
| - | - |
| `cda_access_token_id_requests`, `cda_access_token_id_bytes` | API token id. Name: project API tokens page, or `client.accessTokens.list()`. `anonymous`: requests to a public project without a token |
| `cda_referrer_requests`, `cda_referrer_bytes` | Referrer. Empty: a server or a build. A site origin: browsers on that site |
| `cda_ip_requests`, `cda_ip_bytes`, `cma_ip_requests`, `cma_ip_bytes`, `assets_ip_bytes` | Caller IP (empty when the project has IP tracking off) |
| `cma_endpoint_requests`, `cma_endpoint_bytes` | Method and path with real ids: `GET /items`, `GET /items/<id>` — one row per id |
| `cma_user_requests`, `cma_user_bytes` | `AccessToken:<id>`, `User:<id>`, `Organization:<id>` |
| `assets_path_requests`, `assets_path_bytes` | Asset path |
| `assets_full_path_requests`, `assets_full_path_bytes` | Asset path plus transformation query (none: the original file) |
| `assets_referrer_bytes` | Origin of the pages embedding the assets |
| `video_path_seconds` | Video asset, by streaming time (month periods) |

A top-50 list summing to a small part of the period's total = many distinct values (per-record calls, per-visitor IPs), not missing data.

## Plan limits and account totals

`client.subscriptionLimits.list()` answers only on legacy per-project plans; on account plans 422 `NOT_ON_PER_SITE_PRICING`. No project API returns the account's limits or its usage across projects. Ask the user to read them:

- Account dashboard, **Data Usage**: bandwidth, CDA calls, CMA calls, video streaming across all projects, split per project, CSV download.
- Account dashboard, **Plan and Billing**: each limit with current usage. Owners also get email alerts as a limit nears.
- In a project, **Project settings > Project usages**: the same four charts for that project, each with its top-consumer lists (today, this month, last month) — the data of the reads above.

Plan figures for a forecast: `https://www.datocms.com/pricing.md`, read at that moment, with the date. More: [project usages](https://www.datocms.com/docs/general-concepts/project-account-usages), [usage counters](https://www.datocms.com/docs/content-management-api/resources/usage-counter), [daily usage](https://www.datocms.com/docs/content-management-api/resources/daily-usage).
