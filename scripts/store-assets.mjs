// Chrome Web Store images: four 1280x800 screenshots and a 440x280 promo tile,
// rendered from the real panel and welcome tab in the dev harness.
//
//   npm run harness            (in another terminal, serves http://localhost:5199)
//   node scripts/store-assets.mjs
//
// Writes store/screenshot-*.png and store/promo-small-440x280.png.

import { chromium } from "@playwright/test";
import { readFile, mkdir } from "node:fs/promises";

const HARNESS = "http://localhost:5199";
const OUT = new URL("../store/", import.meta.url);
const ICON = `data:image/png;base64,${(await readFile(new URL("../icons/icon128.png", import.meta.url))).toString("base64")}`;

// Frame colours: copied from src/shared/palette.ts (DARK and BEIGE); update both together.
const DARK = { bg: "#1b1c1f", surface: "#202124", line: "#2f3135", text: "#d8d6d0", text2: "#a3a29c", accent: "#d9a052" };
const LIGHT = { bg: "#eeeae3", surface: "#f4f1ec", line: "#dbd5ca", text: "#302b25", text2: "#5c554b", accent: "#dda04e" };

/** A 1280x800 frame: headline and points on the left, the live panel on the right. */
function frame({ title, points, src, c }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 1280px; height: 800px; background: ${c.bg}; color: ${c.text};
      font-family: system-ui, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center;
      gap: 72px; padding: 0 96px; -webkit-font-smoothing: antialiased; overflow: hidden; }
    .copy { flex: 1; display: flex; flex-direction: column; gap: 28px; }
    .brand { display: flex; align-items: center; gap: 12px; font-size: 18px; font-weight: 600; }
    .brand img { width: 40px; height: 40px; }
    h1 { font-size: 38px; line-height: 1.18; font-weight: 650; letter-spacing: -0.01em; text-wrap: balance; }
    ul { list-style: none; display: flex; flex-direction: column; gap: 14px; }
    li { font-size: 20px; line-height: 1.4; color: ${c.text2}; padding-left: 22px; position: relative; }
    li::before { content: ""; position: absolute; left: 0; top: 10px; width: 8px; height: 8px; border-radius: 2px; background: ${c.accent}; }
    .panel { width: 400px; height: 720px; flex: none; border: 1px solid ${c.line}; border-radius: 12px; overflow: hidden; background: ${c.surface}; }
    iframe { width: 400px; height: 720px; border: 0; display: block; }
  </style></head><body>
    <div class="copy">
      <div class="brand"><img src="${ICON}" alt="">Orion Waypoint</div>
      <h1>${title}</h1>
      <ul>${points.map((p) => `<li>${p}</li>`).join("")}</ul>
    </div>
    <div class="panel"><iframe src="${src}"></iframe></div>
  </body></html>`;
}

const PROMO = `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 440px; height: 280px; background: ${DARK.bg}; color: ${DARK.text};
    font-family: system-ui, "Segoe UI", Roboto, sans-serif; display: flex; flex-direction: column;
    justify-content: center; gap: 18px; padding: 0 36px; border-top: 4px solid ${DARK.accent}; -webkit-font-smoothing: antialiased; }
  .brand { display: flex; align-items: center; gap: 14px; font-size: 28px; font-weight: 650; }
  .brand img { width: 56px; height: 56px; }
  p { font-size: 19px; line-height: 1.35; color: ${DARK.text2}; text-wrap: balance; }
</style></head><body>
  <div class="brand"><img src="${ICON}" alt="">Orion Waypoint</div>
  <p>Got pulled away? Pick up exactly where you left off.</p>
</body></html>`;

async function shot(browser, { name, scheme, html, url, prepare }) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, colorScheme: scheme, deviceScaleFactor: 1 });
  if (html) await page.setContent(html, { waitUntil: "load" });
  else await page.goto(url);
  await page.waitForTimeout(600);
  // The harness page draws its own side borders around the panel (dev/index.html); the extension doesn't.
  for (const f of page.frames()) if (f !== page.mainFrame()) await f.addStyleTag({ content: "body { border: 0 !important; }" });
  if (prepare) await prepare(page);
  await page.mouse.move(0, 0); // no hover states in the shot
  await page.waitForTimeout(1500); // motion settles
  await page.screenshot({ path: new URL(name, OUT).pathname.replace(/^\/([A-Za-z]:)/, "$1") });
  await page.close();
  console.log(`store/${name}`);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  await shot(browser, {
    name: "screenshot-1-resume.png",
    scheme: "dark",
    html: frame({
      title: "Got pulled away?<br>Pick up exactly where you left off.",
      points: ["Your next step, waiting when you come back", "Reopen the tabs and AI chats you had open", "Saved when you switch, step away or close the browser"],
      src: `${HARNESS}/?reset&seed`,
      c: DARK,
    }),
  });
  await shot(browser, {
    name: "screenshot-2-welcome.png",
    scheme: "dark",
    url: `${HARNESS}/welcome.html?reset`,
    prepare: async (page) => {
      await page.getByRole("textbox").first().fill("Fix the login bug");
      await page.getByRole("button", { name: "Start" }).click();
      await page.getByPlaceholder("e.g. Tighten the tagline").fill("Rerun the failing auth test with logging on");
      await page.getByRole("button", { name: "Save without the shortcut" }).click();
    },
  });
  await shot(browser, {
    name: "screenshot-3-plan.png",
    scheme: "light",
    html: frame({
      title: "Plan in steps.<br>Paste a plan from any AI.",
      points: ["Indented lines become nested subtasks", "Pin decisions from any page with a right-click", "Copy a summary for Claude, ChatGPT or Cursor"],
      src: `${HARNESS}/?reset`,
      c: LIGHT,
    }),
    prepare: async (page) => {
      const panel = page.frameLocator("iframe");
      await panel.getByRole("button", { name: "Plan something bigger" }).click();
      await panel.getByLabel("Project name").fill("Launch Orion Waypoint");
      await panel
        .getByLabel("Plan: one task per line, indent for subtasks")
        .fill(["Store listing", "  Screenshots", "  Privacy answers", "Landing page", "  Demo GIF", "  Share card", "LinkedIn post"].join("\n"));
      await panel.getByLabel("Plan: one task per line, indent for subtasks").blur();
    },
  });
  await shot(browser, {
    name: "screenshot-4-start.png",
    scheme: "dark",
    html: frame({
      title: "Start in one line.<br>Everything stays on your computer.",
      points: ["No account, no sign-up", "No servers, no analytics, no network requests", "Light and dark themes"],
      src: `${HARNESS}/?reset`,
      c: DARK,
    }),
    prepare: async (page) => {
      const panel = page.frameLocator("iframe");
      await panel.getByRole("textbox").fill("Write the launch post");
    },
  });

  const tile = await browser.newPage({ viewport: { width: 440, height: 280 }, deviceScaleFactor: 1 });
  await tile.setContent(PROMO, { waitUntil: "load" });
  await tile.screenshot({ path: new URL("promo-small-440x280.png", OUT).pathname.replace(/^\/([A-Za-z]:)/, "$1") });
  console.log("store/promo-small-440x280.png");
} finally {
  await browser.close();
}
