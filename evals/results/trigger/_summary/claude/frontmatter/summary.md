# Trigger Eval Summary

Generated at: 2026-12-02T15:52:05.315850+00:00
Track / source: `claude` / `frontmatter`
Trigger threshold (per-query): `0.5`
F1 gate threshold: `0.9`
Models: `claude-sonnet-5-5`

## Gate

PASS — 11/11 skills at or above F1 90.0%.

## Unweighted F1 Stats

- Median: 100.0%
- Mean: 99.5%
- Min: 94.5% (`datocms-cda`)
- Max: 100.0% (`datocms-cli`)

Each skill counts once. No case-weighted averaging across skills.

## Per-Skill

| Skill | Reported Pass | Precision | Recall | F1 | FN | FP |
|---|---:|---:|---:|---:|---:|---:|
| datocms-cda | 39/42 (92.9%) | 89.7% | 100.0% | 94.5% | 0 | 3 |
| datocms-cli | 91/91 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-cma | 105/105 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-content-modeling | 54/54 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-feedback | 45/45 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-frontend-integrations | 59/59 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-plugin | 43/43 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-plugin-design | 41/41 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-setup | 66/66 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-structured-text | 90/90 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |
| datocms-usage | 60/60 (100.0%) | 100.0% | 100.0% | 100.0% | 0 | 0 |

## Skill Mode Breakdown

### datocms-cda

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 21 | 21/21 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 2 | 2/2 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 19 | 16/19 (84.2%) | 78.6% | 100.0% | 88.0% |

### datocms-cli

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 40 | 40/40 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 4 | 4/4 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 47 | 47/47 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-cma

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 43 | 43/43 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 2 | 2/2 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 60 | 60/60 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-content-modeling

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 34 | 34/34 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 20 | 20/20 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-feedback

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 13 | 13/13 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 1 | 1/1 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 31 | 31/31 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-frontend-integrations

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 15 | 15/15 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 2 | 2/2 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 42 | 42/42 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-plugin

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 23 | 23/23 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 3 | 3/3 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 17 | 17/17 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-plugin-design

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 13 | 13/13 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 1 | 1/1 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 27 | 27/27 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-setup

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 19 | 19/19 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 4 | 4/4 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 43 | 43/43 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-structured-text

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 23 | 23/23 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 2 | 2/2 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 65 | 65/65 (100.0%) | 100.0% | 100.0% | 100.0% |

### datocms-usage

| Query Mode | Total | Reported Pass | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|
| implicit | 22 | 22/22 (100.0%) | 100.0% | 100.0% | 100.0% |
| explicit | 4 | 4/4 (100.0%) | 100.0% | 100.0% | 100.0% |
| overlap | 34 | 34/34 (100.0%) | 100.0% | 100.0% | 100.0% |

## False Positives

- `datocms-cda` [overlap] how do i set up cache tag invalidation for my DatoCMS next.js site? when content changes i want to revalidate only the affected pages, not the whole site
- `datocms-cda` [overlap] How many Content Delivery API calls does a product listing page make per visit if every product card loads with its own query, and what would that come to for 200k visits a month?
- `datocms-cda` [overlap] Roughly how many DatoCMS GraphQL API calls will our site use per month with 50k daily visitors if each page view fires two queries?
