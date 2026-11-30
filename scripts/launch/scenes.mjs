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
  { file: "screenshot-5-private.png", title: "Private by default", subtitle: "No account. Everything stays in your browser.", variant: 5, light: true, fit: true },
];

/**
 * Third-party names no store image may show (the store reads screenshots as
 * listing metadata, and a first submission was rejected for brand lists):
 * every AI product the panel recognises (src/shared/savePoints.ts AI_HOSTS)
 * and the agents and browsers the panel's copy mentions. Whole words, case-sensitive.
 */
export const THIRD_PARTY_BRANDS = Object.freeze([
  "Claude", "ChatGPT", "OpenAI", "Gemini", "AI Studio", "Copilot", "Perplexity", "DeepSeek", "Grok", "Mistral", "v0", "Bolt",
  "Lovable", "Cursor", "Jules", "Anthropic", "Google", "Microsoft",
  "Chrome", "Chromium", "Edge", "Firefox", "Safari", "Opera", "Brave", "Vivaldi", "Arc",
]);

export const PROMO_FILE = "promo-small-440x280.png";
export const PROMO_TAGLINE = "Got pulled away? Pick up exactly where you left off.";

/** The post's story (spec §2): the busywork that pulls you away, scattered like faint stars. */
export const BUSYWORK = Object.freeze([
  "Fix 212 lint warnings",
  "Rename log levels",
  "Retry wrapper for test DB",
  "Upgrade lint config",
  "Investigate Windows timeout",
  "Update docs",
  "Review dependency bumps",
]);
const POST_HEADLINE = "From busywork back to the breakthrough.";
const POST_SUBTITLE = "Orion Waypoint keeps your plan in view while you work through the tasks.";
const STAR_LABEL = "The breakthrough";
/**
 * The post's layout in CSS px (rendered at 2x): its size, the panel card's top
 * edge, and the tallest panel crop that still leaves a clear gap above the
 * headline. scripts/launch-assets.mjs checks the measured crop against panelMax.
 */
export const POST_LAYOUT = Object.freeze({ width: 540, height: 675, panelTop: 250, panelMax: 262 });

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

/**
 * CSS for the night sky behind one shot: `.sky` fills its parent with glows
 * and stars. `starList` replaces the store set's stars (the post and card
 * draw their own, clear of their text).
 */
export function glassBackground(variant, starList = STARS) {
  const glows = (GLOWS[variant] ?? GLOWS[1]).map(
    ([c, x, y, rx, ry, a]) => `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, rgba(${c}, ${a}) 0%, rgba(${c}, ${a * 0.45}) 42%, rgba(${c}, 0) 100%)`
  );
  const stars = starList.map(([x, y, s]) => `radial-gradient(${s}px ${s}px at ${x}% ${y}%, rgba(236, 240, 255, 0.95), transparent)`);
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
 * `light` dresses the window for the light theme. `fit` ends the window, with
 * a bottom edge, at the height in the CSS variable --win-h (set by the
 * renderer from what the shot should show) instead of running off the sheet.
 */
export function storeFrame({ title, subtitle, src, variant, wide = false, light = false, fit = false }) {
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
  .win.fit { bottom: auto; height: var(--win-h, 420px); border-radius: 14px; border-bottom: 1px solid ${win.edge}; }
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
    <div class="win${fit ? " fit" : ""}">
      <div class="bar"><b></b><b></b><b></b></div>
      <div class="body">${wide ? `<div class="wide"><iframe src="${attr(src)}"></iframe></div>` : `${FAUX_PAGE}<div class="dock"><iframe src="${attr(src)}"></iframe></div>`}</div>
    </div>
  </div>
</body></html>`;
}

/**
 * A four-pointed sparkle (the icon's star) centred on 0,0: points `r` out,
 * pinched to `w` between them.
 */
const sparkle = (r, w) =>
  `M0 ${-r} C${w} ${-w} ${w} ${-w} ${r} 0 C${w} ${w} ${w} ${w} 0 ${r} C${-w} ${w} ${-w} ${w} ${-r} 0 C${-w} ${-w} ${-w} ${-w} 0 ${-r}Z`;

/**
 * The Constellation (spec §2/§3) in a `width`×`height` scene, as markup and CSS:
 * the busywork as dim labels at `tasks` (one [left, top] per BUSYWORK entry),
 * a trail of five dots ([x, y, radius]) each brighter than the last, leading
 * to a white-hot star at `star` ([x, y, radius]) labelled "The breakthrough"
 * at `label` ([centre x, top]). `dust` adds a few faint background stars ([x, y, r]).
 * `font` is the busywork label size in px.
 */
function constellation({ width, height, tasks, trail, star, label, dust, font }) {
  const [sx, sy, sr] = star;
  const dots = trail
    .map(([x, y, r], i) => {
      const a = 0.32 + (0.66 * i) / (trail.length - 1); // dim → bright
      const halo = i >= 2 ? `<circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="url(#dot-halo)" opacity="${a * 0.8}"/>` : "";
      return `${halo}<circle class="trail-dot" cx="${x}" cy="${y}" r="${r}" fill="#e4e7ff" opacity="${a.toFixed(2)}"/>`;
    })
    .join("");
  const specks = dust.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dfe3ff" opacity="${r > 0.9 ? 0.75 : 0.45}"/>`).join("");
  const svg = `<svg class="constellation" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
    <defs>
      <radialGradient id="dot-halo"><stop offset="0" stop-color="#c7ccff" stop-opacity=".55"/><stop offset="1" stop-color="#c7ccff" stop-opacity="0"/></radialGradient>
      <radialGradient id="star-violet"><stop offset="0" stop-color="#b57bff" stop-opacity=".55"/><stop offset=".45" stop-color="#9333ea" stop-opacity=".22"/><stop offset="1" stop-color="#9333ea" stop-opacity="0"/></radialGradient>
      <radialGradient id="star-warm"><stop offset="0" stop-color="#fff6e0" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe7b8" stop-opacity=".45"/><stop offset="1" stop-color="#ffe7b8" stop-opacity="0"/></radialGradient>
      <linearGradient id="star-flare"><stop offset="0" stop-color="#fff3dc" stop-opacity="0"/><stop offset=".5" stop-color="#fff3dc" stop-opacity=".75"/><stop offset="1" stop-color="#fff3dc" stop-opacity="0"/></linearGradient>
      <filter id="star-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(sr * 0.08).toFixed(2)}"/></filter>
    </defs>
    ${specks}
    ${dots}
    <circle cx="${sx}" cy="${sy}" r="${sr * 4.2}" fill="url(#star-violet)"/>
    <circle cx="${sx}" cy="${sy}" r="${sr * 1.7}" fill="url(#star-warm)"/>
    <g transform="translate(${sx} ${sy})">
      <rect x="${-sr * 2.8}" y="${-sr * 0.035}" width="${sr * 5.6}" height="${sr * 0.07}" rx="${sr * 0.035}" fill="url(#star-flare)"/>
      <path d="${sparkle(sr * 1.25, sr * 0.16)}" fill="#fff8ea" filter="url(#star-blur)" opacity=".9"/>
      <path d="${sparkle(sr, sr * 0.12)}" fill="#ffffff"/>
      <circle r="${sr * 0.22}" fill="#ffffff"/>
    </g>
  </svg>`;
  if (tasks.length !== BUSYWORK.length) throw new Error(`constellation: ${tasks.length} label positions for ${BUSYWORK.length} busywork labels`);
  const labels = BUSYWORK.map((t, i) => {
    const [x, y] = tasks[i];
    return `<span class="task" style="left: ${x}px; top: ${y}px">${text(t)}</span>`;
  }).join("");
  const css = `.constellation { position: absolute; inset: 0; }
  .task { position: absolute; display: flex; align-items: center; gap: ${font * 0.5}px; white-space: nowrap;
    font-size: ${font}px; line-height: 1; color: rgba(176, 181, 224, 0.62); letter-spacing: 0.005em; }
  .task::before { content: ""; flex: none; width: ${font * 0.26}px; height: ${font * 0.26}px; border-radius: 50%;
    background: rgba(206, 211, 255, 0.7); box-shadow: 0 0 ${font * 0.4}px rgba(206, 211, 255, 0.5); }
  .star-label { position: absolute; transform: translateX(-50%); white-space: nowrap; font-weight: 700; color: #fffaf0;
    letter-spacing: 0.01em; text-shadow: 0 0 14px rgba(255, 231, 184, 0.45); }`;
  const html = `${svg}${labels}<span class="star-label" style="left: ${label[0]}px; top: ${label[1]}px">${text(STAR_LABEL)}</span>`;
  return { css, html };
}

/**
 * The trail as in the icon: dots along a curve from `from` that rises, then
 * bends toward the star at `to` (`bend` is the curve's control point), stopping
 * short of the star. One dot per radius, as [x, y, r].
 */
function arc(from, bend, to, radii) {
  return radii.map((r, i) => {
    const t = (0.8 * i) / (radii.length - 1);
    const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    return [a * from[0] + b * bend[0] + c * to[0], a * from[1] + b * bend[1] + c * to[1], r].map((v) => Math.round(v * 10) / 10);
  });
}

/** Faint background stars, as [x, y, r] px, kept clear of the labels, trail and copy of each scene. */
const POST_DUST = [
  [14, 18, 0.8], [200, 14, 1], [300, 40, 0.7], [470, 30, 0.9], [520, 70, 0.8], [505, 128, 1.1], [528, 230, 0.7],
  [20, 268, 0.9], [12, 360, 0.7], [515, 300, 0.8], [524, 420, 1], [18, 470, 0.8], [520, 540, 0.7], [40, 580, 0.9], [490, 640, 0.8],
];
const OG_DUST = [
  [40, 30, 1.2], [300, 40, 1], [560, 24, 0.9], [640, 60, 1.1], [1180, 40, 1.2], [1150, 250, 1], [1180, 360, 1.3], [1130, 580, 1],
  [980, 600, 1.2], [620, 590, 1], [300, 595, 1.1], [30, 560, 1], [20, 300, 0.9], [610, 180, 0.9], [1170, 470, 0.9],
];

/**
 * The 1080×1350 LinkedIn post (spec §2), laid out at 540×675 for device
 * scale factor 2: brand, the constellation across the upper part, the real
 * panel (`src`, cropped to plan, milestone, Now card and next step) below the
 * trail, and the headline and subtitle centred at the bottom. The panel's
 * crop height is the CSS variable --crop, set by the renderer once it has
 * measured the panel.
 */
export function postScene({ src }) {
  const sky = constellation({
    width: POST_LAYOUT.width,
    height: POST_LAYOUT.height,
    font: 11.5,
    tasks: [[30, 96], [176, 70], [22, 144], [186, 100], [322, 214], [44, 222], [356, 172]],
    trail: arc([176, 236], [206, 128], [410, 112], [2.4, 3.1, 3.8, 4.5, 5.3]),
    star: [410, 112, 21],
    label: [410, 64],
    dust: POST_DUST,
  });
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${BASE_CSS}
  body { width: ${POST_LAYOUT.width}px; height: ${POST_LAYOUT.height}px; background: ${NIGHT}; }
  ${glassBackground(1, [])}
  ${sky.css}
  .brand { position: absolute; left: 32px; top: 26px; gap: 8px; font-size: 14px; }
  .brand img { width: 24px; height: 24px; border-radius: 6px; }
  .star-label { font-size: 13px; }
  .panel { position: absolute; left: 70px; top: ${POST_LAYOUT.panelTop}px; width: 400px; height: var(--crop, ${POST_LAYOUT.panelMax}px); overflow: clip;
    border-radius: 14px; background: #18191c;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.14), 0 0 0 7px rgba(255, 255, 255, 0.035), 0 28px 70px rgba(3, 4, 16, 0.65), 0 0 90px rgba(${INDIGO}, 0.25); }
  .panel iframe { display: block; width: 400px; height: 700px; border: 0; }
  .copy { position: absolute; left: 30px; right: 30px; bottom: 26px; text-align: center; }
  h1 { font-size: 33px; line-height: 1.06; font-weight: 750; letter-spacing: -0.025em; color: #eef0ff; text-wrap: balance; }
  .copy p { max-width: 380px; margin: 9px auto 0; font-size: 14.5px; line-height: 1.4; color: #b9bde0; text-wrap: balance; }
</style></head><body>
  <div class="sky"></div>
  ${sky.html}
  <div class="brand"><img src="${ICON_DATA_URL}" alt="">Orion Waypoint</div>
  <div class="panel"><iframe src="${attr(src)}"></iframe></div>
  <div class="copy"><h1>${text(POST_HEADLINE)}</h1><p>${text(POST_SUBTITLE)}</p></div>
</body></html>`;
}

/** Only the panel, 400 px wide as docked, on its own background: the landing page's panel-after.png. */
export function panelOnly({ src }) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  * { margin: 0; } html, body { overflow: clip; background: #18191c; }
  iframe { display: block; width: 400px; height: 700px; border: 0; }
</style></head><body><iframe src="${attr(src)}"></iframe></body></html>`;
}

/**
 * The 1200×627 link-preview card (spec §3): the Constellation in landscape,
 * headline and subtitle on the left, star and trail on the right, no panel.
 */
export function ogCard() {
  const sky = constellation({
    width: 1200,
    height: 627,
    font: 17,
    tasks: [[662, 150], [720, 86], [650, 250], [960, 300], [900, 400], [640, 380], [850, 520]],
    trail: arc([760, 500], [800, 250], [1060, 190], [3.8, 4.8, 5.8, 6.8, 7.9]),
    star: [1060, 190, 34],
    label: [1060, 100],
    dust: OG_DUST,
  });
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  ${BASE_CSS}
  body { width: 1200px; height: 627px; background: ${NIGHT}; }
  ${glassBackground(1, [])}
  ${sky.css}
  .star-label { font-size: 22px; }
  .copy { position: absolute; left: 72px; top: 0; bottom: 0; width: 560px; display: flex; flex-direction: column; justify-content: center; }
  .brand { gap: 14px; font-size: 24px; margin-bottom: 34px; }
  .brand img { width: 44px; height: 44px; border-radius: 11px; }
  h1 { font-size: 62px; line-height: 1.06; font-weight: 750; letter-spacing: -0.03em; color: #eef0ff; text-wrap: balance; }
  .copy p { margin-top: 22px; font-size: 25px; line-height: 1.4; color: #b9bde0; text-wrap: balance; }
</style></head><body>
  <div class="sky"></div>
  ${sky.html}
  <div class="copy">
    <div class="brand"><img src="${ICON_DATA_URL}" alt="">Orion Waypoint</div>
    <h1>${text(POST_HEADLINE)}</h1>
    <p>${text(POST_SUBTITLE)}</p>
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
