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

const BROWSERS = [
  ["chrome", "Chrome"],
  ["edge", "Edge"],
  ["brave", "Brave"],
  ["opera", "Opera"],
  ["vivaldi", "Vivaldi"],
  ["arc", "Arc"],
] as const;
/** The real panel crops on the page, in page order (scripts/launch-assets.mjs renders them). */
const PANEL_IMAGES = ["panel-after.png", "panel-tree.png", "panel-save.png", "panel-resume.png"] as const;
/** The rows tell one timeline: plan the work, save your place, come back. */
const ROWS = [
  "Break it down without leaving the keyboard.",
  "Stepping away takes one line.",
  "Coming back takes one click.",
] as const;

const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;
const unset = () => renderPage(template, { ...LINKS, store: null });
const set = () => renderPage(template, { ...LINKS, store: STORE_URL });

describe("storeButton", () => {
  it("rejects non-store URLs", () => {
    for (const bad of ["https://github.com/4aruu/OrionWaypoint", "chromewebstore.google.com/detail/x/abc"]) {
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

  it("is a plain-text note, not a button, while the listing isn't public", () => {
    const { html } = storeButton(null);
    expect(html).toBe('<p class="store-note">Coming soon to the Chrome Web Store</p>');
  });

  it("is the solid primary link once the listing is public", () => {
    expect(storeButton(STORE_URL).html).toBe(`<a class="btn btn-primary" href="${STORE_URL}">Add to Chrome — free</a>`);
  });
});

/** The inner HTML of every `<div class="actions">` (the hero's and the closing section's). */
const actionGroups = (page: string) => [...page.matchAll(/<div class="actions">([\s\S]*?)<\/div>/g)].map((m) => m[1]!);

describe("landing page", () => {
  it("ships with the public store listing as the primary action", () => {
    expect(LINKS.store).toBe("https://chromewebstore.google.com/detail/orion-waypoint/bhodlnoogelalmdpphjllngabcgmbbob");
    const page = renderPage(template, LINKS);
    expect(page.match(/Add to Chrome — free/g)).toHaveLength(2);
    expect(page).not.toContain("Coming soon");
  });

  it("each call to action has one solid primary and at most one quiet text link", () => {
    for (const page of [unset(), set()]) {
      const groups = actionGroups(page);
      expect(groups).toHaveLength(2); // hero, closing
      for (const g of groups) {
        expect(count(g, 'class="btn btn-primary"'), g).toBe(1);
        expect(count(g, 'class="text-link"'), g).toBeLessThanOrEqual(1);
        expect(count(g, "<a "), g).toBe(count(g, 'class="btn btn-primary"') + count(g, 'class="text-link"'));
      }
      expect(page).not.toMatch(/<button\b|\bdisabled\b|btn-secondary|btn-soon/);
    }
  });

  it("store unset → GitHub is the primary, the store a plain note, both places", () => {
    const page = unset();
    const github = `<a class="btn btn-primary" href="${LINKS.github}">View on GitHub</a>`;
    const note = '<p class="store-note">Coming soon to the Chrome Web Store</p>';
    expect(count(page, github)).toBe(2);
    expect(count(page, note)).toBe(2);
    expect(count(page, "View on GitHub")).toBe(2);
    const [hero, closing] = actionGroups(page);
    expect(hero).toContain('<a class="text-link" href="#how">See how it works <span aria-hidden="true">↓</span></a>');
    expect(closing).not.toContain("text-link");
    expect(page).not.toContain("chromewebstore.google.com");
    expect(page).not.toContain("Add to Chrome");
  });

  it("store set → Add to Chrome is the primary, GitHub the quiet link, both places", () => {
    const page = set();
    expect(count(page, `<a class="btn btn-primary" href="${STORE_URL}">Add to Chrome — free</a>`)).toBe(2);
    expect(count(page, `<a class="text-link" href="${LINKS.github}">View on GitHub</a>`)).toBe(2);
    expect(count(page, "View on GitHub")).toBe(2);
    // The hero keeps one quiet link, so "See how it works" gives way to GitHub.
    expect(page).not.toContain("See how it works");
    expect(page).not.toContain("Coming soon");
    expect(page).not.toContain("store-note");
  });

  it("no eyebrow pill, no bordered nav pill", () => {
    for (const page of [unset(), set()]) {
      expect(page).not.toContain('class="pill"');
      expect(page).not.toContain("FOR ALL CHROMIUM-BASED BROWSERS");
    }
    expect(css).not.toMatch(/\.pill\b/);
    const nav = /\.nav-link\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(nav).not.toBe("");
    expect(nav).not.toMatch(/border|background|border-radius/);
    // Still a comfortable tap target.
    for (const rule of ["display: inline-flex", "align-items: center", "min-height: 40px"]) expect(nav, rule).toContain(rule);
  });

  it("every colour token in :root is used", () => {
    const root = /:root\s*\{([^}]*)\}/.exec(css)![1]!;
    for (const m of root.matchAll(/--([\w-]+)\s*:/g)) {
      expect(css, `--${m[1]}`).toContain(`var(--${m[1]})`);
    }
  });

  it("works on: six self-hosted browser logos with names", () => {
    const page = unset();
    expect(page).not.toContain("Works on: Chrome");
    for (const [slug, name] of BROWSERS) {
      expect(page, slug).toContain(`<img src="/browsers/${slug}.svg" width="28" height="28" alt="${name}" />`);
      const svg = readFileSync(new URL(`../site/public/browsers/${slug}.svg`, import.meta.url), "utf8");
      expect(svg, slug).toMatch(/^<svg\b/);
      // Vetted as-is: no scripts, no external references, no styles that could load anything.
      expect(svg, slug).not.toMatch(/<script|<style|<foreignObject|\bon\w+=|(href|src)="(?!#)|url\((?!#)/i);
    }
    expect(count(page, 'src="/browsers/')).toBe(BROWSERS.length);
    // The MIT notice and the Commons credit ship beside the logos (site/public → dist/browsers/LICENSE).
    const notice = readFileSync(new URL("../site/public/browsers/LICENSE", import.meta.url), "utf8");
    for (const needle of ["MIT License", "Copyright (c) Cătălin Mariș", "The above copyright notice and this permission notice shall be included", "alrra/browser-logos", "Wikimedia Commons", "arc.svg"]) {
      expect(notice, needle).toContain(needle);
    }
    for (const [slug] of BROWSERS) expect(notice, slug).toContain(`${slug}.svg`);
    // Website only: the store images never show other browsers' logos.
    for (const file of ["../scripts/launch-assets.mjs", "../scripts/launch/scenes.mjs"]) {
      expect(readFileSync(new URL(file, import.meta.url), "utf8"), file).not.toContain("browsers/");
    }
  });

  it("panel images: real crops at 2x, sized, described, lazy below the fold", () => {
    const page = unset();
    for (const name of PANEL_IMAGES) {
      const tag = new RegExp(`<img src="/${name}" width="(\\d+)" height="(\\d+)" loading="lazy" decoding="async" alt="([^"]*)"`).exec(page);
      expect(tag, name).not.toBeNull();
      const [, w, h, alt] = tag!;
      expect(alt!.length, `${name} alt`).toBeGreaterThanOrEqual(40);
      const png = readFileSync(new URL(`../site/public/${name}`, import.meta.url));
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], name).toEqual([2 * Number(w), 2 * Number(h)]);
    }
  });

  it("three alternating rows, not a card grid; plain headings", () => {
    const page = unset();
    expect(count(page, 'class="feature"')).toBe(0);
    expect(count(page, 'class="row"')).toBe(3);
    // Plain statements, in order, and none of them a question-then-answer.
    const headings = [...page.matchAll(/<div class="row">[\s\S]*?<h3>([^<]*)<\/h3>/g)].map((m) => m[1]);
    expect(headings).toEqual([...ROWS]);
    for (const h of headings) expect(h, h).not.toContain("?");
    expect(page).not.toContain("panel-now.png");
    for (const stale of ["Built for getting pulled away", "Questions, answered", "No account, no servers, no tracking", "feature-icon"]) {
      expect(page, stale).not.toContain(stale);
    }
  });

  it("one soft glow behind the hero, no stars", () => {
    expect(count(css, "radial-gradient")).toBe(1);
    expect(css).not.toMatch(/\.sky::after|\.closing::before/);
  });

  it("the link allow-list compares origins, not prefixes", () => {
    for (const bad of [
      "https://aaronjacobsunil.me.evil.example",
      "https://aaronjacobsunil.me.evil.example/",
      "https://github.com/4aruu/OrionWaypointx",
      "https://github.com/4aruu/OrionWaypoint-fork/blob/main/PRIVACY.md",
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
      "https://github.com/4aruu/OrionWaypoint",
      "https://github.com/4aruu/OrionWaypoint/blob/main/PRIVACY.md",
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
    expect(() => renderPage("<p>no placeholders</p>", LINKS)).toThrow(/%HERO_ACTIONS%/);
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
      HEADLINE,
      SUBTITLE,
      "View on GitHub",
      'href="#how"',
      "Coming soon to the Chrome Web Store",
      "Works on",
      ...BROWSERS.map(([slug]) => `src="/browsers/${slug}.svg"`),
      'id="how"',
      "Week 6",
      'src="/panel-after.png"',
      ROWS[0],
      'src="/panel-tree.png"',
      ROWS[1],
      "<kbd>Alt+Shift+S</kbd>",
      'src="/panel-save.png"',
      ROWS[2],
      'src="/panel-resume.png"',
      ">Questions</h2>",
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
    // One <main> holding everything between the site header and the footer.
    expect(count(page, "<main")).toBe(1);
    const pos = (needle: string) => page.indexOf(needle);
    expect(pos("</header>")).toBeGreaterThan(-1);
    expect(pos("</header>")).toBeLessThan(pos("<main"));
    for (const inside of ['id="hero-title"', 'id="how"', 'id="rows-title"', 'id="faq-title"', 'id="closing-title"']) {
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
      // The hero's text sits on its one glow at the glow's strongest.
      surfaces.push([`glow over ${base}`, over(color("glow"), color(base))]);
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
<link rel="stylesheet" href="/assets/index.css" /></head><body><a href="https://github.com/4aruu/OrionWaypoint">x</a></body></html>`;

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

  it("fails an image in a subfolder that isn't in the build", () => {
    const html = goodHtml.replace("</body>", '<img src="/browsers/chrome.svg" alt="Chrome"><img src="/panel-tree.png" alt=""></body>');
    const found = failures({ html }).join("\n");
    expect(found).toContain("/browsers/chrome.svg, which is not in the build");
    expect(found).toContain("/panel-tree.png, which is not in the build");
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
