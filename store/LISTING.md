# Chrome Web Store submission packet: Orion Waypoint 0.3.0

Upload `release/orion-waypoint-0.3.0.zip` (`npm run build`, then zip the contents of `dist/` so
`manifest.json` sits at the root). Images in this folder come from `npm run site:assets`
(with `npm run harness` running; set `HARNESS_URL` when the harness is on another address).

Items marked † are store rules or limits that change; check them against the dashboard on the day.

Keyword spam (Yellow Argon): the first submission was rejected for listing browser names in the
description. Keep the description, screenshots and promo tile free of lists of browsers, AI products
or other brand names, and keep the privacy policy link in the Privacy tab only.

---

## Store listing tab

**Name** (from the manifest): Orion Waypoint

**Summary** (from the manifest, 132 characters max†):
Saves your tabs, AI chats and next step whenever you get pulled away, so you pick up exactly where you left off.

**Category:** Productivity → Workflow & Planning† (Developer Tools also fits; pick one)

**Language:** English

**Description:**

```
Got pulled away? Pick up exactly where you left off.

A meeting, a Slack ping, a "quick" detour into another tab, and twenty minutes later you can't remember what you were doing. Orion Waypoint keeps your place for you.

HOW IT WORKS
• Tell it what you're working on, in one line.
• When you switch tasks, pause, step away from your computer or close the browser, it saves your place: the one next step you were about to take, the tabs you had open and the AI chats behind them.
• Come back to one card that says where you left off, with your next step on top and a button that reopens your tabs as a named tab group.
• Want to save right now? Click "Save my place", or press Alt+Shift+S on any page.

BUILT FOR WORK WITH SEVERAL AIs
• Paste a plan from any AI chat; indented lines become nested subtasks.
• Right-click selected text on any page → Orion Waypoint → "Pin as a decision", so the choices you made with an AI don't get lost in a long chat.
• "Copy summary" puts a short Markdown brief of your task on the clipboard (next step, decisions, open subtasks, links) to paste into any AI chat or coding agent.
• Alt+Shift+Q parks a side quest in an inbox without leaving what you're doing.
• Optional agent bridge: an AI coding agent on your computer can read your current task and check off its subtasks. Off by default; needs a separate local helper.

PRIVATE BY DESIGN
• No account, no sign-up.
• Everything stays in your browser on your computer. No servers, no analytics, no network requests.
• Tab memory is optional and off until you turn it on.
• Export and import your data as a JSON file any time.

Light and dark themes.
```

**Images:**

| Slot | File |
|---|---|
| Screenshot 1 (1280×800) | `screenshot-1-plan.png` (keep the plan in sight) |
| Screenshot 2 | `screenshot-2-resume.png` (come back in one click: where you left off) |
| Screenshot 3 | `screenshot-3-tree.png` (break it down: milestones and nested tasks) |
| Screenshot 4 | `screenshot-4-welcome.png` (start in a minute: first-run welcome tab) |
| Screenshot 5 | `screenshot-5-private.png` (private by default: Settings → Backup, light theme) |
| Small promo tile (440×280) | `promo-small-440x280.png` |
| Store icon (128×128) | `../icons/icon128.png` |

While the resubmission is in review, the store dashboard keeps its current screenshot set; upload this
glossy set only with the first update after approval (swapping images re-queues review).

**Official URL / Homepage:** https://github.com/4aruu/OrionWaypoint
**Support URL:** https://github.com/4aruu/OrionWaypoint/issues

---

## Privacy practices tab

**Single purpose:**

```
Saves where the user is in their work (the current task, its next step, and optionally its open tabs) when they get interrupted, and brings it back when they return.
```

**Permission justifications** (one box per permission; each names the feature that uses it):

| Permission | Justification |
|---|---|
| `storage` | Stores the user's tasks, save points and settings (theme, panel mode) locally on their computer. |
| `unlimitedStorage` | Save points accumulate over weeks of work; this stops the browser from evicting the user's locally stored tasks and save points. No data leaves the device. |
| `alarms` | Runs task timeboxes, the 5-minute idle check and the rolling snapshot used to recover the user's place after a browser crash. |
| `idle` | Saves the user's place automatically when they step away from the computer or lock the screen. |
| `sidePanel` | The extension's main interface (the task list and "where you left off" card) lives in the side panel. |
| `activeTab` | When the user presses the save or capture shortcut, shows a small input box on that one tab so they can type a next step or a side note. Never runs on any other tab. |
| `scripting` | Injects that capture box into the active tab only after the user presses the shortcut (with the activeTab grant). No content scripts run automatically. |
| `notifications` | Tells the user when a task's timebox ends, gives the optional nudge after time on a site they listed as distracting, and confirms right-click and shortcut actions taken while the panel is closed. |
| `contextMenus` | Adds "Pin as a decision" and "Send to inbox" to the right-click menu for selected text. |
| `tabGroups` | "Reopen tabs" restores a task's saved tabs as one named tab group. |
| `tabs` (optional) | Tab memory, off by default and requested only when the user turns it on: reads the URLs and titles of open tabs at the moment a save point is made, so "Reopen tabs" can bring them back. Stored locally only. |
| `nativeMessaging` (optional) | Agent bridge, off by default and requested only when the user turns it on: talks to a local helper the user installs, so their coding agent can read the current task. All local; no network. |

**Remote code:** No, I am not using remote code.

**Data usage**: tick these (the extension stores them locally; it never transmits them):

- **Web history**: tab URLs and titles in save points, only with tab memory on.
- **Website content**: text the user selects and pins (right-click → Pin as a decision / Send to inbox), with that page's address.

Leave everything else unticked: no personally identifiable info, health, financial, authentication,
personal communications, location or user activity (keystrokes, clicks) is read or stored.

**Certify all three:**
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://github.com/4aruu/OrionWaypoint/blob/main/PRIVACY.md

---

## Test instructions tab

```
No account, login or server is needed. All features work offline.
1. Install. A welcome tab opens: type a task in step 1 and press Start.
2. In step 3, type a next step and click "Save without the shortcut"; the preview card fills in.
3. Click the toolbar icon to open the side panel. Click "Save my place" on the Now card.
4. Optional tab memory: Settings → Turn on tab memory (requests the optional "tabs" permission). Save again, click Pause, then "Reopen N tabs" restores them as a tab group.
5. On any normal web page, press Alt+Shift+S (save point) or Alt+Shift+Q (side quest): a small box appears on that tab only.
6. Select text on a page, right-click → Orion Waypoint → Pin as a decision.
The optional agent bridge needs a separate local helper (see the README); everything else works without it.
```

---

## Distribution tab

- Visibility: Public. Regions: all.
- Untick "Publish automatically after review" if you want to choose the launch moment†. An approved
  build waits up to 30 days†, then goes back to draft.

## Before you submit (account)

- Developer account: one-time registration fee† (pay it yourself), 2-Step Verification on.
- Trader / non-trader declaration: an individual with no commercial activity is normally a non-trader†.
- After the first publish: Account → turn on Verified CRX Uploads.

Review time: Google says a few days to a few weeks†. Don't cancel a pending review to resubmit;
that loses your place in the queue†.
