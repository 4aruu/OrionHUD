# Orion Waypoint Launch Assets + Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Glossy Chrome Web Store images, a Constellation LinkedIn post image + link-preview card, and a Night landing page at `waypoint.aaronjacobsunil.me` deployed by GitHub Pages.

**Architecture:** A new dev-harness seed (`?seed=launch`) holds the owner's story. One Playwright script, `scripts/launch-assets.mjs`, renders every image by framing the real panel/welcome tab from the harness inside HTML scenes from `scripts/launch/scenes.mjs`; it replaces PR #25's `scripts/store-assets.mjs`. The page is static HTML/CSS in `site/`, built by its own Vite config whose small plugin fills the store button and links from `site/links.ts` at build time (no page JavaScript), and deployed by a Pages workflow.

**Tech Stack:** TypeScript 6, Vite 8, Vitest 4 (node env, `fake-indexeddb`), Playwright 1.65 (`@playwright/test`, already a dev dependency), GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-11-30-orion-waypoint-landing-design.md`

## Global Constraints

- The page makes no third-party requests: no web fonts, CDNs, analytics, embeds or hot-linked logos. Only links out: `https://chromewebstore.google.com/…`, `https://github.com/4aruu/OrionHUD…`, `https://aaronjacobsunil.me`.
- No inline `<script>`; the page needs no JavaScript.
- Product UI in every image is the real panel / welcome tab from the dev harness; starfield, glows, "before" lists, window chrome and laptop-free frames are illustration.
- Copy fixed by the spec (verbatim): headline "From busywork back to the breakthrough."; subtitle "Orion Waypoint keeps your plan in view while you work through the tasks."; store promo tagline "Got pulled away? Pick up exactly where you left off."; the five store headlines/subtitles in spec §1; feature and FAQ copy in spec §4.
- Night page colours: bg `#0e1330` (alt sections `#131a3d`), glows `#6366f1` / `#9333ea` decorative only, text `#eef0ff`, secondary `#b9bde0`, cards `rgba(255,255,255,.05)` + `rgba(255,255,255,.12)` border, primary button `#e8a33d` with `#1a1408` text. All text ≥ 4.5:1.
- Store images exactly 1280×800 (five) and 440×280 (promo); post image exactly 1080×1350; preview card exactly 1200×627.
- System fonts only; serif headings via `ui-serif, Georgia, "Times New Roman", serif`.
- Readable at 360 px wide: 16 px gutter, no horizontal scroll. Respect `prefers-reduced-motion`.
- Site has its own Vite config and scripts; not part of `npm run build` or the extension `dist/`.
- No new runtime or dev dependencies.
- Commits: `type(orion-waypoint): …` ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; no "Generated with" line.
- Every task ends green on `npm test`, `npm run typecheck`, `npm run build`; tasks that touch the site also on `npm run site:build`.

## Review Focus

1. **Store URL not set yet** (the state at deploy): both store buttons render disabled as "Coming soon to the Chrome Web Store", the hero shows "View on GitHub" beside it, and no link points at a store URL. → Task 4 test `store button: unset → coming soon, both places`.
2. **Store URL set to something that isn't a Web Store item** (typo, a GitHub link): the site build fails loudly instead of shipping a wrong "Add to Chrome". → Task 4 test `storeButton rejects non-store URLs`.
3. **`site:assets` run without the harness up**: the script exits non-zero within seconds with "Start the dev harness first: npm run harness", instead of writing blank images. → Task 2 step "Run with the harness stopped".
4. **Phone width (360 px)**: nothing overflows horizontally; the before/after card stacks. → Task 4 visual-check step asserting `document.documentElement.scrollWidth <= 360`.
5. **A stale file name in the listing packet**: `store/LISTING.md` must name exactly the images that exist, or the owner uploads the wrong set. → Task 2 test `LISTING.md names exactly the store images on disk`.

---

### Task 1: Launch seed in the dev harness

**Files:**
- Create: `dev/seedLaunch.ts`
- Modify: `dev/main.tsx:17-20`, `dev/welcome.tsx:50-53` (choose the seed by value)
- Test: `test/seedLaunch.test.ts`

**Interfaces:**
- Produces: `seedLaunch(): Promise<void>` in `dev/seedLaunch.ts`; harness URLs `/?reset&seed=launch` and `/welcome.html?reset&seed=launch` load it (bare `?seed` still loads `seedDemo`).

Data (spec "Demo data"): one workflow named "Real-time sync engine"; milestones "Conflict resolution" (contains: "Model the edit log" DONE, "Write the merge function" ACTIVE, "Property tests" PENDING) and "Sync protocol" (two PENDING tasks of your choice); the active task has one save point (trigger `"idle"`, 42 minutes ago) with `nextStep` "Handle concurrent edits" and 4 tabs, one of them an AI chat URL (`https://claude.ai/chat/…`); two decisions on the active task; one inbox item. Meta points at the active task. Follow `dev/seed.ts` patterns (`putWorkflows`, `commitMeta`).

- [ ] **Step 1: Write the failing test** `test/seedLaunch.test.ts` (`import "fake-indexeddb/auto"`, `installChromeAlarmsMock`):
  - `seedLaunch stores the story`: after `seedLaunch()`, `listWorkflows()` has one workflow named "Real-time sync engine"; `getMeta()` resolves (via `findTaskNode`) to a task titled "Write the merge function" whose parent is titled "Conflict resolution"; `latestNextStep(task.savePoints) === "Handle concurrent edits"`; `task.savePoints[0].tabs.length === 4` and exactly one tab URL starts with `https://claude.ai/`.
- [ ] **Step 2: Run** `npx vitest run test/seedLaunch.test.ts` — FAIL (module missing).
- [ ] **Step 3: Implement** `seedLaunch` and switch both harness entries to `params.get("seed") === "launch" ? seedLaunch() : seedDemo()` when `params.has("seed")`.
- [ ] **Step 4: Run** the test — PASS; then `npm test && npm run typecheck`.
- [ ] **Step 5: Check** `npm run harness`, open `http://localhost:5199/?reset&seed=launch`: the Now card shows "Write the merge function" / "Handle concurrent edits"; stop the harness.
- [ ] **Step 6: Commit** `feat(orion-waypoint): launch demo seed for store and post images`.

---

### Task 2: Glossy store images

**Files:**
- Create: `scripts/launch/scenes.mjs`, `scripts/launch-assets.mjs`, `test/launchAssets.test.ts`
- Delete: `scripts/store-assets.mjs`, `store/screenshot-1-resume.png`, `store/screenshot-2-welcome.png`, `store/screenshot-3-plan.png`, `store/screenshot-4-start.png`
- Create (generated, committed): `store/screenshot-1-plan.png`, `store/screenshot-2-resume.png`, `store/screenshot-3-tree.png`, `store/screenshot-4-welcome.png`, `store/screenshot-5-private.png`; regenerate `store/promo-small-440x280.png`
- Modify: `store/LISTING.md:4` (script name → `npm run site:assets`) and `:57-61` (five screenshot rows + promo), `package.json` (`"site:assets": "node scripts/launch-assets.mjs"`)

**Interfaces:**
- Consumes: Task 1 harness URLs.
- Produces (`scripts/launch/scenes.mjs`, pure string builders, no I/O):
  - `glassBackground(variant: 1|2|3|4|5): string` — CSS for the night sky + glows for one shot (glow positions differ per variant).
  - `storeFrame({ title, subtitle, src, variant, wide }): string` — full 1280×800 HTML doc per spec §1 (icon + "Orion Waypoint", headline, subtitle, a window with three-dot bar cropped at the bottom; `src` loads in an iframe docked right at 400 px wide, or full-width when `wide` is true).
  - `promoTile(): string` — 440×280 HTML doc, gloss, icon + name + store tagline.
  - `ICON_DATA_URL: string` — `icons/icon128.png` as a data URL.
- Produces (`scripts/launch-assets.mjs`): `npm run site:assets` writes all images; later tasks add their outputs to the same script.

File names change from #25's four to five descriptive names (the spec's "same names" assumed four shots); `LISTING.md` is updated to match and a test pins the two together.

Shots (spec §1 table, copy verbatim): 1 "Keep the plan in sight" — panel `?reset&seed=launch`; 2 "Come back in one click" — panel `?reset&seed=launch` showing the "Where you left off" card; 3 "Break it down your way" — panel with the plan tree expanded; 4 "Start in a minute" — `welcome.html?reset` (wide), driven like #25's script (fill task, Start, next step, Save without the shortcut); 5 "Private by default" — panel `?reset&seed=launch` in light colour scheme with Settings open on Appearance. Reuse #25's proven mechanics: strip the harness border inside the iframe, move the mouse to 0,0, wait for motion to settle.

- [ ] **Step 1: Write the failing tests** in `test/launchAssets.test.ts` (read PNG size from the IHDR: width = `buf.readUInt32BE(16)`, height = `buf.readUInt32BE(20)`):
  - `store screenshots are 1280×800`: the five `store/screenshot-*.png` above exist at exactly 1280×800.
  - `promo tile is 440×280`.
  - `LISTING.md names exactly the store images on disk`: the set of `*.png` names mentioned in `store/LISTING.md` equals the set of `.png` files in `store/`.
  - `scenes use the spec copy`: `storeFrame({ title: "Keep the plan in sight", subtitle: "Your breakthrough stays pinned above the task you're on.", src: "x", variant: 1 })` contains both strings, `<iframe`, and `#0e1330`; `promoTile()` contains "Got pulled away? Pick up exactly where you left off."
- [ ] **Step 2: Run** `npx vitest run test/launchAssets.test.ts` — FAIL.
- [ ] **Step 3: Implement** `scenes.mjs` and `launch-assets.mjs`. Before launching the browser, `fetch` the harness root; on failure print "Start the dev harness first: npm run harness" and exit 1. Delete `scripts/store-assets.mjs` and the four old PNGs; update `LISTING.md` and `package.json`.
- [ ] **Step 4: Run with the harness stopped:** `npm run site:assets` exits 1 with the message above within 10 s and writes nothing.
- [ ] **Step 5: Generate:** start `npm run harness` (background), run `npm run site:assets`, stop the harness.
- [ ] **Step 6: Look at all six images** (Read each PNG). Each shows the real panel/welcome tab, readable; the five read as one set with different glow placements; no harness border, no hover state, no blank frame.
- [ ] **Step 7: Run** `npx vitest run test/launchAssets.test.ts` — PASS; then `npm test && npm run typecheck && npm run build`.
- [ ] **Step 8: Commit** `feat(orion-waypoint): glossy store screenshots and promo tile`.

---

### Task 3: Post image, preview card and the page's panel image

**Files:**
- Modify: `scripts/launch/scenes.mjs`, `scripts/launch-assets.mjs`, `test/launchAssets.test.ts`
- Create (generated, committed): `site/launch/post-1080x1350.png`, `site/public/og.png`, `site/public/panel-after.png`

**Interfaces:**
- Consumes: Task 2's `ICON_DATA_URL`, the harness-check, `shot` mechanics.
- Produces (`scenes.mjs`):
  - `postScene({ src }): string` — Constellation per spec §2, laid out for a 540×675 viewport (rendered at device scale factor 2 → 1080×1350).
  - `ogCard(): string` — landscape Constellation per spec §3 (star + trail right, headline left, no panel), 1200×627 at scale 1.
  - `BUSYWORK: readonly string[]` — the seven task labels from spec §2, verbatim.
- Produces (files): `site/public/panel-after.png` — the real panel (`?reset&seed=launch`, dark) cropped to plan + milestone + Now card + next step, at device scale factor 2; used by the page's before/after card (Task 4).

- [ ] **Step 1: Write the failing tests** (append to `test/launchAssets.test.ts`):
  - `post image is 1080×1350`, `preview card is 1200×627`, `panel-after.png exists and is at least 600 px wide`.
  - `post scene tells the story`: `postScene({ src: "x" })` contains every `BUSYWORK` label, "The breakthrough", the spec headline and subtitle; `ogCard()` contains the headline and no `<iframe`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** the two scenes and the three new outputs in `launch-assets.mjs`.
- [ ] **Step 4: Generate** (harness up, `npm run site:assets`, harness down) and **look at** the three images: the panel text in the post is readable when the image is viewed at 540 px wide; the trail brightens toward the star; nothing clipped.
- [ ] **Step 5: Run** the tests — PASS; then `npm test && npm run typecheck`.
- [ ] **Step 6: Commit** `feat(orion-waypoint): constellation post image and link preview card`.

---

### Task 4: Landing page

**Files:**
- Create: `site/index.html`, `site/styles.css`, `site/links.ts`, `site/render.ts`, `site/public/CNAME`, `vite.site.config.ts`, `test/site.test.ts`, `test/contrast.ts`
- Modify: `package.json` (`"site:dev": "vite --config vite.site.config.ts"`, `"site:build": "vite build --config vite.site.config.ts"`), `test/theme.test.ts` (import the extracted contrast helpers from `test/contrast.ts`), `tsconfig.json` (only if needed so `npm run typecheck` covers `site/*.ts` and `vite.site.config.ts`)

**Interfaces:**
- Consumes: Task 3's `site/public/og.png`, `site/public/panel-after.png`.
- Produces:
  - `site/links.ts`: `export const LINKS = { store: null as string | null, github: "https://github.com/4aruu/OrionHUD", privacy: "https://github.com/4aruu/OrionHUD/blob/main/PRIVACY.md", author: "https://aaronjacobsunil.me", site: "https://waypoint.aaronjacobsunil.me" }`; `storeButton(url: string | null): { html: string }` — `null` → a disabled `<button>` "Coming soon to the Chrome Web Store"; a URL matching `^https://chromewebstore\.google\.com/detail/[^/]+/[a-p]{32}$` → `<a class="btn btn-primary" href=…>Add to Chrome — free</a>`; anything else throws `Error("LINKS.store must be a Chrome Web Store item URL")`.
  - `site/render.ts`: `renderPage(template: string, links: typeof LINKS): string` — replaces placeholders `%STORE_BUTTON%` (both hero and closing), `%GITHUB_URL%`, `%PRIVACY_URL%`, `%AUTHOR_URL%`, `%SITE_URL%`, and adds the hero's "View on GitHub" link only when `links.store` is null.
  - `vite.site.config.ts`: `root: "site"`, `build.outDir: "dist"` (→ `site/dist`, git-ignored by the existing `dist/` rule), a plugin whose `transformIndexHtml` calls `renderPage(html, LINKS)`, and which emits `icons/icon32.png` and `icons/icon128.png` as `/icon32.png` `/icon128.png` (no committed copies).
  - `test/contrast.ts`: `parseColor`, `contrast`, `compositeOver` moved out of `test/theme.test.ts` unchanged.

Page content and order: spec §4 diagram, copy verbatim (pill "FOR ALL CHROMIUM-BASED BROWSERS"; headline + extended subtitle "Orion Waypoint keeps your plan in view while you work through the tasks, and brings you back when you're pulled away."; buttons; meta line "Alt+Shift+S to save your place · everything stays local"; "Works on: Chrome · Edge · Brave · Opera · Vivaldi · Arc" as text; before/after card with "Week 6" HTML list on the left and `panel-after.png` on the right; six features with self-drawn inline SVG icons; five FAQs answered from README/PRIVACY; closing "Keep the breakthrough in sight." + store button; footer Privacy · GitHub · "Made by Aaron Jacob Sunil"). `id="how"` on the before/after card for "See how it works". Head metadata per spec §4 with `og:image` = `https://waypoint.aaronjacobsunil.me/og.png`, `og:image:width` 1200, `og:image:height` 627. `site/public/CNAME` = `waypoint.aaronjacobsunil.me`.

- [ ] **Step 1: Write the failing tests** `test/site.test.ts` (template via `import template from "../site/index.html?raw"`):
  - `storeButton rejects non-store URLs`: `"https://github.com/4aruu/OrionHUD"` and `"chromewebstore.google.com/detail/x/abc"` throw the exact message.
  - `store button: unset → coming soon, both places`: `renderPage(template, { ...LINKS, store: null })` contains "Coming soon to the Chrome Web Store" twice, "View on GitHub" once, and no `chromewebstore.google.com`.
  - `store button: set → add to chrome, both places`: with `store: "https://chromewebstore.google.com/detail/orion-waypoint/" + "a".repeat(32)` → "Add to Chrome — free" twice, no "Coming soon", no "View on GitHub".
  - `only allowed links leave the page`: every `href`/`src` that starts with `http` in the rendered page starts with one of `https://chromewebstore.google.com/`, `https://github.com/4aruu/OrionHUD`, `https://aaronjacobsunil.me`, `https://waypoint.aaronjacobsunil.me/`; no `<link rel="stylesheet" href="http`, no `@import url(http` in `site/styles.css`.
  - `no inline scripts`: the rendered page has no `<script` at all.
  - `metadata`: contains `og:title`, `og:description`, `og:url`, `twitter:card" content="summary_large_image"`, `og:image" content="https://waypoint.aaronjacobsunil.me/og.png"`, `og:image:width" content="1200"`, `og:image:height" content="627"`, `rel="canonical"`, the spec headline and subtitle.
  - `CNAME`: `site/public/CNAME` trimmed equals `waypoint.aaronjacobsunil.me`.
  - `night page contrast`: parse the `:root` custom properties in `site/styles.css` and assert ≥ 4.5 for text and secondary text on bg and alt bg, button text on button, text on a card composited over bg.
- [ ] **Step 2: Run** `npx vitest run test/site.test.ts test/theme.test.ts` — site tests FAIL, theme tests still PASS after the helper move.
- [ ] **Step 3: Implement** the page, styles, links, render and config.
- [ ] **Step 4: Run** the tests — PASS; then `npm run site:build` (writes `site/dist/index.html`, `og.png`, `CNAME`, `icon32.png`) and `npm test && npm run typecheck && npm run build`.
- [ ] **Step 5: Visual check** with `npm run site:dev` (background) in a browser: desktop and 360 px wide (`document.documentElement.scrollWidth <= 360` at 360), keyboard Tab reaches every link with a visible focus ring, `prefers-reduced-motion` honoured if anything moves, network panel shows only same-origin requests; then stop the dev server.
- [ ] **Step 6: Commit** `feat(orion-waypoint): landing page for waypoint.aaronjacobsunil.me`.

---

### Task 5: Deploy with GitHub Pages, and owner steps

**Files:**
- Create: `.github/workflows/pages.yml`
- Modify: `.github/workflows/ci.yml` (add step "Build site": `npm run site:build` after "Build"), `docs/IMPLEMENTATION_PLAN.md` (status row + the owner steps below), `README.md` (one line linking the site)
- Test: `test/site.test.ts` (append)

**Interfaces:**
- Consumes: `npm run site:build` → `site/dist`.

`pages.yml`: triggers `push` to `main` with `paths: ["site/**", "vite.site.config.ts", ".github/workflows/pages.yml"]` and `workflow_dispatch`; permissions `contents: read`, `pages: write`, `id-token: write`; concurrency group `pages`; job builds with Node from `.nvmrc`, `npm ci`, `npm run site:build`, `actions/upload-pages-artifact@v3` with `path: site/dist`; deploy job `actions/deploy-pages@v4` with `environment: github-pages`.

Owner steps (exact text into `docs/IMPLEMENTATION_PLAN.md` under a "Landing page" heading): (1) GitHub → Settings → Pages → Source: GitHub Actions; after the first deploy, Custom domain `waypoint.aaronjacobsunil.me`, then tick Enforce HTTPS once offered. (2) At the DNS provider for `aaronjacobsunil.me`: CNAME, name `waypoint`, value `4aruu.github.io`. (3) When the store item exists, send the listing URL; set `LINKS.store` in `site/links.ts` and push. (4) Check the preview with LinkedIn Post Inspector before posting.

- [ ] **Step 1: Write the failing test** (append to `test/site.test.ts`): `pages workflow deploys site/dist`: `.github/workflows/pages.yml` contains `upload-pages-artifact`, `path: site/dist`, `deploy-pages`, `npm run site:build`; `.github/workflows/ci.yml` contains `npm run site:build`.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement** the workflow, CI step and docs.
- [ ] **Step 4: Run** `npx vitest run test/site.test.ts` — PASS; then `npm test && npm run typecheck && npm run build && npm run site:build`.
- [ ] **Step 5: Commit** `ci(orion-waypoint): deploy the landing page with GitHub Pages`.

---

## Not in this plan

- **Post text:** written after the page is live, with the owner's facts (spec "Post text").
- **Turning on Pages and adding DNS:** owner actions listed in Task 5; the builder must not change repo settings.
