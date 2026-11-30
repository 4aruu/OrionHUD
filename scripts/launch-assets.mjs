// Launch images, rendered around the real side panel and welcome tab from the
// dev harness: five 1280x800 Chrome Web Store screenshots and the 440x280
// promo tile (scenes in scripts/launch/scenes.mjs).
//
//   npm run harness            (in another terminal, serves http://localhost:5199)
//   npm run site:assets
//
// HARNESS_URL points at a harness on another address (default http://localhost:5199),
// e.g. HARNESS_URL=http://localhost:5201 npm run site:assets
//
// Writes store/screenshot-*.png and store/promo-small-440x280.png.

import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promoTile, storeFrame } from "./launch/scenes.mjs";

const HARNESS = harnessUrl(process.env.HARNESS_URL ?? "http://localhost:5199");
const STORE = new URL("../store/", import.meta.url);
const out = (name) => fileURLToPath(new URL(name, STORE));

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

/** Scroll the iframe's page with the mouse wheel, as a user would (negative `dy` scrolls up). */
async function wheel(page, dy) {
  const box = await page.locator("iframe").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 200);
  await page.mouse.wheel(0, dy);
}

/**
 * Render one image. `html` is the scene; `prepare` drives the real UI inside
 * its iframe the way a user would before the capture.
 */
async function shot(browser, { name, html, scheme = "dark", size = { width: 1280, height: 800 }, prepare }) {
  const context = await browser.newContext({ viewport: size, colorScheme: scheme, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    // Serve the scene from the harness origin, not about:blank: the panel in the
    // iframe needs a secure context (crypto.randomUUID) to save anything.
    const sceneUrl = `${HARNESS}/__launch-scene.html`;
    await page.route(sceneUrl, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: html }));
    await page.goto(sceneUrl, { waitUntil: "load" });
    const frame = html.includes("<iframe") ? await harnessFrame(page) : null;
    if (prepare) await prepare({ page, context, frame });
    await page.mouse.move(0, 0); // no hover states in the shot
    await page.waitForTimeout(1500); // motion settles
    await page.screenshot({ path: out(name) });
    console.log(`store/${name}`);
  } finally {
    await context.close();
  }
}

const panelUrl = (query = "?reset&seed=launch") => `${HARNESS}/${query}`;

await requireHarness();
await mkdir(STORE, { recursive: true });
const browser = await chromium.launch();
try {
  await shot(browser, {
    name: "screenshot-1-plan.png",
    html: storeFrame({
      title: "Keep the plan in sight",
      subtitle: "Your breakthrough stays pinned above the task you're on.",
      src: panelUrl(),
      variant: 1,
    }),
  });

  await shot(browser, {
    name: "screenshot-2-resume.png",
    html: storeFrame({
      title: "Come back in one click",
      subtitle: "Pulled away? Your tabs, AI chats and next step are waiting.",
      src: panelUrl(),
      variant: 2,
    }),
    // Pause the task, step away for 42 minutes, open the panel again.
    prepare: async ({ context, frame }) => {
      // The harness's fake window holds another story's tabs; keep the seed's
      // save point as the one with tabs, as tab memory switched off would.
      await frame.evaluate(() => globalThis.__orionShim.setTabsGranted(false));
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
  });

  await shot(browser, {
    name: "screenshot-3-tree.png",
    html: storeFrame({
      title: "Break it down your way",
      subtitle: "Milestones and nested tasks, all from the keyboard.",
      src: panelUrl(),
      variant: 3,
    }),
    // Show the done task, add two subtasks under the active one from the
    // keyboard (Shift+Enter, type, Enter, type, Enter, Esc), go back up to the
    // active task, click away so the tree's focus ring goes, scroll to the plan.
    prepare: async ({ page, frame }) => {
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
      await page.keyboard.press("ArrowUp");
      await page.keyboard.press("ArrowUp");
      await page.mouse.click(400, 500); // the page beside the panel
      await wheel(page, 400);
    },
  });

  await shot(browser, {
    name: "screenshot-4-welcome.png",
    html: storeFrame({
      title: "Start in a minute",
      subtitle: "Name what you're working on, save your place, done.",
      src: `${HARNESS}/welcome.html?reset`,
      variant: 4,
      wide: true,
    }),
    prepare: async ({ page, frame }) => {
      await frame.getByRole("textbox").first().fill("Write the merge function");
      await frame.getByRole("button", { name: "Start" }).click();
      await frame.getByRole("button", { name: "Turn on tab memory" }).click();
      await frame.getByPlaceholder("e.g. Tighten the tagline").fill("Handle concurrent edits");
      await frame.getByRole("button", { name: "Save without the shortcut" }).click();
      await frame.getByText("This is what you'll come back to").waitFor();
      await wheel(page, -2000); // back to the top: the steps scroll as they complete
    },
  });

  await shot(browser, {
    name: "screenshot-5-private.png",
    scheme: "light",
    html: storeFrame({
      title: "Private by default",
      subtitle: "No account. Everything stays in your browser.",
      src: panelUrl(),
      variant: 5,
      light: true,
    }),
    prepare: async ({ page, frame }) => {
      await frame.getByRole("button", { name: "All projects" }).click();
      await frame.getByRole("button", { name: "Settings" }).click();
      await frame.getByText("Light", { exact: true }).click();
      await wheel(page, -2000); // the panel keeps the plan's scroll; show Settings from the top
    },
  });

  await shot(browser, { name: "promo-small-440x280.png", html: promoTile(), size: { width: 440, height: 280 } });
} finally {
  await browser.close();
}
