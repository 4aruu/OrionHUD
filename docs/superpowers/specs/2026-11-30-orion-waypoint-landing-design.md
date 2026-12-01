# Orion Waypoint: launch post, landing page and store images (launch piece 3)

Status: design, awaiting owner approval. Date: 2026-11-30.
Mockups (local, not committed), in `.superpowers/brainstorm/2010-1796036049/content/`:
`store-glass.html` (store screenshot look, approved), `post-night-v2.html` (post option 1, Constellation),
`post-look.html` (earlier Night scene, superseded).

## Launch plan this piece belongs to

| # | Piece | Status |
|---|---|---|
| 1 | Brand: name, icon, tagline | Done (PR #2) |
| 2 | First run + Beige light theme | Done (PR #23), plus easy start (PR #24) |
| 3 | **Launch post + landing page + store images** | this doc |
| 4 | Chrome Web Store listing | PR #25 (another session): listing copy, permission justifications, first-pass store images; owner submits |

## Why

Orion Waypoint launches publicly with a LinkedIn post. The owner saw Zen Reader's launch (a polished post
image, a calm landing page, consistent store screenshots) and wants that level of polish for his own product.

The story is the owner's own, in his words: *"the breakthrough we planned was buried under tasks and
subtasks until eventually our focus and attention went into the tasks rather than the breakthrough plan."*
Orion Waypoint's answer is to keep the plan in view: workflow → milestone → the one task you're on → its next
step. The icon already tells this story: a trail of dots (tasks) leading back to a star (the breakthrough).

Success: a developer scrolling LinkedIn stops on the image, recognises the problem from the first line,
clicks through to a fast, calm page that explains the product in seconds, and installs it from a store
listing whose screenshots look just as polished, with the privacy promise (local only, no account) obvious
throughout.

## Goals

1. **Chrome Web Store images** in the glossy look: five 1280×800 screenshots and the 440×280 promo tile,
   replacing PR #25's first-pass images.
2. **LinkedIn post image**, 1080×1350, Constellation design.
3. **Landing page** at `https://waypoint.aaronjacobsunil.me`, structured like Zen Reader's page, in the Night
   look, ending in "Add to Chrome".
4. **Link-preview card**, 1200×627, used as the page's Open Graph / Twitter image.
5. **Post text**, written after the page is live (needs a few facts from the owner; see "Post text").

## Non-goals

- Analytics, cookies, a waitlist or email capture, a backend, accounts.
- Pricing (the product is free), reviews/testimonials (none yet; add once the store has some), a blog.
- Any change to the extension itself, or to PR #25's listing copy and permission justifications.
- A demo video *(my call: dropped for now; the before/after card and screenshots carry the explanation, and
  a recording from the harness can't show the real capture box or side panel opening. Can be added later.)*

## Anti-goals (failure even if it works)

- The page makes any request to a third party: web fonts, CDNs, analytics, embeds, hot-linked logos. It
  would contradict "nothing leaves your computer" on the very page that promises it.
- The product UI in any image is drawn or faked. It must be the real panel / welcome page.
- The LinkedIn post goes out while "Add to Chrome" doesn't lead to a working store listing.
- Text that's unreadable on a phone (most LinkedIn traffic), or a page that's slow to show its headline.

## Decisions made with the owner

1. **Both a post and a landing page.** The post links to the page; the page's button goes to the Web Store.
2. **Hook (post's first lines), owner's story:** "We planned a breakthrough. Then it got buried under tasks
   and subtasks, and our attention went to the tasks instead of the plan."
3. **Headline (post and page):** "From busywork back to the breakthrough."
   **Subtitle:** "Orion Waypoint keeps your plan in view while you work through the tasks."
4. **Three looks, one per surface:**
   - **Store images: "gloss".** The icon's night sky with indigo `#6366f1` / violet `#9333ea` glows, under one
     frosted-glass sheet, in Zen Reader's store layout (benefit headline on top, large real product shot
     cropped at the bottom). Approved from `store-glass.html`.
   - **Post: a fresh Night scene**, not glass. Design: **1, Constellation** *(owner passed over the choice
     between 1/2/3; Constellation is my pick, owner may switch to 2 "Headline first" or 3 "Split")*.
   - **Landing page: Night** (flat night background, glows as decoration), with Zen Reader's page structure
     (owner: "looks right").
5. **Address: subdomain** `waypoint.aaronjacobsunil.me` on the owner's existing domain.
6. **Build approach A, hosted on GitHub Pages** (see Approaches).

## Approaches considered

- **A. `site/` folder in this repo; images rendered from the real panel (picked).** Static HTML/CSS page
  built with the repo's Vite. Playwright renders every image around the real side panel / welcome tab from the
  dev harness, the same technique as PR #25's `scripts/store-assets.mjs`, so images regenerate when the UI
  changes. Hosted on GitHub Pages from this repo.
- B. Separate repo with a site framework (Astro/Next on Vercel). More room to grow, but a second dependency
  tree and copied brand files; nothing here needs a framework yet.
- C. Design in Figma, export images, hand-code the page. The UI would be drawn, not real, and redone by hand
  after every UI change.

Hosting inside A: GitHub Pages (picked) over Vercel.

## Demo data

A new dev-harness seed, `?seed=launch` (alongside the existing `?seed`), for the owner's story:
plan **"Real-time sync engine"**, milestone **"Conflict resolution"**, active task **"Write the merge
function"** with next step **"Handle concurrent edits"**, a save point with 4 tabs incl. 1 AI chat, sibling
tasks "Model the edit log" (done) and "Property tests", plus a second milestone, a couple of decisions and an
inbox item so every screenshot has something real to show. All images use this seed unless noted.

## 1. Store images (gloss)

Layout for each 1280×800 screenshot (from `store-glass.html`): night `#0e1330` background with two or three
large blurred glows (indigo/violet, placed differently per shot so the set doesn't look copy-pasted) and a few
stars; one frosted-glass sheet inset ~5% (white ~7%, 1 px white ~18% border, bright top edge, soft shadow);
on it: small icon + "Orion Waypoint" top-left, a bold benefit headline, one grey line, and a large browser
window (thin title bar with three dots) cropped off at the bottom, showing a neutral dimmed page with the
**real panel** docked right (or the real welcome tab full-width for shot 4).

| # | Headline | Subtitle | Shot |
|---|---|---|---|
| 1 | Keep the plan in sight | Your breakthrough stays pinned above the task you're on. | panel: plan → milestone → Now card → tasks |
| 2 | Come back in one click | Pulled away? Your tabs, AI chats and next step are waiting. | panel: "Where you left off" card with Resume / Reopen tabs |
| 3 | Break it down your way | Milestones and nested tasks, all from the keyboard. | panel: plan tree expanded, with connectors |
| 4 | Start in a minute | Name what you're working on, save your place, done. | welcome tab |
| 5 | Private by default | No account. Everything stays in your browser. | panel in Beige theme, Settings → Appearance / tab memory |

**Promo tile 440×280:** same gloss, icon + "Orion Waypoint" + tagline "Got pulled away? Pick up exactly where
you left off." (the store's own tagline, unchanged).

These files replace PR #25's `store/screenshot-*.png` and `store/promo-small-440x280.png` (same names and
sizes, so the listing packet doesn't change). If #25 has merged, this PR overwrites them; if not, the owner
submits with whichever is on `main` at the time.

## 2. Post image (Constellation)

1080×1350. Night background with a violet glow top-right and an indigo glow lower-left. Small icon + name
top-left. Across the upper half, the "busywork" tasks from the story ("Fix 212 lint warnings", "Rename log
levels", "Retry wrapper for test DB", "Upgrade lint config", "Investigate Windows timeout", "Update docs",
"Review dependency bumps") as dim, small labels scattered like faint stars. A trail of five dots, each
brighter and larger than the last (the icon's motif), leads to one bright star labelled **"The
breakthrough"**. Below the trail, the **real panel** (cropped to plan + milestone + Now card + next step),
large enough to read on a phone. Bottom: headline and subtitle, centred.

## 3. Link-preview card

1200×627, the Constellation scene re-composed for landscape: star and trail on the right, headline on the
left, no panel (too small at preview size) *(my call)*. `site/public/og.png`.

## 4. The landing page (Night, Zen Reader structure)

> **Superseded by the de-slop pass (see PR, branch `claude/orion-waypoint-deslop`):** no eyebrow pill, one amber primary per call to action with a plain "Coming soon" note, a "Works on" row of browser logos, and three panel-crop rows (plan → save → come back) in place of the six feature cards. `site/index.html` and `test/site.test.ts` are the current outline; the section below is kept as the original record.

One static page; system fonts only (a serif stack for headings, e.g. `ui-serif, Georgia, serif`, to echo the
calm Zen feel without downloading a font *(my call)*); no JavaScript required.

```
 [icon] Orion Waypoint                             [Chrome Web Store]
              ( FOR ALL CHROMIUM-BASED BROWSERS )
        From busywork back to the breakthrough.
   Orion Waypoint keeps your plan in view while you work through the
   tasks, and brings you back when you're pulled away.
        [ Add to Chrome — free ]   [ See how it works ↓ ]
        Alt+Shift+S to save your place · everything stays local
   Works on: Chrome · Edge · Brave · Opera · Vivaldi · Arc
 ┌ BEFORE ─────────────────────────┬ AFTER ──────────────────────┐
 │ "Week 6": a long dim list of     │ The plan stays on top.      │
 │ nested tasks, the plan faded     │ One task in focus, its next │
 │ at the top                       │ step beside it. (real panel)│
 └──────────────────────────────────┴─────────────────────────────┘
   Six features (icon, title, two lines each):
   Plan in sight · Save points · Welcome back · AI chats remembered ·
   Keyboard outliner · Private by default
   FAQ: Is it free? Where is my data stored? Which browsers? Will it
        slow down my browser? Does it work with AI chats?
          Keep the breakthrough in sight.   [ Add to Chrome — free ]
   Footer: Privacy · GitHub · Made by Aaron Jacob Sunil (→ aaronjacobsunil.me)
```

- **Hero image** *(my call)*: the before/after card is the visual; no separate hero image, matching Zen's
  text-first hero.
- **"See how it works"** scrolls to the before/after card.
- **Browsers:** names as text, or simple self-drawn monochrome badges; no third-party logos.
- **Feature copy** *(my proposal; owner may edit)*:
  - Plan in sight — Your breakthrough, its milestone and the task you're on, always in one view.
  - Save points — Step away, switch tasks or close the browser; your place is saved automatically.
  - Welcome back — One card shows where you were and the very next step.
  - AI chats remembered — Claude, ChatGPT and Gemini threads come back with your tabs.
  - Keyboard outliner — Break work into milestones and nested tasks without touching the mouse.
  - Private by default — No account, no servers, no tracking. It all stays in your browser.
- **FAQ answers** come from the README / PRIVACY.md (free; stored locally in the browser; the six browsers;
  idle until used; AI chat tabs are remembered as tabs, nothing is read or sent).

**Link targets:** "Privacy" → `https://github.com/4aruu/OrionHUD/blob/main/PRIVACY.md` (the URL the store
listing uses, so one policy in one place); "GitHub" → `https://github.com/4aruu/OrionHUD`; Chrome Web Store
→ the listing URL. All in one constants file. *(Owner's option, not needed now: renaming the repo.)*

**"Add to Chrome" before the listing is approved** *(my call)*: the store URL is one constant. Until it's
set, both buttons read "Coming soon to the Chrome Web Store" (disabled) with "View on GitHub" beside the
hero one. Build and test both states; deploy to the real domain in the "Coming soon" state. **The LinkedIn
post waits until the store link works.** The owner sends the listing URL once the item exists.

**Head metadata:** `<title>Orion Waypoint: from busywork back to the breakthrough</title>`, the brand
spec's one-sentence description as `meta description` / `og:description`, `og:title`, absolute `og:image`
(`og.png`, with width/height), `og:url`, `twitter:card` = `summary_large_image`, canonical URL, favicons from
`icons/`.

**Colours (Night page):** background `#0e1330` (sections may alternate with a slightly lighter `#131a3d`),
glows `#6366f1` / `#9333ea` decorative only, text `#eef0ff`, secondary `#b9bde0`, cards
`rgba(255,255,255,.05)` with a `rgba(255,255,255,.12)` border. **Primary button amber `#e8a33d` with
`#1a1408` text** *(my call: the product's "you are here" colour)*. All text ≥ 4.5:1.

**Responsive:** readable at 360 px (16 px gutter, no horizontal scroll); the before/after card stacks.

## Rendering pipeline (my calls)

- One script, `scripts/launch-assets.mjs` (`npm run site:assets`), with the dev harness running, renders the
  store images, post image and preview card at device scale factor 2 where useful (store images are exported
  at exactly 1280×800 / 440×280 as the store requires). It replaces PR #25's `scripts/store-assets.mjs` if
  that has merged (same outputs, new look); otherwise it is the only store-image script on this branch.
- Generated images are committed. CI doesn't render them; re-run the script when the UI changes.
  `site/launch/post-1080x1350.png` is committed for the owner and not deployed.
- The "before" lists and the starfield are illustration (HTML/CSS/SVG); only product UI must be real.

## Hosting and domain

- **GitHub Pages** via `.github/workflows/pages.yml`: on push to `main` touching `site/**` (and manually),
  build and deploy with the official Pages actions. The existing CI also builds the site as a separate step.
- The site has its **own Vite config** (`vite.site.config.ts`, root `site/`, output `site/dist`) and scripts
  (`site:dev`, `site:build`, `site:assets`); it is not part of `npm run build` or the extension's `dist/`.
- **Custom domain:** `site/public/CNAME` = `waypoint.aaronjacobsunil.me`.
- **Owner does once:** (1) repo Settings → Pages → Source "GitHub Actions", custom domain, then "Enforce
  HTTPS"; (2) at the DNS provider for `aaronjacobsunil.me`, a **CNAME** record `waypoint` → `4aruu.github.io`.

## Post text

Written after the page is live, in the owner's voice, opening with the chosen hook. Needs from the owner: a
real number if he has one (tasks, weeks), what the breakthrough was if shareable, and whether the link goes
in the post or the first comment. Short lines for phone reading, no rhetorical questions, one clear call to
action.

## Constraints

- No third-party requests from the page. Only links out: the Chrome Web Store, GitHub, `aaronjacobsunil.me`.
- No inline scripts. Respect reduced motion. WCAG AA contrast.
- Images show the real panel / welcome tab from the dev harness.
- No new runtime dependencies (Vite and Playwright are already dev dependencies).
- Commits follow `type(orion-waypoint): …`.

## Testing

- Unit: `?seed=launch` produces the story's data (plan, milestone, active task, next step, 4 tabs incl. 1 AI
  chat).
- Site checks (Vitest over `site/dist`): external URLs only on the allow-list; required meta tags with
  absolute `og:image`; `CNAME` content; no `<script>` without `src`; both store-button states render.
- Image checks: every generated file exists at its exact pixel size.
- Contrast: a test over the Night page text/background pairs.
- Manual: page at 360 px and desktop, keyboard focus visible; LinkedIn Post Inspector shows the preview card;
  HTTPS on the subdomain; the five store screenshots side by side look like one set.

## Left to the builder

- Exact CSS, spacing, type scale, glow placement and frosted-glass detail within the looks above.
- Panel crops per screenshot, within "the real panel, readable".
- Feature icons (simple inline SVG, self-drawn).
- Wording polish within the copy given here.
