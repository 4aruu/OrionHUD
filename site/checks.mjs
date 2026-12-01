// Shared by test/site.test.ts (the rendered template) and scripts/site-check.mjs (the built site/dist).
// Plain .mjs so the script runs under bare node; types live in checks.d.mts.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const SITE_ORIGIN = "https://waypoint.aaronjacobsunil.me";
export const ALLOWED_ORIGINS = new Set(["https://chromewebstore.google.com", "https://aaronjacobsunil.me", SITE_ORIGIN]);

/** Every URL the markup references: href, src and each srcset candidate. */
export function refs(html) {
  const out = [];
  for (const m of html.matchAll(/\b(href|src|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    const value = (m[2] ?? m[3] ?? m[4] ?? "").trim();
    if (m[1].toLowerCase() === "srcset") out.push(...value.split(",").map((c) => c.trim().split(/\s+/)[0]).filter(Boolean));
    else out.push(value);
  }
  return out;
}

/** A same-page fragment, a root-relative path, or a URL on spec §4's allow-list (compared by parsed origin). */
export function allowedRef(ref) {
  if (ref.startsWith("#")) return true;
  // Protocol-relative ("//host", and "/\host", which browsers treat the same way) leaves the site.
  if (ref.startsWith("//") || ref.startsWith("/\\")) return false;
  if (ref.startsWith("/")) return true;
  let url;
  try {
    url = new URL(ref);
  } catch {
    return false;
  }
  if (url.username !== "" || url.password !== "") return false;
  if (ALLOWED_ORIGINS.has(url.origin)) return true;
  if (url.origin === "https://github.com") return url.pathname === "/4aruu/OrionWaypoint" || url.pathname.startsWith("/4aruu/OrionWaypoint/");
  return false;
}

/** Attribute maps (lower-cased names) for every `<tag ...>` in the markup. */
function tags(html, tag) {
  const out = [];
  for (const m of html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, "gi"))) {
    const attrs = {};
    for (const a of m[1].matchAll(/([^\s=/"']+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? "";
    }
    out.push(attrs);
  }
  return out;
}

// [tag, key attribute, key value, value attribute, expected value (null: any non-empty)]
const REQUIRED = [
  ["meta", "name", "description", "content", null],
  ["meta", "property", "og:title", "content", null],
  ["meta", "property", "og:description", "content", null],
  ["meta", "property", "og:url", "content", `${SITE_ORIGIN}/`],
  ["meta", "property", "og:image", "content", `${SITE_ORIGIN}/og.png`],
  ["meta", "name", "twitter:card", "content", "summary_large_image"],
  ["meta", "name", "twitter:image", "content", `${SITE_ORIGIN}/og.png`],
  ["link", "rel", "canonical", "href", `${SITE_ORIGIN}/`],
];

/**
 * Whether `path` (a URL path, %-escapes and all, no query or fragment) names a file under `base`.
 * Returns null for a malformed %-escape.
 */
function fileExists(base, path) {
  let decoded;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return null;
  }
  return existsSync(join(base, decoded));
}

/** What a CSS url() target is: "empty", "inline" (data: or #fragment), "root" (/path), "relative", or "external" (a scheme or //host). */
function cssUrlKind(target) {
  if (target === "") return "empty";
  if (target.startsWith("data:") || target.startsWith("#")) return "inline";
  if (target.startsWith("//") || target.startsWith("/\\")) return "external";
  if (target.startsWith("/")) return "root";
  if (/^[a-z][a-z\d+.-]*:/i.test(target)) return "external";
  return "relative";
}

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)]));
}

/** Checks a built site folder. Returns one message per failure; empty means it is good to deploy. */
export function checkSite(dist) {
  const failures = [];
  const indexPath = join(dist, "index.html");
  if (!existsSync(indexPath)) {
    failures.push(`${indexPath} is missing; run npm run site:build first`);
  } else {
    const html = readFileSync(indexPath, "utf8");
    if (/<script/i.test(html)) failures.push("index.html contains <script; the page must ship no JavaScript");
    for (const ref of new Set(refs(html))) {
      if (!allowedRef(ref)) failures.push(`index.html references a link outside the allow-list: ${ref}`);
      else if (ref.startsWith("/")) {
        const path = ref.split(/[?#]/)[0];
        const exists = path === "/" || fileExists(dist, path);
        if (exists === null) failures.push(`index.html references ${ref}, which has a malformed %-escape`);
        else if (!exists) failures.push(`index.html references ${ref}, which is not in the build`);
      }
    }
    for (const [tag, keyAttr, keyValue, valueAttr, expected] of REQUIRED) {
      const found = tags(html, tag).filter((a) => a[keyAttr]?.toLowerCase() === keyValue);
      const ok = found.some((a) => (expected === null ? (a[valueAttr] ?? "") !== "" : a[valueAttr] === expected));
      if (!ok) failures.push(`index.html is missing the ${keyValue} ${tag} tag${expected === null ? "" : ` with ${valueAttr} ${expected}`}`);
    }
  }
  if (existsSync(dist)) {
    for (const file of listFiles(dist).filter((f) => f.endsWith(".css"))) {
      const css = readFileSync(file, "utf8");
      if (/@import/i.test(css)) failures.push(`${file} uses @import`);
      for (const m of css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/gi)) {
        const target = (m[1] ?? m[2] ?? m[3] ?? "").trim();
        const kind = cssUrlKind(target);
        if (kind === "empty") failures.push(`${file} has an empty url()`);
        else if (kind === "external" && !target.startsWith(`${SITE_ORIGIN}/`)) failures.push(`${file} has an external url(): ${target}`);
        else if (kind === "relative") {
          const exists = fileExists(dirname(file), target.split(/[?#]/)[0]);
          if (exists === null) failures.push(`${file} has a relative url() ${target}, which has a malformed %-escape`);
          else if (!exists) failures.push(`${file} has a relative url() ${target}, which is not in the build`);
        }
      }
    }
  }
  // Spec §4 asks for the CNAME file. Actions deploys ignore it (Settings → Pages sets the domain),
  // so this only keeps it from drifting.
  const cname = join(dist, "CNAME");
  if (!existsSync(cname)) failures.push("CNAME is missing");
  else if (readFileSync(cname, "utf8").trim() !== "waypoint.aaronjacobsunil.me") failures.push("CNAME must contain exactly waypoint.aaronjacobsunil.me");
  if (!existsSync(join(dist, "og.png"))) failures.push("og.png is missing");
  if (existsSync(join(dist, "post-1080x1350.png")) || existsSync(join(dist, "launch"))) {
    failures.push("site/launch/ content (post-1080x1350.png) must not be deployed");
  }
  return failures;
}
