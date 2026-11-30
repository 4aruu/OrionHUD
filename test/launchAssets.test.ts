/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUSYWORK, PROMO_FILE, STORE_SHOTS, ogCard, postScene, promoTile, storeFrame } from "../scripts/launch/scenes.mjs";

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
});
