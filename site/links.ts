// Every URL the landing page links to, in one place (spec §4, "Link targets").
// `store` stays null until the Chrome Web Store listing is public; the page then ships in its
// "Coming soon" state. Set it to the listing URL (https://chromewebstore.google.com/detail/<slug>/<id>)
// to turn both store buttons into "Add to Chrome — free".
export const LINKS = {
  store: null as string | null,
  github: "https://github.com/4aruu/OrionHUD",
  privacy: "https://github.com/4aruu/OrionHUD/blob/main/PRIVACY.md",
  author: "https://aaronjacobsunil.me",
  site: "https://waypoint.aaronjacobsunil.me",
};

const STORE_ITEM = /^https:\/\/chromewebstore\.google\.com\/detail\/[^/]+\/[a-p]{32}$/;

/** Escapes a value for a double-quoted HTML attribute (or text). */
export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** The store call to action: a disabled "Coming soon" button until the listing URL is set. */
export function storeButton(url: string | null): { html: string } {
  if (url === null) {
    return { html: '<button class="btn btn-soon" type="button" disabled>Coming soon to the Chrome Web Store</button>' };
  }
  if (!STORE_ITEM.test(url)) throw new Error("LINKS.store must be a Chrome Web Store item URL");
  return { html: `<a class="btn btn-primary" href="${escapeHtml(url)}">Add to Chrome — free</a>` };
}
