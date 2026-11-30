/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { promoTile, storeFrame } from "../scripts/launch/scenes.mjs";

const STORE = new URL("../store/", import.meta.url);
const SCREENSHOTS = [
  "screenshot-1-plan.png",
  "screenshot-2-resume.png",
  "screenshot-3-tree.png",
  "screenshot-4-welcome.png",
  "screenshot-5-private.png",
];

/** [width, height] from the PNG's IHDR chunk. */
function pngSize(name: string): [number, number] {
  const buf = readFileSync(new URL(name, STORE));
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

describe("launch assets", () => {
  it("store screenshots are 1280×800", () => {
    for (const name of SCREENSHOTS) {
      expect(existsSync(new URL(name, STORE)), `store/${name} missing`).toBe(true);
      expect(pngSize(name), name).toEqual([1280, 800]);
    }
  });

  it("promo tile is 440×280", () => {
    expect(pngSize("promo-small-440x280.png")).toEqual([440, 280]);
  });

  it("LISTING.md names exactly the store images on disk", () => {
    const listing = readFileSync(new URL("LISTING.md", STORE), "utf8");
    // Bare `name.png` mentions; `../icons/icon128.png` lives outside store/ and has a path.
    const named = new Set([...listing.matchAll(/`([\w.-]+\.png)`/g)].map((m) => m[1]));
    const onDisk = new Set(readdirSync(STORE).filter((f) => f.endsWith(".png")));
    expect([...named].sort()).toEqual([...onDisk].sort());
  });

  it("scenes use the spec copy", () => {
    const html = storeFrame({
      title: "Keep the plan in sight",
      subtitle: "Your breakthrough stays pinned above the task you're on.",
      src: "x",
      variant: 1,
    });
    expect(html).toContain("Keep the plan in sight");
    expect(html).toContain("Your breakthrough stays pinned above the task you're on.");
    expect(html).toContain("<iframe");
    expect(html).toContain("#0e1330");
    expect(promoTile()).toContain("Got pulled away? Pick up exactly where you left off.");
  });
});
