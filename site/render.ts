import { escapeHtml, storeButton, type LINKS } from "./links.ts";

type Links = typeof LINKS;

/** Placeholders site/index.html must contain; each is replaced everywhere it appears. */
const REQUIRED = ["%STORE_BUTTON%", "%HERO_GITHUB%", "%HEADER_LINK%", "%GITHUB_URL%", "%PRIVACY_URL%", "%AUTHOR_URL%", "%SITE_URL%"] as const;

/**
 * Fills site/index.html's placeholders from `links`. While `links.store` is null both store
 * buttons read "Coming soon…", the hero gains "View on GitHub" and the header links to GitHub;
 * once it's set they become "Add to Chrome — free" and the header links to the listing.
 */
export function renderPage(template: string, links: Links): string {
  for (const p of REQUIRED) {
    if (!template.includes(p)) throw new Error(`site/index.html is missing the ${p} placeholder`);
  }
  const github = escapeHtml(links.github);
  const header = links.store === null
    ? `<a class="nav-link" href="${github}">GitHub</a>`
    : `<a class="nav-link" href="${escapeHtml(links.store)}">Chrome Web Store</a>`;
  const values: Record<(typeof REQUIRED)[number], string> = {
    "%STORE_BUTTON%": storeButton(links.store).html,
    "%HERO_GITHUB%": links.store === null ? `<a class="btn btn-secondary" href="${github}">View on GitHub</a>` : "",
    "%HEADER_LINK%": header,
    "%GITHUB_URL%": github,
    "%PRIVACY_URL%": escapeHtml(links.privacy),
    "%AUTHOR_URL%": escapeHtml(links.author),
    "%SITE_URL%": escapeHtml(links.site),
  };
  let html = template;
  for (const p of REQUIRED) html = html.replaceAll(p, values[p]);
  const left = /%[A-Z_]+%/.exec(html);
  if (left) throw new Error(`site/index.html has an unknown placeholder ${left[0]}`);
  return html;
}
