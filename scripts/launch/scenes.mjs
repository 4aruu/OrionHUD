// Launch-asset scenes: HTML strings that frame the real panel (loaded in an
// iframe from the dev harness) for scripts/launch-assets.mjs. No I/O beyond
// reading the icon once.
//
// Brand: night #0e1330, indigo #6366f1, violet #9333ea (glows only).

import { readFileSync } from "node:fs";

export const ICON_DATA_URL = `data:image/png;base64,${readFileSync(new URL("../../icons/icon128.png", import.meta.url)).toString("base64")}`;

/**
 * The five store screenshots, in listing order, with the spec's copy (§1 table).
 * scripts/launch-assets.mjs adds what each one loads and does in the panel.
 */
export const STORE_SHOTS = [
  { file: "screenshot-1-plan.png", title: "Keep the plan in sight", subtitle: "Your breakthrough stays pinned above the task you're on.", variant: 1 },
  { file: "screenshot-2-resume.png", title: "Come back in one click", subtitle: "Pulled away? Your tabs, AI chats and next step are waiting.", variant: 2 },
  { file: "screenshot-3-tree.png", title: "Break it down your way", subtitle: "Milestones and nested tasks, all from the keyboard.", variant: 3 },
  { file: "screenshot-4-welcome.png", title: "Start in a minute", subtitle: "Name what you're working on, save your place, done.", variant: 4, wide: true },
  { file: "screenshot-5-private.png", title: "Private by default", subtitle: "No account. Everything stays in your browser.", variant: 5, light: true },
];

export const PROMO_FILE = "promo-small-440x280.png";
export const PROMO_TAGLINE = "Got pulled away? Pick up exactly where you left off.";

/** Text for element content: &, < and > escaped (quotes are fine outside attributes). */
const text = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Text for a double-quoted attribute value. */
const attr = (s) => text(s).replace(/"/g, "&quot;");

const NIGHT = "#0e1330";
const WINDOW_TOP = 175; // px inside the sheet; see .win
const INDIGO = "99, 102, 241"; // #6366f1
const VIOLET = "147, 51, 234"; // #9333ea
const DEEP = "59, 42, 143"; // #3b2a8f, the icon's deep nebula

/** [colour, x%, y%, radius-x%, radius-y%, opacity] per glow; placed differently per shot. */
const GLOWS = {
  1: [[VIOLET, 82, 18, 46, 58, 0.55], [INDIGO, 8, 62, 44, 56, 0.6], [DEEP, 52, 96, 36, 40, 0.75]],
  2: [[VIOLET, 10, 16, 46, 56, 0.5], [INDIGO, 86, 66, 48, 58, 0.6], [DEEP, 46, 104, 40, 36, 0.7]],
  3: [[INDIGO, 50, -6, 58, 46, 0.55], [VIOLET, 96, 86, 40, 52, 0.5], [DEEP, 2, 84, 38, 46, 0.75]],
  4: [[VIOLET, 4, 90, 46, 52, 0.5], [INDIGO, 92, 8, 46, 56, 0.6], [DEEP, 56, 52, 40, 40, 0.55]],
  5: [[INDIGO, 18, 4, 46, 52, 0.55], [VIOLET, 70, 98, 52, 46, 0.55], [DEEP, 100, 40, 32, 46, 0.7]],
};

/** A few stars, as [x%, y%, size px]. */
const STARS = [
  [7, 12, 2], [93, 7, 1.6], [71, 91, 1.6], [16, 86, 2], [54, 4, 1.4], [33, 95, 1.4], [97, 48, 1.8], [2, 40, 1.4], [84, 97, 1.2], [42, 2.5, 1.2],
];

/** CSS for the night sky behind one shot: `.sky` fills its parent with glows and stars. */
export function glassBackground(variant) {
  const glows = (GLOWS[variant] ?? GLOWS[1]).map(
    ([c, x, y, rx, ry, a]) => `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, rgba(${c}, ${a}) 0%, rgba(${c}, ${a * 0.45}) 42%, rgba(${c}, 0) 100%)`
  );
  const stars = STARS.map(([x, y, s]) => `radial-gradient(${s}px ${s}px at ${x}% ${y}%, rgba(236, 240, 255, 0.95), transparent)`);
  return `.sky { position: absolute; inset: 0; background-color: ${NIGHT}; background-image: ${[...stars, ...glows].join(", ")}; }`;
}

/** The frosted sheet laid over the sky (inset from the edges by `inset`). */
function glassCss(inset, radius) {
  return `.glass { position: absolute; inset: ${inset}; border-radius: ${radius}px; overflow: clip;
      background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.18);
      backdrop-filter: blur(28px) saturate(140%);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 40px 120px rgba(5, 6, 20, 0.5); }
    .glass::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.6), transparent); }`;
}

const BASE_CSS = `* { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { overflow: clip; }
  body { position: relative; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color: #f2f3ff; -webkit-font-smoothing: antialiased; }
  .brand { display: flex; align-items: center; color: #dfe3ff; font-weight: 600; }`;

/** Neutral page behind the docked panel: a dimmed article in the browser window. */
const FAUX_PAGE = `<div class="page" aria-hidden="true">
    <i class="kicker"></i><i class="title"></i><i class="title short"></i>
    <i class="hero"></i>
    <i></i><i style="width: 92%"></i><i style="width: 96%"></i><i style="width: 74%"></i>
    <i class="gap"></i><i style="width: 88%"></i><i></i><i style="width: 81%"></i><i style="width: 60%"></i>
  </div>`;

/**
 * One 1280×800 store screenshot: the night sky, a frosted sheet, the brand,
 * a headline and subtitle, and a browser window cropped at the bottom with
 * `src` docked right at panel width (or filling the window when `wide`).
 * `light` dresses the window for the light theme.
 */
export function storeFrame({ title, subtitle, src, variant, wide = false, light = false }) {
  const win = light
    ? { bg: "#f4f1ec", bar: "#e4ded4", dot: "#c8c0b3", line: "#e3ddd2", edge: "rgba(255, 255, 255, 0.45)", seam: "#dbd5ca" }
    : { bg: "#151619", bar: "#1d1e22", dot: "#3b3d44", line: "#202227", edge: "rgba(255, 255, 255, 0.16)", seam: "#2a2c31" };
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${BASE_CSS}
  body { width: 1280px; height: 800px; background: ${NIGHT}; }
  ${glassBackground(variant)}
  ${glassCss("40px 64px", 24)}
  .brand { position: absolute; left: 56px; top: 28px; gap: 10px; font-size: 17px; }
  .brand img { width: 28px; height: 28px; border-radius: 7px; }
  h1 { position: absolute; left: 56px; top: 70px; font-size: 44px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em; }
  .sub { position: absolute; left: 56px; top: 126px; font-size: 20px; line-height: 1.4; color: #b9bde0; }
  /* The window runs down to the sheet's bottom edge, so the iframe is
     exactly the part you see (512 px tall). That edge falls between rows in
     shots 1 and 2 (row boundaries at 511/512 there), and a panel scrolled to
     its end ends there too. */
  .win { position: absolute; left: 56px; right: 56px; top: ${WINDOW_TOP}px; bottom: 0; display: flex; flex-direction: column;
    border-radius: 14px 14px 0 0; overflow: clip; background: ${win.bg}; border: 1px solid ${win.edge}; border-bottom: 0;
    box-shadow: 0 30px 80px rgba(3, 4, 16, 0.55); }
  .bar { flex: none; height: 30px; display: flex; align-items: center; gap: 8px; padding-left: 14px; background: ${win.bar}; }
  .bar b { width: 11px; height: 11px; border-radius: 50%; background: ${win.dot}; }
  .body { flex: 1; display: flex; min-height: 0; }
  .page { flex: 1; padding: 44px 56px 0; opacity: 0.6; }
  .page i { display: block; height: 10px; width: 100%; border-radius: 5px; background: ${win.line}; margin-bottom: 14px; }
  .page .kicker { width: 18%; height: 8px; margin-bottom: 20px; }
  .page .title { height: 22px; width: 78%; margin-bottom: 12px; }
  .page .title.short { width: 46%; margin-bottom: 26px; }
  .page .hero { height: 150px; border-radius: 10px; margin-bottom: 26px; }
  .page .gap { visibility: hidden; height: 6px; }
  .dock { flex: none; width: 400px; border-left: 1px solid ${win.seam}; }
  .wide { flex: 1; }
  iframe { display: block; width: 100%; height: 100%; border: 0; }
</style></head><body>
  <div class="sky"></div>
  <div class="glass">
    <div class="brand"><img src="${ICON_DATA_URL}" alt="">Orion Waypoint</div>
    <h1>${text(title)}</h1>
    <p class="sub">${text(subtitle)}</p>
    <div class="win">
      <div class="bar"><b></b><b></b><b></b></div>
      <div class="body">${wide ? `<div class="wide"><iframe src="${attr(src)}"></iframe></div>` : `${FAUX_PAGE}<div class="dock"><iframe src="${attr(src)}"></iframe></div>`}</div>
    </div>
  </div>
</body></html>`;
}

/** The 440×280 small promo tile: same gloss, icon, name and the store tagline. */
export function promoTile() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${BASE_CSS}
  body { width: 440px; height: 280px; background: ${NIGHT}; }
  ${glassBackground(1)}
  ${glassCss("16px 18px", 16)}
  .glass { display: flex; flex-direction: column; justify-content: center; gap: 18px; padding: 0 30px; }
  .brand { gap: 14px; font-size: 27px; font-weight: 700; color: #f2f3ff; letter-spacing: -0.01em; }
  .brand img { width: 54px; height: 54px; border-radius: 12px; }
  p { font-size: 19px; line-height: 1.38; color: #c9cdf0; text-wrap: balance; }
</style></head><body>
  <div class="sky"></div>
  <div class="glass">
    <div class="brand"><img src="${ICON_DATA_URL}" alt="">Orion Waypoint</div>
    <p>${text(PROMO_TAGLINE)}</p>
  </div>
</body></html>`;
}
