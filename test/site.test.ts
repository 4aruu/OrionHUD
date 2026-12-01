/// <reference types="node" />
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import template from "../site/index.html?raw";
import css from "../site/styles.css?raw";
import { allowedRef, checkSite, refs } from "../site/checks.mjs";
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

  it("the link allow-list compares origins, not prefixes", () => {
    for (const bad of [
      "https://aaronjacobsunil.me.evil.example",
      "https://aaronjacobsunil.me.evil.example/",
      "https://github.com/4aruu/OrionHUDx",
      "https://github.com/4aruu/OrionHUD-fork/blob/main/PRIVACY.md",
      "https://github.com/someone/else",
      "//cdn.example/lib.css",
      "/\\cdn.example/lib.css",
      "http://aaronjacobsunil.me",
      "https://aaronjacobsunil.me:8443/",
      "https://user@aaronjacobsunil.me/",
      "https://evil.example/?next=https://aaronjacobsunil.me",
      "javascript:alert(1)",
      "styles.css",
    ]) {
      expect(allowedRef(bad), bad).toBe(false);
    }
    for (const good of [
      "#how",
      "/",
      "/icon32.png",
      "https://github.com/4aruu/OrionHUD",
      "https://github.com/4aruu/OrionHUD/blob/main/PRIVACY.md",
      "https://aaronjacobsunil.me",
      "https://waypoint.aaronjacobsunil.me/og.png",
      STORE_URL,
    ]) {
      expect(allowedRef(good), good).toBe(true);
    }
    // The page scan sees every attribute form: protocol-relative src, srcset candidates, single quotes.
    const planted = unset().replace(
      "</body>",
      `<img src="//cdn.example/a.png" srcset="/a.png 1x, //cdn.example/b.png 2x"><a href='https://aaronjacobsunil.me.evil.example'>x</a></body>`,
    );
    expect(refs(planted).filter((r) => !allowedRef(r))).toEqual(["//cdn.example/a.png", "//cdn.example/b.png", "https://aaronjacobsunil.me.evil.example"]);
  });

  it("only allowed links leave the page", () => {
    for (const page of [unset(), set()]) {
      const all = refs(page);
      expect(all.filter((r) => r.startsWith("https://")).length).toBeGreaterThan(0);
      expect(all.filter((r) => !allowedRef(r))).toEqual([]);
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
    // One <main> holding everything between the site header and the footer.
    expect(count(page, "<main")).toBe(1);
    const pos = (needle: string) => page.indexOf(needle);
    expect(pos("</header>")).toBeGreaterThan(-1);
    expect(pos("</header>")).toBeLessThan(pos("<main"));
    for (const inside of ['id="hero-title"', 'id="how"', 'id="features-title"', 'id="faq-title"', 'id="closing-title"']) {
      expect(pos(inside), inside).toBeGreaterThan(pos("<main"));
      expect(pos(inside), inside).toBeLessThan(pos("</main>"));
    }
    expect(pos("</main>")).toBeLessThan(pos("<footer"));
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
    // "btn" (amber) is text too: the AFTER label (.side-label-after) on the card.
    for (const fg of ["text", "text-2", "text-3", "btn"]) {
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

describe("deploy", () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

  it("pages workflow deploys site/dist", () => {
    const pages = read(".github/workflows/pages.yml");
    for (const needle of ["upload-pages-artifact", "path: site/dist", "deploy-pages", "npm run site:build", "npm run site:check"]) {
      expect(pages, needle).toContain(needle);
    }
    expect(pages.indexOf("npm run site:check")).toBeGreaterThan(pages.indexOf("npm run site:build"));
    expect(pages.indexOf("npm run site:check")).toBeLessThan(pages.indexOf("upload-pages-artifact"));
    // Every build input redeploys the page.
    const trigger = pages.slice(0, pages.indexOf("\npermissions:"));
    for (const path of ["site/**", "vite.site.config.ts", ".github/workflows/pages.yml", "icons/icon*.png", "package.json", "package-lock.json", "scripts/site-check.mjs"]) {
      expect(trigger, path).toContain(`"${path}"`);
    }
    // Least privilege: read-only at the top, Pages and OIDC only on the deploy job.
    const top = pages.slice(pages.indexOf("\npermissions:"), pages.indexOf("\nconcurrency:"));
    expect(top).toContain("contents: read");
    expect(top).not.toMatch(/pages: write|id-token: write/);
    const deploy = pages.slice(pages.indexOf("\n  deploy:"));
    expect(deploy).toMatch(/permissions:[\s\S]*pages: write[\s\S]*id-token: write/);
    expect(pages.slice(0, pages.indexOf("\n  deploy:"))).not.toMatch(/pages: write|id-token: write/);
    const ci = read(".github/workflows/ci.yml");
    expect(ci).toContain("npm run site:build");
    expect(ci.indexOf("npm run site:check")).toBeGreaterThan(ci.indexOf("npm run site:build"));
  });
});

describe("site:check", () => {
  const goodHtml = `<!doctype html><html lang="en"><head>
<meta name="description" content="d" />
<meta property="og:title" content="t" />
<meta property="og:description" content="d" />
<meta property="og:url" content="https://waypoint.aaronjacobsunil.me/" />
<meta property="og:image" content="https://waypoint.aaronjacobsunil.me/og.png" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="https://waypoint.aaronjacobsunil.me/og.png" />
<link rel="canonical" href="https://waypoint.aaronjacobsunil.me/" />
<link rel="icon" type="image/png" href="/icon32.png" />
<link rel="stylesheet" href="/assets/index.css" /></head><body><a href="https://github.com/4aruu/OrionHUD">x</a></body></html>`;

  function fixture(opts: { html?: string; css?: string; cname?: string | null; og?: boolean; icon?: boolean; extra?: string[] } = {}): string {
    const dir = mkdtempSync(join(tmpdir(), "site-check-"));
    writeFileSync(join(dir, "index.html"), opts.html ?? goodHtml);
    mkdirSync(join(dir, "assets"));
    writeFileSync(join(dir, "assets", "index.css"), opts.css ?? "body{background:url(/bg.png)}");
    writeFileSync(join(dir, "bg.png"), "png");
    if (opts.cname !== null) writeFileSync(join(dir, "CNAME"), opts.cname ?? "waypoint.aaronjacobsunil.me\n");
    if (opts.og !== false) writeFileSync(join(dir, "og.png"), "png");
    if (opts.icon !== false) writeFileSync(join(dir, "icon32.png"), "png");
    for (const extra of opts.extra ?? []) writeFileSync(join(dir, extra), "png");
    return dir;
  }
  const failures = (opts?: Parameters<typeof fixture>[0]) => {
    const dir = fixture(opts);
    try {
      return checkSite(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  it("passes a good build", () => {
    expect(failures()).toEqual([]);
  });

  it("passes harmless re-ordering and re-quoting of meta attributes", () => {
    const reordered = goodHtml
      .replace('<meta property="og:image" content="https://waypoint.aaronjacobsunil.me/og.png" />', "<meta content='https://waypoint.aaronjacobsunil.me/og.png' property='og:image'>")
      .replace('<link rel="canonical" href="https://waypoint.aaronjacobsunil.me/" />', '<link href="https://waypoint.aaronjacobsunil.me/" rel=canonical>');
    expect(reordered).not.toBe(goodHtml);
    expect(failures({ html: reordered })).toEqual([]);
  });

  it("fails a deliberately bad build, one message per problem", () => {
    const bad = goodHtml
      .replace("</body>", '<script src="/x.js"></script><a href="https://evil.example/">e</a></body>')
      .replaceAll("https://waypoint.aaronjacobsunil.me/og.png", "/og.png");
    const found = failures({
      html: bad,
      css: '@import "https://evil.example/a.css"; body{background:url(https://evil.example/b.png)}',
      cname: "other.example",
      og: false,
      icon: false,
      extra: ["post-1080x1350.png"],
    }).join("\n");
    for (const needle of [
      "<script",
      "https://evil.example/",
      "og:image meta tag",
      "twitter:image meta tag",
      "CNAME must contain",
      "og.png is missing",
      "/icon32.png, which is not in the build",
      "uses @import",
      "external url(): https://evil.example/b.png",
      "post-1080x1350.png",
    ]) {
      expect(found, needle).toContain(needle);
    }
  });

  it("checks relative url()s in CSS against the CSS file's folder", () => {
    // assets/index.css → assets/font.woff2 exists; ../bg.png resolves to the root's bg.png.
    const ok = fixture({ css: "a{background:url(../bg.png)} b{background:url('font.woff2?v=1#x')}" });
    try {
      writeFileSync(join(ok, "assets", "font.woff2"), "woff");
      expect(checkSite(ok)).toEqual([]);
    } finally {
      rmSync(ok, { recursive: true, force: true });
    }
    const found = failures({ css: 'a{background:url(missing.png)} b{background:url("../nope%20here.png")}' }).join("\n");
    expect(found).toContain("relative url() missing.png, which is not in the build");
    expect(found).toContain("relative url() ../nope%20here.png, which is not in the build");
    expect(found).not.toContain("external url()");
  });

  it("fails an empty url() in CSS", () => {
    for (const css of ["a{background:url()}", 'a{background:url("")}', "a{background:url( '' )}"]) {
      const found = failures({ css });
      expect(found.join(), css).toContain("has an empty url()");
      expect(found, css).toHaveLength(1);
    }
  });

  it("still calls scheme and protocol-relative url()s external", () => {
    const found = failures({ css: "a{background:url(//evil.example/a.png)} b{background:url(ftp:x)} e{background:url(s3:y)} c{background:url(data:image/png;base64,AA)} d{background:url(#f)}" }).join("\n");
    expect(found).toContain("external url(): //evil.example/a.png");
    expect(found).toContain("external url(): ftp:x");
    expect(found).toContain("external url(): s3:y");
    expect(found).not.toContain("data:");
    expect(found).not.toContain("#f");
  });

  it("decodes root-relative paths before checking they exist, and fails malformed escapes", () => {
    const html = goodHtml.replace("</body>", '<img src="/panel%20after.png" alt=""></body>');
    const dir = fixture({ html, extra: ["panel after.png"] });
    try {
      expect(checkSite(dir)).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    const bad = failures({ html: goodHtml.replace("</body>", '<img src="/bad%E0%A4%A.png" alt=""></body>') }).join("\n");
    expect(bad).toContain("index.html references /bad%E0%A4%A.png, which has a malformed %-escape");
  });

  it("fails on a missing CNAME and a missing index.html", () => {
    expect(failures({ cname: null }).join()).toContain("CNAME is missing");
    const dir = mkdtempSync(join(tmpdir(), "site-check-"));
    try {
      expect(checkSite(dir).join()).toContain("index.html is missing");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
