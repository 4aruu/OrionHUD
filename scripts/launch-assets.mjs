// Launch images, rendered around the real side panel and welcome tab from the
// dev harness: five 1280x800 Chrome Web Store screenshots, the 440x280 promo
// tile, the 1080x1350 LinkedIn post, the 1200x627 link-preview card and the
// landing page's panel crop (scenes and copy in scripts/launch/scenes.mjs).
//
//   npm run harness            (in another terminal, serves http://localhost:5199)
//   npm run site:assets
//
// HARNESS_URL points at a harness on another address (default http://localhost:5199),
// e.g. HARNESS_URL=http://localhost:5201 npm run site:assets
//
// Writes store/screenshot-*.png, store/promo-small-440x280.png,
// site/launch/post-1080x1350.png, site/public/og.png and
// site/public/panel-after.png, all or nothing: images render to a temporary
// folder and are copied into place only when every one of them succeeded.

import { chromium } from "@playwright/test";
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { POST_PANEL_MAX, PROMO_FILE, STORE_SHOTS, ogCard, panelOnly, postScene, promoTile, storeFrame } from "./launch/scenes.mjs";

const HARNESS = harnessUrl(process.env.HARNESS_URL ?? "http://localhost:5199");
const ROOT = new URL("../", import.meta.url);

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

/** The dev harness must be up before anything is written. */
async function requireHarness() {
  try {
    const res = await fetch(`${HARNESS}/`, { signal: AbortSignal.timeout(5000) });
    if (res.ok) return;
  } catch {
    // fall through
  }
  console.error("Start the dev harness first: npm run harness");
  process.exit(1);
}

const panelUrl = (query = "?reset&seed=launch") => `${HARNESS}/${query}`;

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
 * Scroll the iframe's page with the mouse wheel, as a user would (negative `dy`
 * scrolls up), and wait until the (smooth) scroll has come to rest.
 */
async function wheel(page, frame, dy) {
  const box = await page.locator("iframe").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await page.mouse.wheel(0, dy);
  let last = NaN;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(100);
    const y = await frame.evaluate(() => scrollY);
    if (y === last) return;
    last = y;
  }
}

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
  await frame.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const crop = await frame.locator(".next-step").evaluate((el) => {
    const after = el.nextElementSibling;
    if (!after) throw new Error("nothing follows the next-step field in the Now card");
    return Math.floor(after.getBoundingClientRect().top);
  });
  // postScene leaves room for this much panel above the headline.
  if (crop > POST_PANEL_MAX) throw new Error(`the panel's top (plan to next step) is now ${crop} px tall; postScene has room for ${POST_PANEL_MAX}`);
  return crop;
}

/** What each store screenshot loads and does in the real UI before the capture, by file name. */
const SETUP = {
  "screenshot-1-plan.png": {
    src: panelUrl(),
    prepare: async ({ frame }) => dismissWelcomeBack(frame),
  },
  "screenshot-2-resume.png": {
    // ?notabs: tab memory off, so the pause doesn't save the harness's fake
    // window (another story's tabs); the seed's save point keeps its 4 tabs.
    src: panelUrl("?reset&seed=launch&notabs"),
    // Pause the task, step away for 42 minutes, open the panel again.
    prepare: async ({ context, frame }) => {
      await frame.getByRole("button", { name: "Pause", exact: true }).click();
      await frame.getByLabel("Next step for the task you're leaving").fill("Handle concurrent edits");
      await frame.getByRole("button", { name: "Save & pause" }).click();
      await frame.getByText("Where you left off").waitFor();
      await context.clock.setFixedTime(Date.now() + 42 * 60_000);
      await frame.goto(panelUrl(""));
      await frame.waitForSelector("#root > *");
      await stripHarnessBorder(frame);
      // Nothing is active, so the panel opens on the project list.
      await frame.getByRole("button", { name: /^Real-time sync engine/ }).click();
      await frame.getByText("Where you left off").waitFor();
    },
  },
  "screenshot-3-tree.png": {
    src: panelUrl(),
    // Show the done task; from the keyboard, add two subtasks under the active
    // one (Shift+Enter, type, Enter, type, Enter, Esc) and fold "Sync protocol"
    // (↓ to it, ←); go back up to the active task, let go of the keyboard (no
    // focus ring) and scroll the whole plan into view, its heading just below the bar.
    prepare: async ({ page, frame }) => {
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
      const plan = await frame.getByRole("heading", { name: "Plan" }).evaluate((el) => el.getBoundingClientRect().top);
      await wheel(page, frame, plan - 14);
    },
  },
  "screenshot-4-welcome.png": {
    src: `${HARNESS}/welcome.html?reset`,
    prepare: async ({ page, frame }) => {
      await frame.getByRole("textbox").first().fill("Write the merge function");
      await frame.getByRole("button", { name: "Start" }).click();
      await frame.getByRole("button", { name: "Turn on tab memory" }).click();
      await frame.getByPlaceholder("e.g. Tighten the tagline").fill("Handle concurrent edits");
      await frame.getByRole("button", { name: "Save without the shortcut" }).click();
      await frame.getByText("This is what you'll come back to").waitFor();
      await wheel(page, frame, -2000); // back to the top: the steps scroll as they complete
      // Then down so the page's logo (top) and step 4 (bottom) both show whole,
      // with the spare room split evenly between the two edges.
      const top = await frame.locator("img").first().evaluate((el) => el.getBoundingClientRect().top);
      const bottom = await frame.getByText("Click the puzzle piece").evaluate((el) => el.getBoundingClientRect().bottom);
      const viewport = await frame.evaluate(() => innerHeight);
      const spare = viewport - (bottom - top);
      if (spare < 0) throw new Error("the welcome page no longer fits the window from its logo to step 4");
      await wheel(page, frame, Math.round(top - spare / 2));
    },
  },
  "screenshot-5-private.png": {
    src: panelUrl(),
    scheme: "light",
    prepare: async ({ page, frame }) => {
      await frame.getByRole("button", { name: "All projects" }).click();
      await frame.getByRole("button", { name: "Settings" }).click();
      const light = frame.getByRole("group", { name: "Appearance" }).getByRole("radio", { name: "Light" });
      await light.check();
      await blurPanel(frame);
      await wheel(page, frame, -2000); // the panel keeps the plan's scroll; show Settings from the top
    },
  },
};

/**
 * Render one image into `dir`, named after its destination `out`. `html` is
 * the scene; `framed` says it holds the harness in an iframe; `prepare` drives
 * that real UI the way a user would and may return a `clip` rectangle (CSS px)
 * to capture instead of the whole viewport. `scale` is the device scale factor.
 */
async function shot(browser, dir, { out, html, framed, scheme = "dark", size = { width: 1280, height: 800 }, scale = 1, prepare }) {
  const context = await browser.newContext({ viewport: size, colorScheme: scheme, deviceScaleFactor: scale });
  try {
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
    return { out: `store/${s.file}`, html: storeFrame({ ...s, src: setup.src }), framed: true, scheme: setup.scheme, prepare: setup.prepare };
  }),
  { out: `store/${PROMO_FILE}`, html: promoTile(), framed: false, size: { width: 440, height: 280 } },
  {
    // The LinkedIn post, laid out at 540x675 and rendered at 2x; the panel card is cut at the measured crop.
    out: "site/launch/post-1080x1350.png",
    html: postScene({ src: panelUrl() }),
    framed: true,
    size: { width: 540, height: 675 },
    scale: 2,
    prepare: async ({ page, frame }) => {
      await dismissWelcomeBack(frame);
      await blurPanel(frame);
      const crop = await panelCrop(frame);
      await page.evaluate((h) => document.body.style.setProperty("--crop", `${h}px`), crop);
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
];
if (new Set(jobs.map((j) => basename(j.out))).size !== jobs.length) throw new Error("launch-assets.mjs: two outputs share a file name");

await requireHarness();
const staging = await mkdtemp(join(tmpdir(), "orion-launch-assets-"));
let failure = null;
const browser = await chromium.launch();
try {
  for (const job of jobs) await shot(browser, staging, job);
} catch (err) {
  failure = err;
} finally {
  await browser.close();
}
try {
  if (failure) {
    console.error(failure.message);
    console.error("Nothing was written; store/ and site/ are unchanged.");
    process.exitCode = 1;
  } else {
    for (const { out } of jobs) {
      const dest = fileURLToPath(new URL(out, ROOT));
      await mkdir(dirname(dest), { recursive: true });
      await copyFile(join(staging, basename(out)), dest);
      console.log(out);
    }
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
