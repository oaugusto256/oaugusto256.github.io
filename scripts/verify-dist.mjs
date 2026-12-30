// Dependency-free post-build assertions over dist/. Exits 1 listing all failures.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const failures = [];
// Static redirect pages: no layout, no analytics, no h1.
const REDIRECT_STUBS = ['index.html', 'projects.html'];

function read(path) {
  const full = join(DIST, path);
  return existsSync(full) ? readFileSync(full, 'utf8') : '';
}
function exists(path) {
  return existsSync(join(DIST, path));
}
function assert(cond, msg) {
  if (!cond) failures.push(msg);
}

// Numbers are compared as whole tokens, not substrings: "33" must not pass because "1,330" is in evidence.
function numberTokens(text) {
  return [...new Set((text.match(/\d[\d.,]*%?\+?/g) || []).map((n) => n.replace(/[.,]+$/, '')))];
}
function missingNumbers(text, evidence) {
  const allowed = new Set(numberTokens(evidence));
  return numberTokens(text).filter((n) => !allowed.has(n));
}

// Task 1: scaffold
assert(exists('en/index.html'), 'dist/en/index.html exists');
assert(read('en/index.html').includes('<html'), 'dist/en/index.html is an HTML document');

// Task 3: i18n routing + BaseLayout
{
  const en = read('en/index.html');
  const pt = read('pt/index.html');
  assert(en.includes('<html lang="en"'), 'en/index.html has <html lang="en">');
  assert(pt.includes('<html lang="pt-BR"'), 'pt/index.html has <html lang="pt-BR">');
  for (const [name, html] of [['en', en], ['pt', pt]]) {
    for (const h of ['en', 'pt-BR', 'x-default']) {
      assert(html.includes(`hreflang="${h}"`), `${name}/index.html has hreflang="${h}"`);
    }
    assert(html.includes('rel="canonical"'), `${name}/index.html has canonical link`);
  }
  assert(read('index.html').includes('url=/en/'), 'index.html redirects to /en/');
  // No visible redirect flash: JS redirect in <head> before first paint, dark background,
  // the fallback link only for no-JS visitors (owner report, 2026-11-23).
  const root = read('index.html');
  const head = root.split(/<body/i)[0];
  assert(/location\.replace\(\s*['"`]\/en\//.test(head), 'index.html: location.replace to /en/ inside <head>');
  assert(/<meta name="robots" content="noindex/.test(root) && /rel="canonical" href="https:\/\/oaugusto256\.github\.io\/en\/"/.test(root), 'index.html: noindex + canonical /en/');
  const body = root.replace(/<noscript[\s\S]*?<\/noscript>/gi, '').split(/<body[^>]*>/i)[1] || '';
  assert(!/Redirecting/i.test(body.replace(/<[^>]+>/g, '')), 'index.html: no visible "Redirecting" text outside <noscript>');
  assert(/background(-color)?:\s*#202226/i.test(root), 'index.html: charcoal background (matches the hero)');
}

// Task 4: header, language switcher, footer
function hasLink(html, attrs) {
  // true if some <a ...> tag contains every given attribute string
  return [...html.matchAll(/<a\b[^>]*>/g)].some(([tag]) => attrs.every((a) => tag.includes(a)));
}
{
  const pages = { en: read('en/index.html'), pt: read('pt/index.html') };
  assert(hasLink(pages.en, ['href="/pt/"', 'hreflang="pt-BR"']), 'en home: language switcher → /pt/ with hreflang="pt-BR"');
  assert(hasLink(pages.pt, ['href="/en/"', 'hreflang="en"']), 'pt home: language switcher → /en/ with hreflang="en"');
  for (const [loc, html] of Object.entries(pages)) {
    assert(hasLink(html, [`href="/${loc}/contact/"`]), `${loc} home: nav link /${loc}/contact/`);
    assert(hasLink(html, ['href="https://github.com/oaugusto256"']), `${loc} home: GitHub link`);
    assert(hasLink(html, ['href="https://www.linkedin.com/in/oaugusto256"']), `${loc} home: LinkedIn link`);
    assert(
      hasLink(html, [`href="/resume/otavio-silva-resume-${loc}.pdf"`, 'data-event="resume_download"']),
      `${loc} home: résumé link /resume/otavio-silva-resume-${loc}.pdf with data-event`,
    );
    assert(html.includes('aria-expanded="false"') && html.includes('aria-controls='), `${loc} home: mobile nav toggle button`);
    assert(html.includes('<footer'), `${loc} home: footer`);
  }
  assert(!pages.en.includes('resume-pt.pdf'), 'en home: no PT résumé link');
  assert(!pages.pt.includes('resume-en.pdf'), 'pt home: no EN résumé link');
}

// Task 11: bilingual résumé PDFs
for (const loc of ['en', 'pt']) {
  const pdf = `resume/otavio-silva-resume-${loc}.pdf`;
  const size = exists(pdf) ? statSync(join(DIST, pdf)).size : 0;
  assert(size > 10 * 1024, `${pdf} exists and is > 10 KB (got ${size} bytes)`);
  if (size) assert(read(pdf).startsWith('%PDF-'), `${pdf} is a PDF`);
}

// Task 6: tokens, fonts, global styles
function allFiles(dir = DIST, out = []) {
  if (!existsSync(dir)) return out;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) allFiles(full, out);
    else out.push(full);
  }
  return out;
}
{
  const css = allFiles()
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n');
  const html = read('en/index.html');
  const allCss = css + [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  assert(allCss.includes('prefers-reduced-motion'), 'built CSS handles prefers-reduced-motion');
  assert(allCss.includes('--color-accent'), 'built CSS defines design tokens');
  // Hero diagram: lines draw in and nodes light up, only when motion is allowed.
  assert(/@keyframes\s+draw\b[^}]*stroke-dashoffset/.test(allCss), 'hero edge draw-in keyframes animate stroke-dashoffset');
  assert(/@keyframes\s+light-5\b/.test(allCss), 'hero nodes light-up keyframes exist (6 nodes)');
  // Every rule that animates the hero must sit inside a no-preference media block.
  const motionRanges = [...allCss.matchAll(/@media[^{]*prefers-reduced-motion:\s*no-preference[^{]*\{/g)].map((m) => {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < allCss.length && depth > 0; i++) depth += allCss[i] === '{' ? 1 : allCss[i] === '}' ? -1 : 0;
    return [m.index, i];
  });
  const animDecls = [...allCss.matchAll(/animation(?:-name)?:[^;}]*\b(draw|light-\d)\b/g)];
  const unguarded = animDecls.filter((m) => !motionRanges.some(([a, b]) => m.index > a && m.index < b));
  assert(animDecls.length >= 7 && unguarded.length === 0, 'hero animations (edge + 6 nodes) only under prefers-reduced-motion: no-preference');
  assert(exists('fonts/geist-latin-wght-normal.woff2'), 'Geist woff2 self-hosted');
  assert(exists('fonts/geist-mono-latin-wght-normal.woff2'), 'Geist Mono woff2 self-hosted');
  assert(/<link[^>]+rel="preload"[^>]+geist-latin-wght-normal\.woff2/.test(html), 'primary font preloaded');
}

// Task 7: work collection + case study layout
{
  const en = read('en/work/terral/index.html');
  const pt = read('pt/work/terral/index.html');
  assert(exists('en/work/terral/index.html'), 'en/work/terral/index.html exists');
  assert(exists('pt/work/terral/index.html'), 'pt/work/terral/index.html exists');
  assert(hasLink(en, ['href="/pt/work/terral/"', 'hreflang="pt-BR"']), 'en terral: language switcher → /pt/work/terral/');
  assert(hasLink(pt, ['href="/en/work/terral/"', 'hreflang="en"']), 'pt terral: language switcher → /en/work/terral/');
  assert(en.includes('<html lang="en"') && pt.includes('<html lang="pt-BR"'), 'terral pages have correct html lang');
  assert(/<link rel="alternate" hreflang="pt-BR" href="https:\/\/oaugusto256\.github\.io\/pt\/work\/terral\/"/.test(en), 'en terral: hreflang pt alternate');
}

// Task 8: home sections
for (const loc of ['en', 'pt']) {
  const html = read(`${loc}/index.html`);
  assert(html.includes('Product Engineer'), `${loc} home: "Product Engineer"`);
  assert(html.includes('Florianópolis'), `${loc} home: "Florianópolis"`);
  for (const id of ['work', 'philosophy', 'focus', 'contact']) {
    assert(html.includes(`id="${id}"`), `${loc} home: section #${id}`);
  }
  assert(
    hasLink(html, [`href="/${loc}/work/terral/"`, 'data-event="project_card_click"', 'data-project="terral"']),
    `${loc} home: Terral card → /${loc}/work/terral/ with data-event`,
  );
  assert(hasLink(html, ['href="mailto:tavioalves@gmail.com"']), `${loc} home: mailto link`);
  assert(html.includes('Blockdaemon') && html.includes('Mercado'), `${loc} home: Blockdaemon and Mercado Envios cards`);
}

// Task 10: analytics — loads only when PUBLIC_POSTHOG_KEY is set at build time
{
  const htmlFiles = allFiles().filter((f) => f.endsWith('.html'));
  const jsFiles = allFiles().filter((f) => f.endsWith('.js'));
  // Match the loader script, not the word (case studies may name PostHog in prose).
  const htmlMentions = htmlFiles.filter((f) => /PostHog\.astro_astro_type_script|posthog-js|i\.posthog\.com/i.test(readFileSync(f, 'utf8')));
  if (process.env.PUBLIC_POSTHOG_KEY) {
    const home = read('en/index.html');
    assert(htmlMentions.length === htmlFiles.length - REDIRECT_STUBS.length, 'with key: every page except redirect stubs loads analytics');
    assert(/persistence:\s*["'`]memory["'`]/.test(jsFiles.map((f) => readFileSync(f, 'utf8')).join('\n') + home), 'with key: memory persistence');
  } else {
    assert(htmlMentions.length === 0, `without key: no HTML references posthog (found in ${htmlMentions.length})`);
    assert(!jsFiles.some((f) => /posthog/i.test(readFileSync(f, 'utf8'))), 'without key: no JS bundle contains posthog');
  }
}

// Task 12: SEO + a11y basics
{
  assert(exists('sitemap-index.xml'), 'sitemap-index.xml exists');
  assert(read('robots.txt').includes('https://oaugusto256.github.io/sitemap-index.xml'), 'robots.txt references sitemap');
  assert(exists('og/default.png'), 'og/default.png exists');
  const pages = allFiles()
    .filter((f) => f.endsWith('.html'))
    .map((f) => f.slice(DIST.length + 1))
    .filter((f) => !REDIRECT_STUBS.includes(f));
  for (const page of pages) {
    const html = read(page);
    assert((html.match(/<h1[\s>]/g) || []).length === 1, `${page}: exactly one <h1>`);
    if (page === '404.html') continue; // locale-neutral, noindex: no canonical/og by design
    assert(html.includes('rel="canonical"'), `${page}: canonical`);
    assert(html.includes('property="og:title"'), `${page}: og:title`);
    assert(/property="og:image" content="https:\/\/oaugusto256\.github\.io\//.test(html), `${page}: absolute og:image`);
    const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    assert(imgs.every((tag) => /\salt="/.test(tag)), `${page}: every <img> has alt`);
  }
}

// Task 9: Terral screenshots (desktop + mobile) on both case study pages
for (const loc of ['en', 'pt']) {
  const html = read(`${loc}/work/terral/index.html`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert(imgs.length >= 4, `${loc} terral: at least 4 images (cover + desktop detail + 2 mobile), found ${imgs.length}`);
  assert(imgs.some((t) => /mobile/i.test(t)), `${loc} terral: includes a mobile screenshot`);
  assert(!html.includes('screenshot pending'), `${loc} terral: placeholder cover removed`);
}

// Every number in page sources must be a whole token in an owner-approved evidence file.
const ROOT = join(DIST, '..');
function mdxProse(src) {
  // alt text is read by people (and screen readers): its numbers are claims. Other attributes
  // (widths, sizes, src) are layout and asset data.
  const alts = [...src.matchAll(/\salt="([^"]*)"/g)].map((m) => m[1]).join(' ');
  return alts + ' ' + src
    .replace(/^cover:.*$/m, '') // asset path, not a claim
    .replace(/^order:.*$/m, '') // sort key, not a claim
    .replace(/^import .*$/gm, '') // MDX imports
    .replace(/<[^>]+>/g, ' '); // JSX/HTML tags and their attributes (image widths etc.)
}
/** The `about: { ... }` object literal of an i18n dictionary (brace-matched), or '' if absent. */
function aboutBlock(src) {
  const start = src.search(/^ {2}about: \{/m);
  if (start < 0) return '';
  let depth = 0;
  for (let i = src.indexOf('{', start); i < src.length; i++) {
    depth += src[i] === '{' ? 1 : src[i] === '}' ? -1 : 0;
    if (depth === 0) return src.slice(start, i + 1);
  }
  return src.slice(start);
}
function tsStrings(src) {
  return [...src.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]).join(' ');
}
const EVIDENCE_MAP = [
  { label: 'terral', sources: ['src/content/work/terral/en.mdx', 'src/content/work/terral/pt.mdx'], evidence: 'docs/superpowers/evidence/terral.md' },
  { label: 'terral-growth', sources: ['src/content/work/terral-growth/en.mdx', 'src/content/work/terral-growth/pt.mdx'], evidence: 'docs/superpowers/evidence/terral-growth.md' },
  { label: 'blockdaemon', sources: ['src/content/work/blockdaemon/en.mdx', 'src/content/work/blockdaemon/pt.mdx'], evidence: 'docs/superpowers/evidence/blockdaemon.md' },
  { label: 'mercado-envios', sources: ['src/content/work/mercado-envios/en.mdx', 'src/content/work/mercado-envios/pt.mdx'], evidence: 'docs/superpowers/evidence/mercado-envios.md' },
  { label: 'about', sources: ['src/data/experience.ts'], evidence: 'docs/superpowers/evidence/about.md' },
  { label: 'about strings', sources: ['src/i18n/en.ts', 'src/i18n/pt.ts'], evidence: 'docs/superpowers/evidence/about.md', extract: aboutBlock },
  { label: 'ui strings', sources: ['src/i18n/en.ts', 'src/i18n/pt.ts'], evidence: 'docs/superpowers/evidence/home.md', extract: (src) => src.replace(aboutBlock(src), '') },
];
/**
 * The approved content of an evidence file: drops struck-through values, table rows marked
 * excluded (✗) or unapproved (☐), the table's leading "#" cell, list markers and Q-numbers,
 * so row/question numbering can't approve a number by accident.
 */
function evidenceText(evidenceFile) {
  return readFileSync(join(ROOT, evidenceFile), 'utf8')
    .replace(/~~[^~]*~~/g, ' ')
    .split('\n')
    .filter((line) => !(line.startsWith('|') && /✗|☐/.test(line)))
    .map((line) => (line.startsWith('|') ? line.replace(/^\|[^|]*\|/, '|') : line))
    .map((line) => line.replace(/^\s*\d+\.\s/, '').replace(/\bQ\d+\b/g, ''))
    .join('\n');
}
function checkNumbers(label, sources, evidenceFile, extract = (src) => src) {
  const evPath = join(ROOT, evidenceFile);
  const present = sources.filter((s) => existsSync(join(ROOT, s)));
  if (!existsSync(evPath)) {
    assert(present.length === 0, `${label}: ${evidenceFile} missing but sources exist`);
    return;
  }
  assert(present.length === sources.length, `${label}: missing sources ${sources.filter((s) => !present.includes(s)).join(', ')}`);
  const evidence = evidenceText(evidenceFile);
  for (const s of present) {
    const raw = extract(readFileSync(join(ROOT, s), 'utf8'));
    const text = s.endsWith('.mdx') ? mdxProse(raw) : s.endsWith('.ts') ? tsStrings(raw) : raw;
    const missing = missingNumbers(text, evidence);
    assert(missing.length === 0, `${label} (${s}): numbers not in ${evidenceFile}: ${missing.join(', ')}`);
  }
}
for (const { label, sources, evidence, extract } of EVIDENCE_MAP) checkNumbers(label, sources, evidence, extract);
// The evidence rule must hold on its own terms (final review, 2026-11-23):
// table row numbers, list/Q numbers and excluded rows are not approved values,
assert(JSON.stringify(missingNumbers('12 engineers', evidenceText('docs/superpowers/evidence/about.md'))) === '["12"]', 'evidence: a table row number (#12) is not an approved value');
assert(JSON.stringify(missingNumbers('306 commits', evidenceText('docs/superpowers/evidence/terral.md'))) === '["306"]', 'evidence: an excluded (✗) row is not an approved value');
// and numbers in MDX alt text are claims too.
assert(JSON.stringify(numberTokens(mdxProse('<Image src={x} alt="went from 3 MB to 9 KB" widths={[720, 1080]} sizes="(min-width: 768px) 44rem" />'))) === '["3","9"]', 'mdx: numbers in alt text are checked; widths/sizes are not');


// Language switcher link points at the given path (the twin page, not the other home).
function switchesTo(html, href) {
  return hasLink(html, ['lang-switch', `href="${href}"`]);
}

// S2 Task 2: work index page + nav to real pages
for (const [loc, other] of [['en', 'pt'], ['pt', 'en']]) {
  const page = `${loc}/work/index.html`;
  const html = read(page);
  assert(exists(page), `${page} exists`);
  assert((html.match(/<h1[\s>]/g) || []).length === 1, `${page}: one <h1>`);
  assert(hasLink(html, [`href="/${loc}/work/terral/"`, 'data-event="project_card_click"']), `${page}: terral card link`);
  assert(switchesTo(html, `/${other}/work/`), `${page}: switcher → /${other}/work/`);
  assert(hasLink(read(`${loc}/index.html`), [`href="/${loc}/work/"`]), `${loc} home: nav link /${loc}/work/`);
  assert(hasLink(read(`${loc}/work/terral/index.html`), ['class="back', `href="/${loc}/work/"`]), `${loc} terral: back link → /${loc}/work/`);
}

// S2 Task 3: contact page
for (const [loc, other] of [['en', 'pt'], ['pt', 'en']]) {
  const page = `${loc}/contact/index.html`;
  const html = read(page);
  assert(exists(page), `${page} exists`);
  assert((html.match(/<h1[\s>]/g) || []).length === 1, `${page}: one <h1>`);
  assert(hasLink(html, ['href="mailto:tavioalves@gmail.com"', 'data-event="contact_click"']), `${page}: mailto link with data-event`);
  assert(hasLink(html, ['href="https://www.linkedin.com/in/oaugusto256"', 'data-event="contact_click"']), `${page}: LinkedIn link with data-event`);
  assert(hasLink(html, ['href="https://github.com/oaugusto256"', 'data-event="contact_click"']), `${page}: GitHub link with data-event`);
  assert(hasLink(html, [`href="/resume/otavio-silva-resume-${loc}.pdf"`, 'data-event="resume_download"']), `${page}: résumé link with data-event`);
  assert(switchesTo(html, `/${other}/contact/`), `${page}: switcher → /${other}/contact/`);
}

// S2 Task 4: Blockdaemon case study (owner approved two app screenshots, 2026-11-23)
for (const [loc, other, bundle] of [['en', 'pt', 'more than 80%'], ['pt', 'en', 'mais de 80%']]) {
  const page = `${loc}/work/blockdaemon/index.html`;
  const html = read(page);
  assert(exists(page), `${page} exists`);
  assert(switchesTo(html, `/${other}/work/blockdaemon/`), `${page}: switcher → /${other}/work/blockdaemon/`);
  assert(html.includes(bundle), `${page}: states the bundle result as "${bundle}"`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert(imgs.filter((t) => /\ssrc="[^"]*(checkout|api-keys)[^"]*"/.test(t)).length >= 2, `${page}: checkout + API keys screenshots`);
  assert(imgs.some((t) => /class="cover/.test(t) && /\ssrc="[^"]*checkout[^"]*"/.test(t)), `${page}: cover is the real checkout screenshot (owner, 2026-11-23)`);
  assert(imgs.some((t) => /\ssrc="[^"]*bundle-split[^"]*"/.test(t)), `${page}: bundle-split diagram in the body`);
  assert(hasLink(read(`${loc}/work/index.html`), [`href="/${loc}/work/blockdaemon/"`]), `${loc} work index: links blockdaemon`);
}

// S2 Task 5: Mercado Envios case study; home cards come from the collection only
for (const [loc, other] of [['en', 'pt'], ['pt', 'en']]) {
  const page = `${loc}/work/mercado-envios/index.html`;
  const html = read(page);
  assert(exists(page), `${page} exists`);
  assert(switchesTo(html, `/${other}/work/mercado-envios/`), `${page}: switcher → /${other}/work/mercado-envios/`);
  assert(!/million|milh(ões|ao|ão)/i.test(html), `${page}: no "million"/"milhões" claims`);
  const home = read(`${loc}/index.html`);
  for (const slug of ['terral', 'blockdaemon', 'mercado-envios']) {
    assert(hasLink(home, [`href="/${loc}/work/${slug}/"`, 'data-event="project_card_click"', `data-project="${slug}"`]), `${loc} home: ${slug} card → /${loc}/work/${slug}/`);
  }
  for (const soon of ['Case study coming soon', 'Estudo de caso em breve']) {
    assert(!home.includes(soon), `${loc} home: no "${soon}" placeholder`);
  }
}

// S2 Task 6: About page
for (const [loc, other] of [['en', 'pt'], ['pt', 'en']]) {
  const page = `${loc}/about/index.html`;
  const html = read(page);
  assert(exists(page), `${page} exists`);
  assert((html.match(/<h1[\s>]/g) || []).length === 1, `${page}: one <h1>`);
  assert(switchesTo(html, `/${other}/about/`), `${page}: switcher → /${other}/about/`);
  assert(hasLink(read(`${loc}/index.html`), [`href="/${loc}/about/"`]), `${loc} home: nav link /${loc}/about/`);
  for (const text of ['Fugro', 'GeekHunter']) assert(html.includes(text), `${page}: mentions "${text}"`);
  assert(!html.includes('Blockdaemon Design System'), `${page}: no Design System block (owner, 2026-11-23)`);
  for (const slug of ['blockdaemon', 'mercado-envios']) assert(hasLink(html, [`href="/${loc}/work/${slug}/"`]), `${page}: links /${loc}/work/${slug}/`);
}
assert(aboutBlock(readFileSync(join(ROOT, 'src/i18n/en.ts'), 'utf8')) !== '', 'src/i18n/en.ts has an about block');

// S2 Task 7: bilingual 404 page and legacy /projects.html redirect
{
  const html = read('404.html');
  assert(exists('404.html'), '404.html exists');
  assert(hasLink(html, ['href="/en/"']) && hasLink(html, ['href="/pt/"']), '404.html links /en/ and /pt/');
  assert(/<meta name="robots" content="noindex/.test(html), '404.html is noindex');
  assert(html.includes('lang="pt-BR"'), '404.html has a pt-BR block');
  const legacy = read('projects.html');
  assert(legacy.includes('url=/en/work/'), 'projects.html redirects to /en/work/');
  assert(hasLink(legacy, ['href="/en/work/"']), 'projects.html has a visible fallback link');
  assert(/<meta name="robots" content="noindex/.test(legacy), 'projects.html is noindex');
  const sitemaps = allFiles().filter((f) => /sitemap-\d+\.xml$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('');
  assert(sitemaps.includes('<loc>') && !/404|projects\.html/.test(sitemaps), 'sitemap lists pages but not 404 or projects.html');
  assert(!sitemaps.includes('<loc>https://oaugusto256.github.io/</loc>'), 'sitemap does not list the / redirect stub');
}

// S2 Task 8: S1 deferred minors
{
  const pages = allFiles().filter((f) => f.endsWith('.html')).map((f) => f.slice(DIST.length + 1)).filter((f) => !REDIRECT_STUBS.includes(f));
  for (const page of pages) {
    const html = read(page);
    const switchers = [...html.matchAll(/<a\b[^>]*lang-switch[^>]*>/g)].map((m) => m[0]);
    assert(switchers.every((tag) => !/aria-label=/.test(tag)), `${page}: language switcher has no aria-label (WCAG 2.5.3)`);
    assert(!/hreflang="pt"/.test(html), `${page}: no hreflang="pt" (use pt-BR)`);
    const hasTwin = /<link rel="alternate" hreflang="(en|pt-BR)"/.test(html) && /hreflang="x-default"/.test(html);
    assert(hasTwin === html.includes('og:locale:alternate'), `${page}: og:locale:alternate only when a twin exists`);
    if (page !== '404.html') assert(html.includes('hreflang="pt-BR"'), `${page}: hreflang="pt-BR" alternate`);
    const isCase = /^(en|pt)\/work\/[^/]+\/index\.html$/.test(page);
    assert(html.includes(`property="og:type" content="${isCase ? 'article' : 'website'}"`) || page === '404.html', `${page}: og:type ${isCase ? 'article' : 'website'}`);
  }
  const css = allFiles().filter((f) => f.endsWith('.css')).map((f) => readFileSync(f, 'utf8')).join('\n') + read('en/index.html');
  assert(/@media[^{]*prefers-reduced-motion:\s*reduce[^{]*\{[^@]*\.pulse[^{]*\{[^}]*display:\s*none/.test(css), 'CSS hides .pulse under prefers-reduced-motion: reduce');
}

// Owner 2026-11-23: project card images share one frame, whatever the source aspect ratio
{
  const css = allFiles().filter((f) => f.endsWith('.css')).map((f) => readFileSync(f, 'utf8')).join('\n') + read('en/index.html');
  assert(/\.media[^{]*img[^{]*\{[^}]*aspect-ratio:\s*16\s*\/\s*9[^}]*\}/.test(css) && /\.media[^{]*img[^{]*\{[^}]*object-fit:\s*cover/.test(css), 'project card images: 16/9 frame with object-fit: cover');
}

// Terral growth case study
for (const [loc, other] of [['en', 'pt'], ['pt', 'en']]) {
  const page = `${loc}/work/terral-growth/index.html`;
  const html = read(page);
  assert(exists(page), `${page} exists`);
  assert(switchesTo(html, `/${other}/work/terral-growth/`), `${page}: switcher → /${other}/work/terral-growth/`);
  assert(hasLink(read(`${loc}/work/index.html`), [`href="/${loc}/work/terral-growth/"`]), `${loc} work index: links terral-growth`);
  assert(!hasLink(read(`${loc}/index.html`), [`href="/${loc}/work/terral-growth/"`]), `${loc} home: no terral-growth card`);
  assert(hasLink(html, [`href="/${loc}/work/terral/"`]), `${page}: links the Terral case study`);
  assert(hasLink(html, ['href="https://www.instagram.com/terral.app/"']), `${page}: Instagram link`);
  assert(!/sticker|adesivo/i.test(html), `${page}: no stickers`);
  assert(!/<(iframe|script|img)[^>]*(instagram|cdninstagram)/i.test(html), `${page}: loads nothing from Instagram`);
  // Checked as pairs: "14 of 91" would pass the token check, because 14 and 91 are both in the evidence.
  const chart = readFileSync(join(ROOT, `src/assets/work/terral-growth/before-after-${loc}.svg`), 'utf8');
  const [before, after] = loc === 'en' ? ['5 of 91', '37 of 37'] : ['5 de 91', '37 de 37'];
  for (const [where, text] of [['page', html], ['diagram', chart]]) {
    const pairs = [...new Set(text.match(/\b\d+ (?:of|de) (?:91|37)\b/g) ?? [])].sort();
    assert(JSON.stringify(pairs) === JSON.stringify([after, before].sort()), `${page}: ${where} states ${before} and ${after}, nothing else (got ${pairs.join(', ')})`);
  }
  assert(html.includes(loc === 'en' ? 'The line under the beach name is my verdict too' : 'A frase abaixo do nome da praia também é minha'), `${page}: composer caption says whose verdict is on the card`);
  assert(new RegExp(`before-after-${loc}`).test(html), `${page}: diagram in its own language`);
  // Reels: click to play, nothing downloaded before the click, every file really there.
  const videos = [...html.matchAll(/<video\b[^>]*>[\s\S]*?<\/video>/g)].map((m) => m[0]);
  assert(videos.length === 3, `${page}: 3 reels (found ${videos.length})`);
  for (const v of videos) {
    const tag = v.match(/<video\b[^>]*>/)[0];
    for (const attr of [' controls', ' muted', ' playsinline', ' preload="none"', ' poster="/', ' aria-label="']) {
      assert(tag.includes(attr), `${page}: <video> has${attr}`);
    }
    assert(!/\sautoplay/.test(tag), `${page}: <video> does not autoplay`);
    const files = [...v.matchAll(/\s(?:src|poster)="([^"]+)"/g)].map((m) => m[1]);
    assert(files.some((f) => f.endsWith('.mp4')) && files.some((f) => f.endsWith('.jpg')), `${page}: <video> has an mp4 source and a jpg poster`);
    for (const f of files) assert(exists(f), `${page}: ${f} exists in dist`);
  }
  const srcs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0].match(/\ssrc="([^"]*)"/)?.[1] ?? '');
  for (const name of [`pipeline-${loc}`, 'composer-options', 'composer-card']) {
    assert(srcs.some((src) => src.includes(name)), `${page}: shows ${name}`);
  }
}
for (const f of allFiles(join(DIST, 'video'))) {
  const limit = f.endsWith('.mp4') ? 1.5 * 1024 * 1024 : 100 * 1024;
  assert(/\.(mp4|jpg)$/.test(f) && statSync(f).size < limit, `${f.slice(DIST.length + 1)}: under ${limit / 1024} KB (got ${Math.round(statSync(f).size / 1024)} KB)`);
}
// Terral page after the December refresh: new figures, no old ones, linked both ways.
for (const [loc, sessions, oldSessions, spanish] of [['en', '2,193', '1,330', 'Spanish'], ['pt', '2.193', '1.330', 'espanhol']]) {
  const page = `${loc}/work/terral/index.html`;
  const html = read(page);
  const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
  assert(hasLink(html, [`href="/${loc}/work/terral-growth/"`]), `${page}: links the growth case study`);
  assert(hasLink(html, ['href="https://www.instagram.com/terral.app/"']), `${page}: Instagram link`);
  assert(!/sticker|adesivo/i.test(html), `${page}: no stickers`);
  assert(!/<(iframe|script|img)[^>]*(instagram|cdninstagram)/i.test(html), `${page}: loads nothing from Instagram`);
  for (const n of ['622', sessions]) assert(numberTokens(text).includes(n), `${page}: states ${n}`);
  for (const n of ['383', oldSessions]) assert(!numberTokens(text).includes(n), `${page}: old figure ${n} is gone`);
  assert(text.includes(spanish), `${page}: mentions ${spanish}`);
}
// Numbers drawn inside its diagrams are claims too.
{
  const dir = join(ROOT, 'src/assets/work/terral-growth');
  const svgs = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.svg')) : [];
  assert(svgs.length >= 2, `terral-growth: at least 2 SVG diagrams (found ${svgs.length})`);
  for (const f of svgs) {
    const text = [...readFileSync(join(dir, f), 'utf8').matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ')).join(' ');
    const missing = missingNumbers(text, evidenceText('docs/superpowers/evidence/terral-growth.md'));
    assert(missing.length === 0, `terral-growth (${f}): numbers not in evidence: ${missing.join(', ')}`);
  }
}

// Repo hygiene: local Worker runtime state must never be committed (it would be deployed from main).
assert(execSync('git ls-files .wrangler', { cwd: ROOT }).toString().trim() === '', 'no tracked files under .wrangler/');

// Site-wide: retired claims and channels must not appear on any page, in either locale.
{
  for (const f of allFiles().filter((f) => f.endsWith('.html'))) {
    const page = f.slice(DIST.length + 1);
    const html = readFileSync(f, 'utf8');
    for (const banned of ['82%', '13.4', '807', 'Senior Frontend Engineer', 'wa.me', 'gitlab.com', 'stackoverflow.com']) {
      assert(!html.includes(banned), `${page}: must not contain "${banned}"`);
    }
    for (const m of html.matchAll(/80%/g)) {
      const before = html.slice(Math.max(0, m.index - 12), m.index);
      assert(/more than\s*$|mais de\s*$/.test(before), `${page}: "80%" must follow "more than"/"mais de" (got "${before}80%")`);
    }
  }
}

if (failures.length) {
  console.error(`verify-dist: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log('verify-dist: all assertions passed');
