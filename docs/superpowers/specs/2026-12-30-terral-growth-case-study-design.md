# Terral growth case study — Design Spec

**Date:** 2026-12-30
**Status:** approved by owner 2026-12-30
**Evidence:** `docs/superpowers/evidence/terral-growth.md`

## Intent

Show people hiring product engineers that the owner treats distribution as a product and engineering problem: find the leak, fix it, measure it. Not "I manage a social account".

## Goals

- New EN and PT case study, cross-linked with the Terral one.
- Refresh stale facts, numbers and screenshots on the Terral case study.
- Link Instagram from both pages.

## Non-goals

- No home page card. The page appears on `/work/` through the collection.
- No QR stickers. No Instagram embed.
- No changes to the Terral app or marketing repositories.

## Anti-goals

- Any unapproved number, or wording that credits Instagram with growth.
- A page that reads like a feature list or a social media report.
- Video that autoplays, or slows down the first load.

## Approaches

- **A (picked): separate case study that opens with the leak.** Strongest signal for the audience; costs one more page to maintain.
- B: a section inside the Terral case study. Less upkeep, but it buries the story in an already long page.
- C: separate page that opens with the tools, as first proposed. Follows the build order, but the first screen reads as marketing work.

## New page

- Slug `terral-growth`, files `src/content/work/terral-growth/{en,pt}.mdx`, `order: 2`. Blockdaemon moves to 3 and Mercado Envios to 4, so the two Terral pages sit together on `/work/`.
- Title: "Finding the leaks in Terral's growth" / "Encontrando os vazamentos no crescimento do Terral".
- Links: terral.surf, Instagram (`https://www.instagram.com/terral.app/`). The Terral case study is linked in the body.
- Cover: the before/after visual (SVG).

### Sections

1. **Context.** Solo app, small audience. Getting and keeping users is product work.
2. **The leak.** An outside analytics report, checked against code and PostHog. Some claims were wrong. The real problem: on phones, a link to a beach almost never showed that beach.
3. **The fix.** Links open the forecast; onboarding waits for the next visit. 5 of 91 → 37 of 37.
4. **The second leak.** Push lived in settings and did not exist in iOS Safari. Contextual prompts, install flow, weekly email in one or two sentences. 0 → 8 people, 5 through the prompts.
5. **Bringing people in.** Composer first, then reels, then share cards. The carousels made with beach footage and the composer's card are the top content; reels are the more automated pipeline. Say both.
6. **Results and limits.** Dated numbers, small samples, sharing still weak.
7. **Learnings.** Check the report before the backlog; fix the landing before buying or making more traffic; what I saw and what the model says stay separate.

### Visuals

| Visual | Section | Source |
|---|---|---|
| Before/after bars, 5 of 91 and 37 of 37 | cover, 3 | new SVG |
| Pipeline: forecast → shot list → capture → render → post | 5 | new SVG |
| Composer beside its card | 5 | owner screenshots, 2026-12-30 |
| Swell alert reel | 5 | `alerta-2026-12-21.mp4` |
| iPhone install reel | 4 | `11-instalar-iphone.mp4` |
| Same ranking on phone and desktop reel | 5 | `~/terral-docs/instagram-reels-kit/01-desktop-celular.mp4` |

### Video

- A small `ReelVideo.astro` component: native `<video controls muted playsinline preload="none">` with a poster, fixed 9:16 ratio and a caption. No autoplay for anyone, so reduced motion needs no special case.
- Re-encode to 540×960 H.264 without audio, target under 1.5 MB each, in `public/video/terral-growth/`. Raw files stay out of the repo.
- Reels are in Portuguese. The EN page describes each one in its caption and labels the language.
- At most one video beside another on desktop; stacked on phones.

## Terral case study refresh

- Visitors, sessions and average session: 622, 2,193, about 3 min 40 s, 90 days to 30 December 2026.
- Languages: Portuguese and English from day one, Spanish added later in the app.
- Forecast range: per-beach forecast and its best times cover 7 days; the island-wide best-window finder is labelled 72 hours. Check the time slider in the live app before rewording it.
- The most-selected beaches: re-query for the new window, or drop the sentence.
- New screenshots for the four existing images, same framing.
- Update `evidence/terral.md` to match: rows 2, 6, 12, 13, 15 and 19, with the new window. Old values get struck through.
- Add Instagram to links, and one line linking to the new page.

## Verification

Add to `scripts/verify-dist.mjs` first and watch it fail:

- `terral-growth` entry in `EVIDENCE_MAP`.
- Both locales exist, with working language switchers and a card on `/work/`.
- Both Terral pages link to each other and to Instagram.
- The page has a video with `preload="none"`, a poster and no `autoplay`; every video file is under 1.5 MB.
- No home page card for `terral-growth`.
- Neither page mentions stickers or loads anything from Instagram.

Then `check`, `lint`, `build`, `verify`, and a look at both pages at phone and desktop widths. Ship as one PR into `main`.

## My calls

- Order on `/work/`, slug and PT title.
- Click-to-play instead of muted autoplay: lighter, and each reel is 35 to 45 seconds long.
- Composer ahead of reels in section 5, based on the Insights screenshots.
- Session length moves from "about 4 minutes" to "about 3 min 40 s".

## Resolved (owner, 2026-12-30)

- Insights screenshots cover the last 30 days, and the numbers may be public. The page uses only link taps (223) and the interaction split (89% posts, 2.9% reels).
- The three reels are the swell alert, the iPhone install and the same ranking on phone and desktop.
- Composer screenshots received.
