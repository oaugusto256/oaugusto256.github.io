# Terral Growth Case Study Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish an EN/PT case study on finding and fixing Terral's growth leaks, and refresh the existing Terral case study.

**Architecture:** A new `terral-growth` entry in the `work` collection, rendered by the existing case study layout. Diagrams are per-locale SVGs in `src/assets`; reels are compressed MP4s in `public/`, shown by one small Astro component. `scripts/verify-dist.mjs` is the test suite.

**Tech Stack:** Astro 7, TypeScript strict, MDX, ffmpeg (local, one-off encoding).

**Spec:** `docs/superpowers/specs/2026-12-30-terral-growth-case-study-design.md`

## Global Constraints

- Branch `feat/terral-growth-case-study`. Never push to `main`. Push and open the PR only after the owner says so.
- Every number on a page must be in an approved evidence row. Never write "Instagram caused the growth" or a growth percentage.
- Say "beach links", not "shared links", for the 5 of 91 and 37 of 37 result.
- No stickers, no Instagram embed, no home page card, no autoplay.
- `~/projects/terral-app`, `~/projects/terral-marketing`, `~/terral-marketing` and `~/terral-docs` are read-only.
- EN and PT say the same things. Instagram URL: `https://www.instagram.com/terral.app/`.
- Before each commit: `npm run check && npm run lint && npm run build && npm run verify`.

## Review Focus

1. A video path that 404s in production: every `<video>` source and poster must exist in `dist/`. (Task 2)
2. A phone on mobile data: opening the page must not download any video. (Task 2)
3. A wrong number inside a diagram, where the evidence check does not look today. (Task 1)
4. A PT reader getting an English diagram. (Tasks 1 and 2)
5. Personal data visible in a reel or screenshot, such as notifications or an email address. (Task 2, by eye)

---

### Task 1: The case study, in both languages

**Files:**
- Create: `src/content/work/terral-growth/en.mdx`, `src/content/work/terral-growth/pt.mdx`
- Create: `src/assets/work/terral-growth/before-after-en.svg`, `before-after-pt.svg`
- Modify: `src/content/work/blockdaemon/{en,pt}.mdx` (`order: 3`), `src/content/work/mercado-envios/{en,pt}.mdx` (`order: 4`)
- Test: `scripts/verify-dist.mjs`

**Interfaces:**
- Produces: slug `terral-growth`; section headings that Task 2 adds visuals under; assertion block `// Terral growth case study` that Tasks 2 and 3 extend.

- [ ] **Step 1: Write the failing assertions**

Add `{ label: 'terral-growth', sources: [both MDX files], evidence: 'docs/superpowers/evidence/terral-growth.md' }` to `EVIDENCE_MAP`. In `mdxProse`, strip the `order:` line next to `cover:`; it is a sort key, and new values would otherwise fail as claims. Then, for each locale:

```js
assert(exists(page), `${page} exists`);
assert(switchesTo(html, `/${other}/work/terral-growth/`), `${page}: switcher`);
assert(hasLink(read(`${loc}/work/index.html`), [`href="/${loc}/work/terral-growth/"`]), `${loc} work index: links terral-growth`);
assert(!hasLink(read(`${loc}/index.html`), [`href="/${loc}/work/terral-growth/"`]), `${loc} home: no terral-growth card`);
assert(hasLink(html, [`href="/${loc}/work/terral/"`]), `${page}: links the Terral case study`);
assert(hasLink(html, ['href="https://www.instagram.com/terral.app/"']), `${page}: Instagram link`);
assert(!/sticker|adesivo/i.test(html), `${page}: no stickers`);
assert(!/<(iframe|script|img)[^>]*(instagram|cdninstagram)/i.test(html), `${page}: loads nothing from Instagram`);
assert(html.includes(loc === 'en' ? '37 of 37' : '37 de 37'), `${page}: states the result`);
assert(new RegExp(`before-after-${loc}`).test(html), `${page}: diagram in its own language`);
```

Also assert that the text inside `<text>` elements of every SVG in `src/assets/work/terral-growth/` has no number missing from the evidence file, using `missingNumbers`.

- [ ] **Step 2: Run `npm run build && npm run verify`.** Expected: failures naming `terral-growth`.

- [ ] **Step 3: Draw the two before/after SVGs**

1600×900, dark, same colours and fonts as `src/assets/work/blockdaemon/bundle-split.svg`. Two horizontal bars on one 0–100% scale. EN labels: "before the fix · 5 of 91", "after the fix · 37 of 37", title "Mobile visits from a beach link that showed that beach's forecast". PT: "antes da correção · 5 de 91", "depois da correção · 37 de 37", "Visitas no celular por link de praia que mostraram a previsão daquela praia".

- [ ] **Step 4: Write the two MDX pages**

Frontmatter: titles from the spec; `order: 2`; period "October – December 2026" / "outubro – dezembro de 2026"; role as on the Terral page; stack `['React', 'TypeScript', 'PostHog', 'Hono', 'Node.js', 'Playwright', 'ffmpeg']`; links terral.surf and Instagram; cover is the locale's SVG. Follow the spec's seven sections, first person, short sentences, facts only from the evidence file. Fixed sentences:

- Results, EN: "Instagram is the largest source I can identify: 201 of 622 visitors (32%) in the 90 days to 30 December 2026. They came back on another day about as often as everyone else (25% and 22%)."
- Results, EN: "These are small numbers, and one person on two devices counts twice. Sharing is still weak: 9 beach shares from 7 people in the same 90 days."
- Push, EN: "Nobody had turned on push in the 90 days before the audit. Since 7 December, 8 people have, 5 of them through the new prompts."
- Instagram, EN: "In the 30 days to 30 December 2026, posts brought 89% of interactions and reels 2.9%, and the profile link was tapped 223 times."
- PT carries the same facts in natural pt-BR, not a literal translation.

- [ ] **Step 5: Run the four checks.** Expected: `verify-dist: all assertions passed`.

- [ ] **Step 6: Commit** the page together with the spec, evidence and plan: `feat: add Terral growth case study`.

### Task 2: Diagram, composer and reels

**Files:**
- Create: `src/components/work/ReelVideo.astro`
- Create: `public/video/terral-growth/{swell-alert,iphone-install,phone-desktop}.{mp4,jpg}`
- Create: `src/assets/work/terral-growth/{pipeline-en,pipeline-pt}.svg`, `composer-options.jpg`, `composer-card.jpg`
- Modify: both `terral-growth` MDX files, `src/layouts/CaseStudyLayout.astro` (styles only, if the component cannot own them)
- Test: `scripts/verify-dist.mjs`

**Interfaces:**
- Produces: `ReelVideo` with `Props { name: 'swell-alert' | 'iphone-install' | 'phone-desktop'; label: string }`, caption passed as the default slot so its numbers are checked.

- [ ] **Step 1: Write the failing assertions**

For each locale page: exactly 3 `<video` tags; each has `controls`, `muted`, `playsinline`, `preload="none"`, `poster=` and `aria-label=`, and none has `autoplay`; every video source and poster path exists in `dist/`; images matching `pipeline-${loc}`, `composer-options` and `composer-card` are present. For each file in `dist/video/`: `.mp4` under 1.5 MB, `.jpg` under 100 KB.

- [ ] **Step 2: Run build and verify.** Expected: failures for videos and images.

- [ ] **Step 3: Encode the reels**

```bash
ffmpeg -i "$SRC" -an -vf scale=540:960 -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart "$OUT.mp4"
```

Sources: `alerta-2026-12-21.mp4` and `11-instalar-iphone.mp4` in `~/projects/terral-marketing/reels/out/features/`, and `~/terral-docs/instagram-reels-kit/01-desktop-celular.mp4`. A test encode at CRF 30 gave 0.2 to 0.8 MB each. Posters are a 540×960 JPEG of a frame with the app on screen, not a blank title. Look at one frame per second of each reel for personal data; stop and ask the owner if any shows up.

- [ ] **Step 4: Prepare the composer images**

From `~/Desktop/Captura de Tela 2026-12-30 às 17.46.39.png` (options) and `17.47.36.png` (card). Crop both to the same aspect ratio, trimming empty margins; JPEG, about 1100 px wide.

- [ ] **Step 5: Draw the pipeline SVGs**

Five boxes: forecast, shot list, capture, render, post (PT: previsão, roteiro, captura, renderização, post). Under each, one short line on what it does. "Post" is marked as manual.

- [ ] **Step 6: Build `ReelVideo` and place the visuals**

9:16 frame, max width 20rem, same border and radius as figure images. iPhone install goes in the push section. Composer pair uses the existing `figure.shots`, before the reels. Swell alert and phone/desktop sit side by side from 48rem and stack below it. EN captions say the reel is in Portuguese and what it shows. The composer caption explains that the taps are what I saw at the beach and the card is Terral's data, so the two can differ.

- [ ] **Step 7: Run the four checks.** Expected: all pass.

- [ ] **Step 8: Commit:** `feat: add reels, composer and pipeline visuals to the growth case study`.

### Task 3: Refresh the Terral case study

**Files:**
- Modify: `src/content/work/terral/{en,pt}.mdx`, `docs/superpowers/evidence/terral.md`
- Replace: `src/assets/work/terral/{desktop-overview,beach-detail,mobile-conditions,mobile-map}.jpg`
- Test: `scripts/verify-dist.mjs`

- [ ] **Step 1: Write the failing assertions**

For each locale: the page links to `/${loc}/work/terral-growth/` and to Instagram; it contains `622` and `2,193` / `2.193`; it does not contain `383` or `1,330` / `1.330`; it mentions Spanish (`Spanish` / `espanhol`).

- [ ] **Step 2: Run build and verify.** Expected: these assertions fail.

- [ ] **Step 3: Update the evidence file**

Strike the old values in rows 6, 12, 13, 15 and 19 and add the new ones: 3 languages in the app; 622; 2,193 (2.193); 222 s, about 3 min 40 s; Campeche Palanque 224, Praia do Matadeiro 222, Joaquina Costão 104. Mark rows 14, 16, 17 and 18 excluded (✗): the page does not use them and their window is old. Add a row for 7 days of forecast per beach. Keep 72 hours for the time slider and the island-wide best-window finder, after checking both in the live app; if the app disagrees, follow the app. Note the new window and the owner's approval date.

- [ ] **Step 4: Update both pages**

New figures and date; the three most selected beaches; "Portuguese and English from day one, Spanish added later"; 7-day per-beach forecast next to the 72-hour tools; Instagram in `links`; one sentence in Results linking to the growth case study.

- [ ] **Step 5: Retake the four screenshots**

Live app, same framing and pixel size as the current files, Portuguese UI unless the current file is English. Block `t.app.terral.surf` and `sentry.io` so the visit is not tracked, as the reels capture does. Close onboarding and prompts first. Retake if any reading says "Indisponível". Update alt text if the UI changed.

- [ ] **Step 6: Run the four checks.** Expected: all pass.

- [ ] **Step 7: Commit:** `feat: refresh Terral case study with December numbers and screenshots`.

### Task 4: Look at it, then hand over

- [ ] **Step 1:** Run `npm run preview`. Check both new pages, both Terral pages and `/work/` at 390 px and 1440 px: no horizontal scroll, diagrams readable on a phone, videos play on click, no video request before the click.
- [ ] **Step 2:** Read EN and PT side by side against the evidence file. Fix differences and re-run the four checks.
- [ ] **Step 3:** Show the owner the result and ask to push and open one PR into `main`. The Cloudflare preview runs on that PR. If publishing slips well past 2026-12-30, re-run the PostHog queries first.
