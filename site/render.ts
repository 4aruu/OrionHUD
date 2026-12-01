import { callToAction, escapeHtml, type LINKS } from "./links";

type Links = typeof LINKS;

/** Placeholders site/index.html must contain; each is replaced everywhere it appears. */
const REQUIRED = ["%HERO_ACTIONS%", "%CLOSING_ACTIONS%", "%HEADER_LINK%", "%GITHUB_URL%", "%PRIVACY_URL%", "%AUTHOR_URL%", "%SITE_URL%"] as const;

/**
 * Fills site/index.html's placeholders from `links`. While `links.store` is null both calls to
 * action lead with "View on GitHub", the store is a "Coming soon" note and the header links to
 * GitHub; once it's set they lead with "Add to Chrome — free" and the header links to the listing.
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
    "%HERO_ACTIONS%": callToAction(links, "hero"),
    "%CLOSING_ACTIONS%": callToAction(links, "closing"),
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
