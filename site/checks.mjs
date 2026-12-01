// Shared by test/site.test.ts (the rendered template) and scripts/site-check.mjs (the built site/dist).
// Plain .mjs so the script runs under bare node; types live in checks.d.mts.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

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
  if (url.origin === "https://github.com") return url.pathname === "/4aruu/OrionHUD" || url.pathname.startsWith("/4aruu/OrionHUD/");
  return false;
}

const REQUIRED_META = [
  ['name="description"', "description"],
  ['property="og:title"', "og:title"],
  ['property="og:description"', "og:description"],
  [`property="og:url" content="${SITE_ORIGIN}/"`, "og:url"],
  [`property="og:image" content="${SITE_ORIGIN}/og.png"`, "absolute og:image"],
  ['name="twitter:card" content="summary_large_image"', "twitter:card"],
  [`name="twitter:image" content="${SITE_ORIGIN}/og.png"`, "absolute twitter:image"],
  [`rel="canonical" href="${SITE_ORIGIN}/"`, "canonical link"],
];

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
    }
    for (const [needle, label] of REQUIRED_META) {
      if (!html.includes(needle)) failures.push(`index.html is missing the ${label} tag (${needle})`);
    }
  }
  const cname = join(dist, "CNAME");
  if (!existsSync(cname)) failures.push("CNAME is missing");
  else if (readFileSync(cname, "utf8").trim() !== "waypoint.aaronjacobsunil.me") failures.push("CNAME must contain exactly waypoint.aaronjacobsunil.me");
  if (!existsSync(join(dist, "og.png"))) failures.push("og.png is missing");
  if (existsSync(join(dist, "post-1080x1350.png")) || existsSync(join(dist, "launch"))) {
    failures.push("site/launch/ content (post-1080x1350.png) must not be deployed");
  }
  return failures;
}
