# Orion Waypoint implementation status

| Version | What | Verified by |
|---|---|---|
| 0.1 | IndexedDB storage, alarms, distraction guard, basic side panel | original tests |
| 0.2 | Save points, resume card, keyboard outliner, milestones, decisions, inbox, handoff brief, AI-aware tab memory, crash recovery, backup; atomic cross-context storage; security hardening | `npm test` (11+ files), `npm run build`, dev-harness QA in a real browser; README manual checklist for in-Chrome checks |
| 0.2 (brand) | Renamed to Orion Waypoint; frosted Way Back icon set with render/check pipeline; manifest identity, README, PRIVACY | `npm test` (incl. icon check), `npm run build`, dev-harness check |
| 0.3 (first run) | Welcome tab on fresh install (four skippable steps beside a live preview of the resume card, Open the panel, backup import); beige light theme with Settings → Appearance (System / Light / Dark) for the panel, welcome tab and capture box; Settings → Show welcome again | `npm test` (incl. tokens, palette contrast, welcome steps/actions, install, theme-boot script), `npm run typecheck`, `npm run build`; dev harness in Chromium with dark and light system themes: welcome steps 1–3 done keyboard-only (Tab/Shift+Tab, Enter, Space; step 4 has no control in the harness) with the `--focus` ring or border on every stop, the welcome page at 600px wide (one column, no horizontal scroll, every stop reachable), Settings → Appearance changed with the arrow keys with a visible ring, and the classic theme script setting a Light/Dark override before any module runs |
| 0.3 (easy start) | Empty panel starts a task from one line (full form behind "Plan something bigger"); **Save my place** on the Now card with the real shortcut beside it; plain words (project, Copy summary, Distracting sites); the card no longer repeats a one-line project's name | `npm test`, `npm run typecheck`, `npm run test:e2e` (new: one-line start, Save my place), dev harness at 400px in dark and light |
| 0.3 (agent bridge) | Optional local MCP helper (`bridge/`, native messaging) so Claude Code, Cursor or any MCP client can read the current task's brief, add and check off its subtasks, and log decisions | `npm test` (incl. `bridge/test`), `npm run typecheck` (incl. `-p bridge`), `npm run build` (builds `bridge/dist/orion-bridge.mjs`) |
| Landing page | Static page for waypoint.aaronjacobsunil.me (`site/`, built to `site/dist`), deployed by `.github/workflows/pages.yml` on pushes to `main` that touch the site | `npm test` (template and built-site checks), `npm run site:build`, `npm run site:check`; owner steps below |

Design: `docs/superpowers/specs/2026-11-23-save-points-design.md`
Plan: `docs/superpowers/plans/2026-11-23-save-points.md`
Brand design: `docs/superpowers/specs/2026-11-24-orion-waypoint-brand-design.md`
Brand plan: `docs/superpowers/plans/2026-11-24-orion-waypoint-brand.md`
First-run design: `docs/superpowers/specs/2026-11-27-orion-waypoint-first-run-design.md`
First-run plan: `docs/superpowers/plans/2026-11-27-orion-waypoint-first-run.md`
Easy-start design: `docs/superpowers/specs/2026-11-30-orion-waypoint-easy-start-design.md`
Research: `docs/research/2026-11-23-competitive-landscape.md`

## Not yet verified in real Chrome

These depend on Chrome itself and can't run in Node or the dev harness; see the README QA checklist:

- `Alt+Shift+S` / `Alt+Shift+Q` capture box injection and its fallback on `chrome://` pages.
- `chrome.idle` auto save points, startup recovery, and the ↩ badge.
- Context menu Orion Waypoint › "Pin as a decision" saves the selection under Decisions.
- Tab-group restore.
- Frosted icon in dark and light toolbars and on `chrome://extensions`.
- Toolbar hover title "Orion Waypoint".
- Right-click shows the "Orion Waypoint" submenu with "Pin as a decision" / "Send to inbox".
- Capture box in a narrow window (brand on one line).
- Notification shows the full-size icon.
- An exported backup is named `orion-waypoint-backup-YYYY-MM-DD.json`, and a v0.2 backup imports.
- Per browser (see README "Supported browsers"): install from `dist/`, then check the toolbar click, `Alt+Shift+O`, and right-click icon → Open in its own window.
  - Chrome, Edge, Brave, Opera: the click opens the side panel, and not also a window.
  - Arc: the click opens one window at the right edge; Reopen tabs lands in the browser window, not the Orion window.
  - Vivaldi: note whether the side panel opens; the window must always work.
  - Every browser: Settings → Change shortcuts opens that browser's shortcut page; the tab-memory prompt wording matches what the browser shows.
  - Window mode: a time's-up notification does not claim you drifted just because the Orion window had focus.
- First run (0.3):
  - A fresh install opens the welcome tab once; reloading or updating the extension (and a browser update) does not.
  - On the welcome tab, `Alt+Shift+S` records a save point and the preview card fills in; a typed next step shows on the card as the next step.
  - The pin step ticks itself when you pin the icon (and un-ticks when you unpin), where the browser reports pin state.
  - Open the panel opens the side panel in panel mode, and the panel window in Arc (window mode).
  - No theme flash when opening the panel with Settings → Appearance → Light while the system is dark (and Dark under a light system).
  - `Alt+Shift+S` on the welcome tab shows no "Add a next step" notification (the page attaches the typed step), which relies on `tab.url` being visible for the extension's own page without the `tabs` permission.
  - Settings → Show welcome again focuses the welcome tab when one is already open, and opens one otherwise.
  - Footer "Import a backup" on the welcome tab: step 1 flips to "Pick up where you were" with the imported tasks.
  - Open the panel in Opera and Vivaldi window mode opens (or focuses) the panel window.
  - The capture box is beige on a white site under the Light theme (or a light system theme).

## Next

1. Chrome Web Store submission (privacy policy ready; first-run welcome tab in place).
2. Optional on-device thread summaries (Chrome Summarizer API) behind a capability check.

## Landing page

Owner steps to take the page live (the repo and DNS settings are yours to change):

1. GitHub → Settings → Pages → Source: GitHub Actions. Do this before merging this branch; if the merge's Pages run failed, open Actions → Pages → Run workflow. After the first deploy, set Custom domain to `waypoint.aaronjacobsunil.me`, then tick Enforce HTTPS once it is offered. For Actions deployments the `CNAME` file in the build is ignored: this Custom domain field is what sets the domain. Optional but recommended: verify `aaronjacobsunil.me` under your account's Settings → Pages → Verified domains, so no other repository can take over a subdomain of it.
2. At the DNS provider for `aaronjacobsunil.me`: add a CNAME, name `waypoint`, value `4aruu.github.io`. In Namecheap: Domain List → aaronjacobsunil.me → Advanced DNS → Add new record: Type CNAME, Host `waypoint`, Value `4aruu.github.io.`, TTL Automatic.
3. When the store item exists, send the listing URL; set `LINKS.store` in `site/links.ts` and push. Paste the listing URL without a query string (no `?hl=en`): `storeButton` accepts only `https://chromewebstore.google.com/detail/<slug>/<id>`, and the site build fails loudly on anything else.
4. Check the preview with LinkedIn Post Inspector before posting.
