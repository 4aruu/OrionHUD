// Launch images, rendered around the real side panel and welcome tab from the
// dev harness: five 1280x800 Chrome Web Store screenshots, the 440x280 promo
// tile, the 1080x1350 LinkedIn post, the 1200x627 link-preview card and the
// landing page's panel crops (scenes and copy in scripts/launch/scenes.mjs).
//
//   npm run harness            (in another terminal, serves http://localhost:5199)
//   npm run site:assets
//
// HARNESS_URL points at a harness on another address (default http://localhost:5199),
// e.g. HARNESS_URL=http://localhost:5201 npm run site:assets
//
// Writes store/screenshot-*.png, store/promo-small-440x280.png,
// site/launch/post-1080x1350.png, site/public/og.png and the landing page's
// panel crops (site/public/panel-*.png), all or nothing: images render to a temporary
// folder and are put in place (copied beside their destinations as .new, then
// renamed over them) only when every one of them succeeded. The harness must
// be this checkout's: its dev files are compared with the ones on disk.

import { chromium } from "@playwright/test";
import { copyFile, mkdir, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { servesThisCheckout } from "./launch/harness.mjs";
import { POST_LAYOUT, PROMO_FILE, THIRD_PARTY_BRANDS, STORE_SHOTS, ogCard, panelOnly, postScene, promoTile, storeFrame } from "./launch/scenes.mjs";

const HARNESS = harnessUrl(process.env.HARNESS_URL ?? "http://localhost:5199");
const ROOT = new URL("../", import.meta.url);
/**
 * "Now" in every shot, frozen: the seed dates everything from it, so the Now
 * card's countdown reads the same on every run (28:00 left) and re-renders are
 * byte-stable. Timers and animation still run. An explicit UTC instant, shown
 * in UTC with en-US formatting (see shot()), so every machine renders 14:30.
 */
const CLOCK = Date.parse("2026-11-30T14:30:00Z");

/** The harness origin, from HARNESS_URL: an http(s) URL, without a trailing slash. */
function harnessUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    url = null;
  }
  if (!url || (url.protocol !== "http:" && url.protocol !== "https:")) {
    console.error(`HARNESS_URL must be an http(s) URL, got "${raw}".`);
    process.exit(1);
  }
  return url.href.replace(/\/$/, "");
}

/** Dev files the harness must serve exactly as they are on disk here (dev/ is its Vite root). */
const HARNESS_FINGERPRINT = ["seedLaunch.ts", "chromeShim.ts"];

/**
 * The dev harness must be up, and be this checkout's (another worktree's
 * harness on the same port would render its own code), before anything is written.
 */
async function requireHarness() {
  let up = false;
  try {
    up = (await fetch(`${HARNESS}/`, { signal: AbortSignal.timeout(5000) })).ok;
  } catch {
    // not up
  }
  if (!up) {
    console.error("Start the dev harness first: npm run harness");
    process.exit(1);
  }
  for (const name of HARNESS_FINGERPRINT) {
    const local = await readFile(new URL(`dev/${name}`, ROOT), "utf8");
    let served = "";
    try {
      const res = await fetch(`${HARNESS}/${name}?raw`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) served = await res.text();
    } catch {
      // treated as a mismatch
    }
    if (!servesThisCheckout(served, local)) {
      console.error(`HARNESS_URL serves a different checkout: its dev/${name} differs from ${fileURLToPath(new URL(`dev/${name}`, ROOT))}.`);
      console.error("Start this checkout's harness (npm run harness, or vite --config vite.harness.config.ts --port <port>) and point HARNESS_URL at it.");
      process.exit(1);
    }
  }
}

const panelUrl = (query = "?reset&seed=launch") => `${HARNESS}/${query}`;
/** The store screenshots' panel: the launch story with no third-party product names (?nobrands). */
const STORE_QUERY = "?reset&seed=launch&nobrands";

/**
 * Third-party names in the visible text of `frame` (text scrolled or clipped
 * out of its viewport doesn't count). A store image must show none.
 */
async function visibleBrands(frame) {
  return frame.evaluate((brands) => {
    const patterns = brands.map((b) => [b, new RegExp(`(^|[^\\w])${b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w])`)]);
    const found = new Set();
    const range = document.createRange();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      if (!text.trim()) continue;
      range.selectNodeContents(node);
      const shown = [...range.getClientRects()].some((r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth);
      if (shown) for (const [b, re] of patterns) if (re.test(text)) found.add(b);
    }
    return [...found];
  }, THIRD_PARTY_BRANDS);
}

/** The harness page draws its own side borders around the panel (dev/index.html); the extension doesn't. */
async function stripHarnessBorder(frame) {
  await frame.addStyleTag({ content: "body { border: 0 !important; }" });
}

/** The iframe's harness page, once React has rendered into it. */
async function harnessFrame(page) {
  const handle = await page.waitForSelector("iframe");
  const frame = await handle.contentFrame();
  await frame.waitForSelector("#root > *");
  await stripHarnessBorder(frame);
  return frame;
}

/**
 * Wait until the iframe's page stops changing height (rows growing in or
 * folding away) and stops scrolling itself, so our scroll is neither clamped
 * by a page still resizing nor overtaken by a smooth scroll still running.
 */
async function settleLayout(frame) {
  let last = "";
  for (let i = 0, same = 0; same < 3; i++) {
    if (i === 50) throw new Error("the panel's layout never settled");
    await frame.waitForTimeout(100);
    const now = await frame.evaluate(() => `${document.documentElement.scrollHeight}:${scrollY}`);
    same = now === last ? same + 1 : 0;
    last = now;
  }
}

/**
 * Scroll the iframe's page to `top` (CSS px from its top) at once, and wait
 * two frames for layout. Instant rather than a smooth wheel scroll, so every
 * run lands on the same pixel.
 */
async function scrollPanelTo(frame, top) {
  await settleLayout(frame);
  await frame.evaluate(
    (y) =>
      new Promise((done) => {
        window.scrollTo({ top: y, behavior: "instant" });
        requestAnimationFrame(() => requestAnimationFrame(done));
      }),
    Math.round(top)
  );
}

/** Where `locator`'s element sits in the iframe's page, from the page's top (not the viewport's). */
const pageTop = (locator, edge = "top") => locator.evaluate((el, e) => el.getBoundingClientRect()[e] + scrollY, edge);

/** Take keyboard focus out of the panel, so no focus ring shows in the shot. */
async function blurPanel(frame) {
  await frame.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
}

/** Back at work: dismiss the welcome-back line so the Now card reads as it does mid-task. */
async function dismissWelcomeBack(frame) {
  await frame.getByRole("button", { name: "Dismiss" }).click();
  await frame.getByRole("button", { name: "Dismiss" }).waitFor({ state: "detached" });
}

/**
 * Height of the panel's top: the plan, the milestone, the Now card and the
 * next step (spec §2), cut where the row after the next-step field (the
 * Now card's buttons) begins.
 */
async function panelCrop(frame) {
  // Clicking in a panel that is clipped by its card scrolls it to bring the
  // target into view; the crop starts at the panel's top.
  await scrollPanelTo(frame, 0);
  const crop = await frame.locator(".next-step").evaluate((el) => {
    const after = el.nextElementSibling;
    if (!after) throw new Error("nothing follows the next-step field in the Now card");
    return Math.floor(after.getBoundingClientRect().top);
  });
  // postScene leaves room for this much panel above the headline.
  const { panelMax } = POST_LAYOUT;
  if (crop > panelMax) throw new Error(`the panel's top (plan to next step) is now ${crop} px tall; postScene has room for ${panelMax}`);
  return crop;
}

/**
 * Pause the task, step away for 42 minutes, open the panel again: the
 * "Where you left off" card. `query` is the reopened panel's (?nobrands for the store).
 */
async function stepAwayAndBack(context, frame, query) {
  await frame.getByRole("button", { name: "Pause", exact: true }).click();
  await frame.getByLabel("Next step for the task you're leaving").fill("Handle concurrent edits");
  await frame.getByRole("button", { name: "Save & pause" }).click();
  await frame.getByText("Where you left off").waitFor();
  await context.clock.setFixedTime(CLOCK + 42 * 60_000);
  await frame.goto(panelUrl(query));
  await frame.waitForSelector("#root > *");
  await stripHarnessBorder(frame);
  // Nothing is active, so the panel opens on the project list.
  await frame.getByRole("button", { name: /^Real-time sync engine/ }).click();
  await frame.getByText("Where you left off").waitFor();
}

/**
 * Show the done task; from the keyboard, add two subtasks under the active
 * one (Shift+Enter, type, Enter, type, Enter, Esc) and fold "Sync protocol"
 * (↓ to it, ←); go back up to the active task and let go of the keyboard (no
 * focus ring).
 */
async function breakItDown(page, frame) {
  /** Arrow up or down until the row named `name` has the keyboard cursor. */
  const moveTo = async (name, key) => {
    const row = frame.getByRole("treeitem", { name, selected: true });
    for (let i = 0; i < 8 && (await row.count()) === 0; i++) await page.keyboard.press(key);
    await row.waitFor();
  };
  await frame.getByRole("button", { name: "Show 1 done in Conflict resolution" }).click();
  await frame.getByRole("tree").focus();
  await page.keyboard.press("Shift+Enter");
  for (const title of ["Handle concurrent edits", "Tombstones for deletes"]) {
    const input = frame.getByLabel("New task title");
    await input.pressSequentially(title);
    await input.press("Enter");
    await frame.getByRole("treeitem", { name: title }).waitFor();
  }
  await page.keyboard.press("Escape");
  await frame.getByLabel("New task title").waitFor({ state: "detached" });
  await moveTo("Sync protocol", "ArrowDown");
  await page.keyboard.press("ArrowLeft");
  await frame.getByRole("treeitem", { name: "Sync protocol", expanded: false }).waitFor();
  await moveTo("Write the merge function", "ArrowUp");
  await blurPanel(frame);
  await settleLayout(frame);
}

/** A clip of the panel (400 px wide) from its top to the bottom of the task card: Now, or Where you left off. */
async function toCardBottom(frame) {
  await scrollPanelTo(frame, 0);
  const bottom = await frame.locator("section.now").evaluate((el) => el.getBoundingClientRect().bottom);
  return { clip: { x: 0, y: 0, width: 400, height: Math.ceil(bottom) } };
}

/** What each store screenshot loads and does in the real UI before the capture, by file name. */
const SETUP = {
  "screenshot-1-plan.png": {
    src: panelUrl(STORE_QUERY),
    prepare: async ({ frame }) => dismissWelcomeBack(frame),
  },
  "screenshot-2-resume.png": {
    // ?notabs: tab memory off, so the pause doesn't save the harness's fake
    // window (another story's tabs); the seed's save point keeps its 4 tabs.
    src: panelUrl(`${STORE_QUERY}&notabs`),
    prepare: async ({ context, frame }) => stepAwayAndBack(context, frame, "?nobrands"),
  },
  "screenshot-3-tree.png": {
    src: panelUrl(STORE_QUERY),
    // The keyboard edits, then scroll the whole plan into view, its heading just below the bar.
    prepare: async ({ page, frame }) => {
      await breakItDown(page, frame);
      await scrollPanelTo(frame, (await pageTop(frame.getByRole("heading", { name: "Plan" }))) - 14);
    },
  },
  "screenshot-4-welcome.png": {
    src: `${HARNESS}/welcome.html?reset&nobrands`,
    prepare: async ({ frame }) => {
      await frame.getByRole("textbox").first().fill("Write the merge function");
      await frame.getByRole("button", { name: "Start" }).click();
      await frame.getByRole("button", { name: "Turn on tab memory" }).click();
      await frame.getByPlaceholder("e.g. Tighten the tagline").fill("Handle concurrent edits");
      await frame.getByRole("button", { name: "Save without the shortcut" }).click();
      await frame.getByText("This is what you'll come back to").waitFor();
      // Scroll so the page's logo (top) and step 4 (bottom) both show whole,
      // with the spare room split evenly between the two edges.
      await settleLayout(frame); // the steps scroll as they complete
      const top = await pageTop(frame.locator("img").first());
      const bottom = await pageTop(frame.getByText("Click the puzzle piece"), "bottom");
      const viewport = await frame.evaluate(() => innerHeight);
      const spare = viewport - (bottom - top);
      if (spare < 0) throw new Error("the welcome page no longer fits the window from its logo to step 4");
      await scrollPanelTo(frame, top - spare / 2);
    },
  },
  "screenshot-5-private.png": {
    src: panelUrl(STORE_QUERY),
    // Settings in the light (Beige) theme (STORE_SHOTS marks the shot light; the
    // panel follows the system setting), scrolled so the Shortcuts card sits
    // just below the window bar: the Backup card ("Everything lives in this
    // browser…") makes the privacy claim, and the Agent bridge card, whose copy
    // names third-party agents, is above the viewport. The window runs off the
    // sheet like the others.
    prepare: async ({ frame }) => {
      await frame.getByRole("button", { name: "All projects" }).click();
      await frame.getByRole("button", { name: "Settings" }).click();
      const shortcuts = frame.getByRole("heading", { name: "Shortcuts" });
      await shortcuts.waitFor();
      await blurPanel(frame);
      const card = shortcuts.locator("xpath=..");
      await scrollPanelTo(frame, (await pageTop(card)) - 12);
      const top = await card.evaluate((el) => el.getBoundingClientRect().top);
      if (Math.abs(top - 12) > 1) throw new Error(`the Shortcuts card sits ${top} px below the window bar, not 12 (Settings too short to scroll there?)`);
    },
  },
};

/**
 * Render one image into `dir`, named after its destination `out`. `html` is
 * the scene; `framed` says it holds the harness in an iframe; `prepare` drives
 * that real UI the way a user would and may return a `clip` rectangle (CSS px)
 * to capture instead of the whole viewport. `scale` is the device scale factor.
 * `store` images (listing metadata) fail if any third-party name is visible.
 *
 * Reduced motion: the panel's springs land on their end state at once instead
 * of settling asymptotically, so lines don't differ by a sub-pixel between runs.
 */
async function shot(browser, dir, { out, html, framed, store = false, scheme = "dark", size = { width: 1280, height: 800 }, scale = 1, prepare }) {
  const context = await browser.newContext({
    viewport: size,
    colorScheme: scheme,
    deviceScaleFactor: scale,
    reducedMotion: "reduce",
    // Same text on every machine: dates and times format alike wherever this runs.
    locale: "en-US",
    timezoneId: "UTC",
  });
  try {
    await context.clock.setFixedTime(CLOCK);
    const page = await context.newPage();
    // Serve the scene from the harness origin, not about:blank: the panel in the
    // iframe needs a secure context (crypto.randomUUID) to save anything.
    const sceneUrl = `${HARNESS}/__launch-scene.html`;
    await page.route(sceneUrl, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
    await page.goto(sceneUrl, { waitUntil: "load" });
    const frame = framed ? await harnessFrame(page) : null;
    const { clip } = (prepare && (await prepare({ page, context, frame }))) || {};
    await page.mouse.move(0, 0); // no hover states in the shot
    await page.waitForTimeout(1500); // motion settles
    if (store) {
      const brands = [...new Set([...(await visibleBrands(page.mainFrame())), ...(frame ? await visibleBrands(frame) : [])])];
      if (brands.length) throw new Error(`shows third-party names: ${brands.join(", ")}`);
    }
    await page.screenshot({ path: join(dir, basename(out)), clip });
    console.log(`rendered ${out}`);
  } catch (err) {
    throw new Error(`${out} failed: ${err instanceof Error ? err.message : err}`, { cause: err });
  } finally {
    await context.close();
  }
}

const jobs = [
  ...STORE_SHOTS.map((s) => {
    const setup = SETUP[s.file];
    if (!setup) throw new Error(`No setup for ${s.file} in launch-assets.mjs`);
    return { out: `store/${s.file}`, html: storeFrame({ ...s, src: setup.src }), framed: true, store: true, scheme: s.light ? "light" : "dark", prepare: setup.prepare };
  }),
  { out: `store/${PROMO_FILE}`, html: promoTile(), framed: false, store: true, size: { width: 440, height: 280 } },
  {
    // The LinkedIn post, laid out at 540x675 and rendered at 2x; the panel card is cut at the measured crop.
    out: "site/launch/post-1080x1350.png",
    html: postScene({ src: panelUrl() }),
    framed: true,
    size: { width: POST_LAYOUT.width, height: POST_LAYOUT.height },
    scale: 2,
    prepare: async ({ page, frame }) => {
      await dismissWelcomeBack(frame);
      await blurPanel(frame);
      const crop = await panelCrop(frame);
      const gap = await page.evaluate((h) => {
        document.body.style.setProperty("--crop", `${h}px`);
        return document.querySelector(".copy").getBoundingClientRect().top - document.querySelector(".panel").getBoundingClientRect().bottom;
      }, crop);
      if (gap < 16) throw new Error(`the post's panel card comes within ${gap} px of the headline`);
    },
  },
  { out: "site/public/og.png", html: ogCard(), framed: false, size: { width: 1200, height: 627 } },
  {
    // The landing page's "after" image: the same crop of the real panel, at 2x.
    out: "site/public/panel-after.png",
    html: panelOnly({ src: panelUrl() }),
    framed: true,
    size: { width: 400, height: 700 },
    scale: 2,
    prepare: async ({ frame }) => {
      await dismissWelcomeBack(frame);
      await blurPanel(frame);
      return { clip: { x: 0, y: 0, width: 400, height: await panelCrop(frame) } };
    },
  },
  // The landing page's three rows, at 2x on the dark panel, in story order: plan the work,
  // save your place when you're pulled away, come back 42 minutes later. The website isn't
  // store metadata, so these use the branded story (the AI chat is a Claude thread).
  {
    // Row 1: the plan after screenshot 3's keyboard edits, from its heading to the last milestone.
    out: "site/public/panel-tree.png",
    html: panelOnly({ src: panelUrl() }),
    framed: true,
    size: { width: 400, height: 700 },
    scale: 2,
    prepare: async ({ page, frame }) => {
      await breakItDown(page, frame);
      // Scroll as far toward the plan as the page allows (it may stop short), then measure in the window.
      await scrollPanelTo(frame, (await pageTop(frame.locator(".plan-head"))) - 16);
      const top = Math.floor((await frame.locator(".plan-head").evaluate((el) => el.getBoundingClientRect().top)) - 16);
      const bottom = Math.ceil((await frame.locator(".group").last().evaluate((el) => el.getBoundingClientRect().bottom)) + 16);
      if (top < 0 || bottom > 700) throw new Error(`the plan spans ${top}–${bottom} px of the 700 px window`);
      return { clip: { x: 0, y: top, width: 400, height: bottom - top } };
    },
  },
  {
    // Row 2: the save moment. Pause, and the panel asks for the next step (typed, not yet saved),
    // in place of the Now card; cut under the prompt.
    out: "site/public/panel-save.png",
    html: panelOnly({ src: panelUrl() }),
    framed: true,
    size: { width: 400, height: 700 },
    scale: 2,
    prepare: async ({ frame }) => {
      await dismissWelcomeBack(frame);
      await frame.getByRole("button", { name: "Pause", exact: true }).click();
      await frame.getByLabel("Next step for the task you're leaving").fill("Handle concurrent edits");
      await scrollPanelTo(frame, 0);
      const bottom = await frame.locator(".switch-prompt").evaluate((el) => el.parentElement.getBoundingClientRect().bottom);
      return { clip: { x: 0, y: 0, width: 400, height: Math.ceil(bottom) } };
    },
  },
  {
    // Row 3: back after 42 minutes, the "Where you left off" card with Resume task and Reopen tabs.
    out: "site/public/panel-resume.png",
    html: panelOnly({ src: panelUrl("?reset&seed=launch&notabs") }),
    framed: true,
    size: { width: 400, height: 700 },
    scale: 2,
    prepare: async ({ context, frame }) => {
      await stepAwayAndBack(context, frame, "");
      await blurPanel(frame);
      return toCardBottom(frame);
    },
  },
];
if (new Set(jobs.map((j) => basename(j.out))).size !== jobs.length) throw new Error("launch-assets.mjs: two outputs share a file name");

await requireHarness();
const staging = await mkdtemp(join(tmpdir(), "orion-launch-assets-"));
let failure = null;
let browser = null;
try {
  browser = await chromium.launch();
  for (const job of jobs) await shot(browser, staging, job);
} catch (err) {
  failure = err;
} finally {
  await browser?.close();
}
try {
  if (failure) {
    console.error(failure.message);
    console.error("Nothing was written; store/ and site/ are unchanged.");
    process.exitCode = 1;
  } else {
    // Two phases, so a failed copy (disk full, a locked file) leaves every
    // output as it was: copy each image next to its destination as .new, then
    // rename them all into place (a rename is a cheap metadata change). On any
    // failure the .new files still lying around are removed.
    const dests = jobs.map(({ out }) => ({ out, dest: fileURLToPath(new URL(out, ROOT)) }));
    let placed = 0;
    try {
      for (const { out, dest } of dests) {
        await mkdir(dirname(dest), { recursive: true });
        await copyFile(join(staging, basename(out)), `${dest}.new`);
      }
      for (const { out, dest } of dests) {
        await rename(`${dest}.new`, dest);
        placed++;
        console.log(out);
      }
    } catch (err) {
      await Promise.all(dests.map(({ dest }) => rm(`${dest}.new`, { force: true })));
      console.error(`Putting the images in place failed: ${err instanceof Error ? err.message : err}`);
      console.error(placed === 0 ? "Nothing was written; store/ and site/ are unchanged." : `Only the first ${placed} of ${dests.length} images were replaced; run it again.`);
      process.exitCode = 1;
    }
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
