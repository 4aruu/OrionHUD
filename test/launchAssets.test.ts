/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rawModuleText, servesThisCheckout } from "../scripts/launch/harness.mjs";
import { BUSYWORK, ICON_DATA_URL, POST_LAYOUT, PROMO_FILE, STORE_SHOTS, THIRD_PARTY_BRANDS, ogCard, postScene, promoTile, storeFrame } from "../scripts/launch/scenes.mjs";

const STORE = new URL("../store/", import.meta.url);
const SITE = new URL("../site/", import.meta.url);

// Spec §2, verbatim.
const HEADLINE = "From busywork back to the breakthrough.";
const SUBTITLE = "Orion Waypoint keeps your plan in view while you work through the tasks.";
const BUSYWORK_SPEC = [
  "Fix 212 lint warnings",
  "Rename log levels",
  "Retry wrapper for test DB",
  "Upgrade lint config",
  "Investigate Windows timeout",
  "Update docs",
  "Review dependency bumps",
];

// The store-image table of docs/superpowers/specs/2026-11-30-orion-waypoint-landing-design.md §1, verbatim.
const SPEC = [
  ["screenshot-1-plan.png", "Keep the plan in sight", "Your breakthrough stays pinned above the task you're on."],
  ["screenshot-2-resume.png", "Come back in one click", "Pulled away? Your tabs, AI chats and next step are waiting."],
  ["screenshot-3-tree.png", "Break it down your way", "Milestones and nested tasks, all from the keyboard."],
  ["screenshot-4-welcome.png", "Start in a minute", "Name what you're working on, save your place, done."],
  ["screenshot-5-private.png", "Private by default", "No account. Everything stays in your browser."],
];

/** [width, height] from the PNG's IHDR chunk; `name` is relative to `base` (store/ by default). */
function pngSize(name: string, base: URL = STORE): [number, number] {
  const buf = readFileSync(new URL(name, base));
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

describe("launch assets", () => {
  it("store screenshots are 1280×800", () => {
    for (const [name] of SPEC) {
      expect(existsSync(new URL(name!, STORE)), `store/${name} missing`).toBe(true);
      expect(pngSize(name!), name).toEqual([1280, 800]);
    }
  });

  it("promo tile is 440×280", () => {
    expect(PROMO_FILE).toBe("promo-small-440x280.png");
    expect(pngSize(PROMO_FILE)).toEqual([440, 280]);
  });

  it("LISTING.md names exactly the store images on disk", () => {
    const listing = readFileSync(new URL("LISTING.md", STORE), "utf8");
    // Bare `name.png` mentions; `../icons/icon128.png` lives outside store/ and has a path.
    const named = new Set([...listing.matchAll(/`([\w.-]+\.png)`/g)].map((m) => m[1]));
    const onDisk = new Set(readdirSync(STORE).filter((f) => f.endsWith(".png")));
    expect([...named].sort()).toEqual([...onDisk].sort());
  });

  it("the five shots carry the spec's headlines and subtitles, in order", () => {
    expect(STORE_SHOTS.map((s) => [s.file, s.title, s.subtitle])).toEqual(SPEC);
    expect(new Set(STORE_SHOTS.map((s) => s.variant)).size).toBe(5); // glows differ per shot
  });

  it("each scene renders its copy around the harness iframe on the night sky", () => {
    for (const s of STORE_SHOTS) {
      const html = storeFrame({ ...s, src: "http://localhost:5199/?reset&seed=launch" });
      expect(html).toContain(`<h1>${s.title}</h1>`);
      expect(html).toContain(s.subtitle);
      expect(html).toContain('<iframe src="http://localhost:5199/?reset&amp;seed=launch">');
      expect(html).toContain("#0e1330");
    }
    expect(promoTile()).toContain("Got pulled away? Pick up exactly where you left off.");
  });

  it("scenes escape text and the iframe address", () => {
    const html = storeFrame({ title: "A <b> & co", subtitle: "x > y", src: 'http://h/?q="x"', variant: 1 });
    expect(html).toContain("<h1>A &lt;b&gt; &amp; co</h1>");
    expect(html).toContain("x &gt; y");
    expect(html).toContain('<iframe src="http://h/?q=&quot;x&quot;">');
    expect(html).not.toContain("<b> &");
  });

  it("post image is 1080×1350", () => {
    expect(existsSync(new URL("launch/post-1080x1350.png", SITE)), "site/launch/post-1080x1350.png missing").toBe(true);
    expect(pngSize("launch/post-1080x1350.png", SITE)).toEqual([1080, 1350]);
  });

  it("preview card is 1200×627", () => {
    expect(existsSync(new URL("public/og.png", SITE)), "site/public/og.png missing").toBe(true);
    expect(pngSize("public/og.png", SITE)).toEqual([1200, 627]);
  });

  it("panel-after.png exists and is at least 600 px wide", () => {
    expect(existsSync(new URL("public/panel-after.png", SITE)), "site/public/panel-after.png missing").toBe(true);
    expect(pngSize("public/panel-after.png", SITE)[0]).toBeGreaterThanOrEqual(600);
  });

  it("the landing page's row crops exist, rendered at 2x from the 400 px panel", () => {
    for (const name of ["panel-tree.png", "panel-save.png", "panel-resume.png"]) {
      expect(existsSync(new URL(`public/${name}`, SITE)), `site/public/${name} missing`).toBe(true);
      expect(pngSize(`public/${name}`, SITE)[0], name).toBe(800);
    }
  });

  it("post scene tells the story", () => {
    expect(BUSYWORK).toEqual(BUSYWORK_SPEC);
    const post = postScene({ src: "x" });
    for (const label of BUSYWORK) expect(post).toContain(label);
    expect(post).toContain("The breakthrough");
    expect(post).toContain(HEADLINE);
    expect(post).toContain(SUBTITLE);
    expect(post).toContain('<iframe src="x"');
    const og = ogCard();
    expect(og).toContain(HEADLINE);
    expect(og).not.toContain("<iframe");
  });

  it("the third-party name list covers every AI product the panel recognises", () => {
    const source = readFileSync(new URL("../src/shared/savePoints.ts", import.meta.url), "utf8");
    const vendors = [...source.matchAll(/vendor: "([^"]+)"/g)].map((m) => m[1]!);
    expect(vendors.length).toBeGreaterThan(10); // guards the scan
    // "GitHub Copilot" is covered by "Copilot" as a whole word.
    for (const v of vendors) expect(THIRD_PARTY_BRANDS.some((b) => new RegExp(`(^|[^\\w])${b}(?![\\w])`).test(v)), v).toBe(true);
    // ...and the sites and platforms the panel's copy and harness tabs mention.
    for (const b of ["Claude", "Cursor", "Chrome", "Chromium", "Edge", "Firefox", "GitHub", "MDN", "Mozilla", "Windows"]) expect(THIRD_PARTY_BRANDS).toContain(b);
  });

  it("store scenes carry no third-party names; every window runs off the sheet, shot 5 in the light theme", () => {
    const named = (html: string) => THIRD_PARTY_BRANDS.filter((b) => new RegExp(`(^|[^\\w])${b}(?![\\w])`).test(html.replace(ICON_DATA_URL, "")));
    for (const s of STORE_SHOTS) {
      const html = storeFrame({ ...s, src: "http://localhost:5199/?reset&seed=launch&nobrands" });
      expect(named(html), s.file).toEqual([]);
      expect(html, s.file).toMatch(/\.win \{[^}]*bottom: 0;/); // full height: cut off by the sheet's bottom edge
    }
    expect(named(promoTile())).toEqual([]);
    expect(STORE_SHOTS.find((s) => s.file === "screenshot-5-private.png")?.light).toBe(true);
  });

  it("both scenes draw a five-dot trail, each dot larger and brighter than the last", () => {
    for (const html of [postScene({ src: "x" }), ogCard()]) {
      const dots = [...html.matchAll(/<circle class="trail-dot" cx="[\d.]+" cy="[\d.]+" r="([\d.]+)" fill="[^"]+" opacity="([\d.]+)"\/>/g)].map((m) => ({
        r: Number(m[1]),
        a: Number(m[2]),
      }));
      expect(dots).toHaveLength(5);
      for (let i = 1; i < dots.length; i++) {
        expect(dots[i]!.r, `dot ${i} radius`).toBeGreaterThan(dots[i - 1]!.r);
        expect(dots[i]!.a, `dot ${i} opacity`).toBeGreaterThan(dots[i - 1]!.a);
      }
    }
  });

  it("the post's panel card takes its crop from --crop, within the layout's room; the card has no panel", () => {
    const post = postScene({ src: "x" });
    expect(post).toContain(`top: ${POST_LAYOUT.panelTop}px; width: 400px; height: var(--crop, ${POST_LAYOUT.panelMax}px)`);
    expect(post).toMatch(/<div class="panel"><iframe src="x"><\/iframe><\/div>/);
    const og = ogCard();
    expect(og).not.toContain('class="panel"');
    expect(og).not.toContain("--crop");
    expect(og).not.toMatch(/<iframe|<img(?![^>]*data:image\/png)/); // only the inline brand icon
  });
});

describe("harness check (HARNESS_URL serves this checkout)", () => {
  const text = 'export const a = "x";\r\n// é\n';
  const served = `export default ${JSON.stringify(text)}`;

  it("reads the file text out of Vite's ?raw module", () => {
    expect(rawModuleText(served)).toBe(text);
    expect(rawModuleText(`${served};\n`)).toBe(text);
    expect(rawModuleText(`${served}\n//# sourceMappingURL=data:application/json;base64,e30=\n`)).toBe(text);
  });

  it("refuses anything that isn't a ?raw module", () => {
    for (const body of ["", "<!doctype html><html></html>", 'export default "unterminated', "export default 42", 'import x from "y"; export default "a"']) {
      expect(rawModuleText(body), body).toBeNull();
    }
  });

  it("matches only the same text", () => {
    expect(servesThisCheckout(served, text)).toBe(true);
    expect(servesThisCheckout(served, text.replace("x", "y"))).toBe(false);
    expect(servesThisCheckout(served, text.replaceAll("\r\n", "\n"))).toBe(false);
    expect(servesThisCheckout("<html></html>", text)).toBe(false);
  });
});
