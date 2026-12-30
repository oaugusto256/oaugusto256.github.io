# Terral.surf — evidence

**Status:** APPROVED by owner 2026-11-22 (answers to open questions below; rows 8–10 excluded at owner's request; row 1 replaced by the landing-page figure). Refreshed 2026-12-30 with the owner's approval (plan `2026-12-30-terral-growth-case-study`): rows 2, 6, 12, 13, 15 and 19 have new values, rows 14 and 16–18 are excluded because the page does not use them and their window is old.
**Collected:** 2026-11-22 by Claude, read-only, from the `terral-app` repository (local clone, `main` @ `10a6a0d`, last commit 2026-11-17), the public site https://terral.surf, and PostHog (US project 403079).

Rule: every number on the Terral case study must appear in the "Approved numbers" table below. `scripts/verify-dist.mjs` enforces it.

## Approved numbers

| # | Value | Claim | Source | Approved |
|---|---|---|---|---|
| 1 | ~~42~~ → **50+** | surf spots on the island (owner: use the terral.surf landing figure, "50+ praias") | terral.surf onboarding ("FLORIPA · 50+ PRAIAS · TEMPO REAL"); model has 56 entries, 42 ranked | ☑ |
| 2 | ~~72 hours~~ → **7** | days of forecast (time slider, per-beach forecast with its best times, best-window finder) | live app, 2026-12-30: day tabs run a week ahead, "Próximos 7 dias · melhores horários"; the finder's button says ~~72h~~ but it sweeps the whole series (`useBestWindows.ts`) and returned a window five days ahead. The plan's rule: if the app disagrees, follow the app | ☑ |
| 3 | 0–100 | score range per beach, with a visible breakdown of each factor | `README.md`; `docs/architecture.md` ("Every factor returned by `scoreBeach` is shown in the UI") | ☑ |
| 4 | 3 | top beach + time windows surfaced by the best-window finder | `README.md` | ☑ |
| 5 | 05:30–18:30 | daylight hours scanned by the best-window finder | `README.md` | ☑ |
| 6 | ~~2~~ → **3** | languages (EN, PT-BR from day one; ES added later, app only) | `README.md`, `docs/i18n.md` | ☑ |
| 7 | 3 | workspaces in the monorepo (`apps/web`, `apps/api`, `packages/core`) | `README.md` | ☑ |
| 8 | 306 | commits on `main` | `git rev-list --count HEAD` @ `10a6a0d` | ✗ excluded |
| 9 | 16 | product phases shipped before launch hardening (Phase 17) | `README.md`, `PLAN.md` | ✗ excluded |
| 10 | 1.32.0 | current web app version (Release Please) | `apps/web/package.json` | ✗ excluded |
| 11 | 6 | cron schedulers in the API | `docs/architecture/diagrams.md` (L2) | ☑ |

### Usage analytics (PostHog US project 403079, queried read-only 2026-12-30, 90 days to 30 December 2026; struck-through values: 90 days to ~~22 November 2026~~)

| # | Value | Claim | Source | Approved |
|---|---|---|---|---|
| 12 | ~~383~~ → **622** | unique visitors | `query-web-overview`, filterTestAccounts on | ☑ |
| 13 | ~~1,330 (pt-BR: 1.330)~~ → **2,193** (pt-BR: 2.193) | sessions | same | ☑ |
| 14 | 1,939 | pageviews | same | ✗ excluded |
| 15 | ~~4 min (251 s)~~ → **about 3 min 40 s** (222 s) | average session duration | same | ☑ |
| 16 | 22.9% | bounce rate | same | ✗ excluded |
| 17 | 23.7% (90 of 379) | visitors with pageviews on 2+ different days | `execute-sql` on `$pageview` grouped by person; **noncanonical**, test accounts not filtered | ✗ excluded |
| 18 | 750 | beach selections (`beach_selected`) | `query-trends`, filterTestAccounts on | ✗ excluded |
| 19 | ~~Campeche Palanque 111 · Praia do Matadeiro 100 · Morro das Pedras Centro 57 · Joaquina Costão 50 · Lomba 49~~ → Campeche Palanque 224 · Praia do Matadeiro 222 · Joaquina Costão 104 | most selected beaches | same, breakdown `beach_name` | ☑ |

Caveats: `persistence` / cookie behaviour on terral.surf means one person on two devices counts twice; small numbers, beta traffic. Lomba includes 1 selection made by Claude on 2026-11-22 while taking the beach-detail screenshot.

## Facts (non-numeric)

**Problem.** Florianópolis surfers decide every morning which beach to surf by cross-referencing Surfguru, Windy and local knowledge. Terral productizes that judgment: "Given today's swell direction, wind direction, and tide — where should I go?" (`README.md`)

**Product.**
- Ranks every beach against current or forecast conditions and explains the score (e.g. "✓ SE swell at 12s, ✓ Terral 15 km/h"). (`README.md`)
- Classifies wind per beach orientation as terral (offshore), maral (onshore) or cruzado (cross). (`README.md`)
- 3D map (MapLibre GL + MapTiler terrain) with color-coded pins and map lenses (overall, wind, swell). (`README.md`)
- Time slider, per-beach forecast charts, best-window finder, tide chart, live METAR wind from SBFL airport. (`README.md`)
- Personalization: skill level, preferred break types, home neighborhood, favorites. (`README.md`)
- Installable PWA; web push alerts; weekly digest email; offline forecast cache (IndexedDB, 6 h). (`docs/architecture/diagrams.md`, `docs/architecture.md`)
- Live in beta at terral.surf. (`README.md`)

**Architecture.**
- pnpm monorepo. `@terral/core`: framework-agnostic, pure scoring engine (`scoreBeach`), generated beach data, geo math, shared types; consumed by both apps so app ranking and server-side push scoring share one source of truth. (`README.md`, `CLAUDE.md`)
- Beach data authored as CSV (`docs/surf-engine/beaches.csv`) and generated into TypeScript. (`README.md`)
- `apps/web`: React 19, Vite, TypeScript strict, TanStack Query (server state), Zustand (client state), Tailwind CSS v4, Vitest + React Testing Library. (`README.md`)
- `apps/api`: Hono on Node 20, better-sqlite3, node-cron, web-push, satori (OG images), react-email + Resend. (`CLAUDE.md`)
- One forecast endpoint (`GET /api/forecast`) returns wave hours, island weather and per-beach wind; responses zod-parsed at the boundary. (`docs/architecture.md`, `docs/data-sources.md`)
- Wave data: Stormglass primary (rate-guarded daily quota, cached), Open-Meteo Marine automatic fallback; wind/weather from Open-Meteo Forecast; NOAA WW3 spectral data; offline tide prediction bundled (no network/key). Paid keys never reach the client. (`README.md`, `docs/architecture/diagrams.md`, `CLAUDE.md`)
- Hourly archive of forecast hours in SQLite so past hours stay scorable. (`docs/data-sources.md`)

**Delivery.**
- Docker Compose on a VPS (web: nginx + static bundle; api: Node), reverse proxy with TLS. (`README.md`, `docs/architecture/diagrams.md`)
- GitHub Actions: test, typecheck, lint, bundle guard → images to GHCR → SSH deploy (`docker compose pull && up`); Release Please versioning. (`docs/architecture/diagrams.md`)
- Observability: Sentry (errors), PostHog (product analytics). (`docs/architecture/diagrams.md`)

**Process.** Spec → plan → agent-executed implementation, with specs/plans in `docs/superpowers/` and repo-level agent rules (`CLAUDE.md`). (`CLAUDE.md`)

## Owner answers (2026-11-22)

1. Role: solo; no one else involved.
2. Start: mid-April 2026.
3. Naming Stormglass, Open-Meteo, NOAA, MapTiler: yes.
4. Commit/phase/version numbers: leave out.
5. Beach count: use the landing page figure (50+).

## Original open questions

1. Role wording: "Independent product — product, design and engineering". Accurate? Anyone else involved?
2. Start date: repo history begins 2026-10-14. Did work start earlier (e.g. another repo)?
3. OK to mention Stormglass, Open-Meteo, NOAA, MapTiler by name?
4. Want any of the commit/phase/version numbers (rows 8–10) on the page, or leave them out?
5. The live onboarding says "50+ praias"; the beach model has 56 entries, 42 of them ranked (parents split into peaks, 4 hidden). Which number should the case study use?
