# Terral growth — evidence

**Status:** APPROVED by owner 2026-12-30 (Insights rows confirmed as covering the last 30 days).
**Collected:** 2026-12-30 by Claude, read-only: PostHog (US project 403079, owner cohort excluded), the `terral-app` and `terral-marketing` repositories, and Instagram Insights screenshots from the owner.

Rule: every number on the case study must appear in an approved row below. `scripts/verify-dist.mjs` enforces it.

## Numbers

| # | Value | Claim | Source | Approved |
|---|---|---|---|---|
| 1 | 5 of 91 (pt-BR: 5 de 91) | mobile sessions arriving on a beach link that showed that beach's forecast, on builds before the fix, since 1 October 2026 | HogQL: `deep_link_opened` sessions with `beach_forecast_viewed` for the same `beach_id`; old build = `onboarding_deferred` not set | ☑ |
| 2 | 37 of 37 (pt-BR: 37 de 37) | same measure on builds with the fix, 6 to 30 December 2026 | same query; new build = `onboarding_deferred` set | ☑ |
| 3 | 0 | push opt-ins in the 90 days before the audit | audit of 2026-12-05; no `push_subscription_completed` event before 7 December | ☑ |
| 4 | 8 | people who opted in to push, 7 to 30 December 2026 | `push_subscription_completed`, unique people | ☑ |
| 5 | 5 | of those, people who opted in through the new prompts (merged 14 December) | same, `source` in `after_favorite`, `second_visit`, `installed_first_open` | ☑ |
| 6 | 622 | unique visitors, 90 days to 30 December 2026 | `query-web-overview`, test accounts filtered | ☑ |
| 7 | 2,193 (pt-BR: 2.193) | sessions, same window | same | ☑ |
| 8 | 201 | visitors from Instagram, same window; largest identifiable source | HogQL on `$pageview`: first-touch source, `utm_source` or referrer is Instagram | ☑ |
| 9 | 32% | row 8 as a share of all visitors | rows 6 and 8 | ☑ |
| 10 | 25% and 22% | visitors who came back on another day: Instagram, everyone else. Word it as "about the same" | same query as row 8, `$pageview` on two or more days | ☑ |
| 11 | 33 | weekly email signups, same window | `newsletter_subscription_completed` | ☑ |
| 12 | 9 shares, 7 people | beach shares, same window | `beach_shared` | ☑ |
| 13 | about 3 min 40 s (222 s) | average session, same window | `query-web-overview` | ☑ |
| 14 | 628 | Instagram followers on 30 December 2026 | Instagram Insights | ☑ |
| 15 | 3,809 (pt-BR: 3.809) | accounts that saw Terral's content, 30 days to 30 December 2026 | Instagram Insights, "Viewers" | ☑ |
| 16 | 223 | taps on the profile link, same 30 days | Instagram Insights, "External link taps" | ☑ |
| 17 | 89% and 2.9% (pt-BR: 2,9%) | share of interactions from posts and from reels, same 30 days | Instagram Insights, "By content interactions" | ☑ |

## Caveats to keep on the page

- Samples are small, and one person can count twice across devices.
- "Instagram is the largest identifiable source" is supported. "Instagram caused the growth" is not.
- Rows 1 and 2 cover every link to a beach (shares, Instagram, email, search pages), not only shared links.
- Do not publish a month-on-month growth percentage: it moves with the window.
- Two people opted in to push before the prompts shipped, so the prompts do not get credit for every opt-in.

## Facts (non-numeric)

- **Link fix:** mobile links opened the map tab, while the beach forecast mounts only on the forecast tab; onboarding covered both. The fix opens the forecast and defers onboarding to the next normal visit. (`terral-app`, link-landing spec, shipped)
- **Outside report:** checked against code and PostHog; several claims rejected, such as the beach being replaced by the default top beach and shares being possible only after scrubbing the forecast. (audit)
- **Push:** the only entry point was in settings, and iOS Safari has no `Notification` outside an installed app, so it rendered nothing. (contextual push spec, shipped)
- **Install:** launch screen, install offer, iPhone guide, installs attributed by source. (PWA adoption spec; loading-screen details superseded by the launch handoff spec)
- **Weekly email:** Sunday evening, by skill level and island zone, same scoring engine as the app. Portuguese and English only. (weekly digest spec, `docs/i18n.md`)
- **Composer:** admin-only mobile page; taps become an editable pt-BR caption plus a card with Terral's data; phrases come from fixed, reviewed banks, not AI. (composer specs, shipped)
- **Share cards:** server-rendered link previews in the same identity as the Instagram cards. (og-card-v2 spec, shipped)
- **Reels toolkit:** films the live app from a JSON shot list, renders video, cover and caption; a script scans the forecast for swell alerts; a Claude Code skill documents it. (`terral-marketing`)
- **Top Instagram content:** every item in both top-five lists (views, interactions) is a carousel, not a reel. (Insights screenshots)
