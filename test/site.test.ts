/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import template from "../site/index.html?raw";
import css from "../site/styles.css?raw";
import { LINKS, storeButton } from "../site/links";
import { renderPage } from "../site/render";
import { contrast, over, parse } from "./contrast";

// docs/superpowers/specs/2026-11-30-orion-waypoint-landing-design.md §4, verbatim.
const HEADLINE = "From busywork back to the breakthrough.";
const SUBTITLE = "Orion Waypoint keeps your plan in view while you work through the tasks, and brings you back when you're pulled away.";
const STORE_URL = "https://chromewebstore.google.com/detail/orion-waypoint/" + "a".repeat(32);
const STORE_ERROR = "LINKS.store must be a Chrome Web Store item URL";

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;
const unset = () => renderPage(template, { ...LINKS, store: null });
const set = () => renderPage(template, { ...LINKS, store: STORE_URL });

describe("storeButton", () => {
  it("rejects non-store URLs", () => {
    for (const bad of ["https://github.com/4aruu/OrionHUD", "chromewebstore.google.com/detail/x/abc"]) {
      expect(() => storeButton(bad)).toThrow(STORE_ERROR);
    }
    expect(() => storeButton(STORE_URL + "/reviews")).toThrow(STORE_ERROR);
    expect(() => storeButton("https://chromewebstore.google.com/detail/x/" + "q".repeat(32))).toThrow(STORE_ERROR);
  });

  it("escapes the URL it puts in the attribute", () => {
    const { html } = storeButton('https://chromewebstore.google.com/detail/a"b/' + "a".repeat(32));
    expect(html).toContain("a&quot;b");
    expect(html).not.toContain('a"b');
  });

  it("is a disabled button while the listing isn't public", () => {
    const { html } = storeButton(null);
    expect(html).toMatch(/^<button[^>]*\bdisabled\b/);
    expect(html).toContain("Coming soon to the Chrome Web Store");
  });
});

describe("landing page", () => {
  it("ships in the coming-soon state", () => {
    expect(LINKS.store).toBeNull();
  });

  it("store button: unset → coming soon, both places", () => {
    const page = unset();
    expect(count(page, "Coming soon to the Chrome Web Store")).toBe(2);
    expect(count(page, "View on GitHub")).toBe(1);
    expect(page).not.toContain("chromewebstore.google.com");
    expect(page).not.toContain("Add to Chrome");
  });

  it("store button: set → add to chrome, both places", () => {
    const page = set();
    expect(count(page, "Add to Chrome — free")).toBe(2);
    expect(page).not.toContain("Coming soon");
    expect(page).not.toContain("View on GitHub");
    expect(page).toContain(`href="${STORE_URL}"`);
  });

  it("only allowed links leave the page", () => {
    const allowed = ["https://chromewebstore.google.com/", "https://github.com/4aruu/OrionHUD", "https://aaronjacobsunil.me", "https://waypoint.aaronjacobsunil.me/"];
    for (const page of [unset(), set()]) {
      const urls = [...page.matchAll(/\b(?:href|src|srcset)\s*=\s*["']?(http[^"'\s>]*)/gi)].map((m) => m[1]!);
      expect(urls.length).toBeGreaterThan(0);
      for (const url of urls) expect(allowed.some((a) => url.startsWith(a)), url).toBe(true);
      expect(page).not.toMatch(/<link[^>]*rel="stylesheet"[^>]*href="http/i);
      expect(page).not.toMatch(/<(iframe|embed|object)\b/i);
    }
    expect(css).not.toMatch(/@import/i);
    expect(css).not.toMatch(/url\(\s*["']?(https?:)?\/\//i);
  });

  it("no inline scripts", () => {
    for (const page of [unset(), set()]) expect(page).not.toMatch(/<script/i);
  });

  it("leaves no placeholder behind, and refuses a template without them", () => {
    for (const page of [unset(), set()]) expect(page).not.toMatch(/%[A-Z_]+%/);
    expect(() => renderPage("<p>no placeholders</p>", LINKS)).toThrow(/%STORE_BUTTON%/);
  });

  it("metadata", () => {
    const page = unset();
    for (const needle of [
      "<title>Orion Waypoint: from busywork back to the breakthrough</title>",
      'name="description" content="Saves your tabs, AI chats and next step whenever you get pulled away, so you pick up exactly where you left off."',
      'property="og:title"',
      'property="og:description"',
      'property="og:url" content="https://waypoint.aaronjacobsunil.me/"',
      'twitter:card" content="summary_large_image"',
      'og:image" content="https://waypoint.aaronjacobsunil.me/og.png"',
      'og:image:width" content="1200"',
      'og:image:height" content="627"',
      'rel="canonical" href="https://waypoint.aaronjacobsunil.me/"',
      'rel="icon" type="image/png" sizes="32x32" href="/icon32.png"',
      '<html lang="en"',
      HEADLINE,
      SUBTITLE,
    ]) {
      expect(page, needle).toContain(needle);
    }
  });

  it("follows the spec's page outline", () => {
    const page = unset();
    const order = [
      "FOR ALL CHROMIUM-BASED BROWSERS",
      HEADLINE,
      'href="#how"',
      "Alt+Shift+S</kbd> to save your place · everything stays local",
      "Works on: Chrome · Edge · Brave · Opera · Vivaldi · Arc",
      'id="how"',
      "Week 6",
      'src="/panel-after.png"',
      "Plan in sight",
      "Save points",
      "Welcome back",
      "AI chats remembered",
      "Keyboard outliner",
      "Private by default",
      "Is it free?",
      "Where is my data stored?",
      "Which browsers",
      "Will it slow down my browser?",
      "Does it work with AI chats?",
      "Keep the breakthrough in sight.",
      `href="${LINKS.privacy}"`,
      "Made by Aaron Jacob Sunil",
    ];
    let at = -1;
    for (const needle of order) {
      const next = page.indexOf(needle, at + 1);
      expect(next, `"${needle}" missing or out of order`).toBeGreaterThan(at);
      at = next;
    }
    expect(count(page, 'class="feature"')).toBe(6);
    expect(count(page, "<details")).toBe(5);
    expect(page).toMatch(/<img[^>]*src="\/panel-after\.png"[^>]*alt="[^"]{40,}"/);
    expect(page).toContain(`href="${LINKS.author}"`);
  });

  it("CNAME", () => {
    expect(readFileSync(new URL("../site/public/CNAME", import.meta.url), "utf8").trim()).toBe("waypoint.aaronjacobsunil.me");
  });
});

describe("night page contrast", () => {
  const vars = new Map<string, string>();
  for (const block of css.matchAll(/:root\s*\{([^}]*)\}/g)) {
    for (const m of block[1]!.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) vars.set(m[1]!, m[2]!.trim());
  }
  const color = (name: string) => {
    const v = vars.get(name);
    if (v === undefined) throw new Error(`--${name} missing from :root in site/styles.css`);
    return parse(v);
  };

  it("uses the spec's Night colours", () => {
    expect(vars.get("bg")).toBe("#0e1330");
    expect(vars.get("bg-alt")).toBe("#131a3d");
    expect(vars.get("text")).toBe("#eef0ff");
    expect(vars.get("text-2")).toBe("#b9bde0");
    expect(vars.get("card")).toBe("rgba(255, 255, 255, 0.05)");
    expect(vars.get("card-border")).toBe("rgba(255, 255, 255, 0.12)");
    expect(vars.get("btn")).toBe("#e8a33d");
    expect(vars.get("btn-text")).toBe("#1a1408");
  });

  it("text >= 4.5:1 on every surface it sits on", () => {
    const surfaces: Array<[string, ReturnType<typeof parse>]> = [];
    for (const base of ["bg", "bg-alt"]) {
      surfaces.push([base, color(base)]);
      surfaces.push([`card over ${base}`, over(color("card"), color(base))]);
      // The hero's text sits on the glows at their strongest.
      for (const glow of ["glow-indigo", "glow-violet"]) surfaces.push([`${glow} over ${base}`, over(color(glow), color(base))]);
      surfaces.push([`both glows over ${base}`, over(color("glow-violet"), over(color("glow-indigo"), color(base)))]);
    }
    for (const fg of ["text", "text-2", "text-3"]) {
      for (const [where, bg] of surfaces) {
        expect(contrast(color(fg), bg), `${fg} on ${where}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast(color("btn-text"), color("btn")), "btn-text on btn").toBeGreaterThanOrEqual(4.5);
    expect(contrast(color("btn-text"), color("btn-hover")), "btn-text on btn-hover").toBeGreaterThanOrEqual(4.5);
  });

  it("focus ring >= 3:1 against the page", () => {
    for (const base of ["bg", "bg-alt"]) {
      expect(contrast(color("focus"), color(base)), `focus on ${base}`).toBeGreaterThanOrEqual(3);
    }
  });
});
