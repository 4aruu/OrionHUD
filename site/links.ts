// Every URL the landing page links to, in one place (spec §4, "Link targets").
// `store` is the public Chrome Web Store listing (published 2026-12-02). It makes "Add to Chrome — free"
// the primary button in both calls to action; set it back to null to show the "Coming soon" state.
export const LINKS = {
  store: "https://chromewebstore.google.com/detail/orion-waypoint/bhodlnoogelalmdpphjllngabcgmbbob" as string | null,
  github: "https://github.com/4aruu/OrionWaypoint",
  privacy: "https://github.com/4aruu/OrionWaypoint/blob/main/PRIVACY.md",
  author: "https://aaronjacobsunil.me",
  site: "https://waypoint.aaronjacobsunil.me",
};

const STORE_ITEM = /^https:\/\/chromewebstore\.google\.com\/detail\/[^/]+\/[a-p]{32}$/;

/** Escapes a value for a double-quoted HTML attribute (or text). */
export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * The store's part of a call to action: a plain-text "Coming soon" note until the listing URL is
 * set, then the solid primary "Add to Chrome — free" link.
 */
export function storeButton(url: string | null): { html: string } {
  if (url === null) return { html: '<p class="store-note">Coming soon to the Chrome Web Store</p>' };
  if (!STORE_ITEM.test(url)) throw new Error("LINKS.store must be a Chrome Web Store item URL");
  return { html: `<a class="btn btn-primary" href="${escapeHtml(url)}">Add to Chrome — free</a>` };
}

/**
 * A call to action: one solid primary and at most one quiet text link, in `<div class="actions">`.
 * Store unset: "View on GitHub" is the primary (the hero adds "See how it works ↓"), and the
 * store's note follows the row. Store set: "Add to Chrome — free" is the primary and
 * "View on GitHub" the quiet link (which, keeping to one, takes the hero's "See how it works").
 */
export function callToAction(links: Pick<typeof LINKS, "store" | "github">, place: "hero" | "closing"): string {
  const github = escapeHtml(links.github);
  const store = storeButton(links.store).html;
  if (links.store !== null) return `<div class="actions">${store}<a class="text-link" href="${github}">View on GitHub</a></div>`;
  const how = place === "hero" ? '<a class="text-link" href="#how">See how it works <span aria-hidden="true">↓</span></a>' : "";
  return `<div class="actions"><a class="btn btn-primary" href="${github}">View on GitHub</a>${how}</div>${store}`;
}
