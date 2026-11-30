// Launch images, rendered around the real side panel and welcome tab from the
// dev harness: five 1280x800 Chrome Web Store screenshots and the 440x280
// promo tile (scenes and copy in scripts/launch/scenes.mjs).
//
//   npm run harness            (in another terminal, serves http://localhost:5199)
//   npm run site:assets
//
// HARNESS_URL points at a harness on another address (default http://localhost:5199),
// e.g. HARNESS_URL=http://localhost:5201 npm run site:assets
//
// Writes store/screenshot-*.png and store/promo-small-440x280.png, all or
// nothing: images render to a temporary folder and are copied into store/
// only when every one of them succeeded.

import { chromium } from "@playwright/test";
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PROMO_FILE, STORE_SHOTS, promoTile, storeFrame } from "./launch/scenes.mjs";

const HARNESS = harnessUrl(process.env.HARNESS_URL ?? "http://localhost:5199");
const STORE = new URL("../store/", import.meta.url);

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

/** What each store screenshot loads and does in the real UI before the capture, by file name. */
const SETUP = {
  "screenshot-1-plan.png": {
    src: panelUrl(),
    // Back at work: dismiss the welcome-back line so the Now card reads as it does mid-task.
    prepare: async ({ frame }) => {
      await frame.getByRole("button", { name: "Dismiss" }).click();
      await frame.getByRole("button", { name: "Dismiss" }).waitFor({ state: "detached" });
    },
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
 * Render one image into `dir`. `html` is the scene; `framed` says it holds the
 * harness in an iframe; `prepare` drives that real UI the way a user would.
 */
async function shot(browser, dir, { name, html, framed, scheme = "dark", size = { width: 1280, height: 800 }, prepare }) {
  const context = await browser.newContext({ viewport: size, colorScheme: scheme, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    // Serve the scene from the harness origin, not about:blank: the panel in the
    // iframe needs a secure context (crypto.randomUUID) to save anything.
    const sceneUrl = `${HARNESS}/__launch-scene.html`;
    await page.route(sceneUrl, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
    await page.goto(sceneUrl, { waitUntil: "load" });
    const frame = framed ? await harnessFrame(page) : null;
    if (prepare) await prepare({ page, context, frame });
    await page.mouse.move(0, 0); // no hover states in the shot
    await page.waitForTimeout(1500); // motion settles
    await page.screenshot({ path: join(dir, name) });
    console.log(`rendered ${name}`);
  } catch (err) {
    throw new Error(`store/${name} failed: ${err instanceof Error ? err.message : err}`, { cause: err });
  } finally {
    await context.close();
  }
}

const jobs = [
  ...STORE_SHOTS.map((s) => {
    const setup = SETUP[s.file];
    if (!setup) throw new Error(`No setup for ${s.file} in launch-assets.mjs`);
    return { name: s.file, html: storeFrame({ ...s, src: setup.src }), framed: true, scheme: setup.scheme, prepare: setup.prepare };
  }),
  { name: PROMO_FILE, html: promoTile(), framed: false, size: { width: 440, height: 280 } },
];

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
    console.error("Nothing was written; store/ is unchanged.");
    process.exitCode = 1;
  } else {
    await mkdir(STORE, { recursive: true });
    for (const { name } of jobs) {
      await copyFile(join(staging, name), fileURLToPath(new URL(name, STORE)));
      console.log(`store/${name}`);
    }
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
