/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { LINKS } from "./site/links";
import { renderPage } from "./site/render";

// `npm run site:dev` / `npm run site:build`: the landing page at waypoint.aaronjacobsunil.me
// (spec §4). Its own config, root site/, output site/dist (git-ignored); not part of the
// extension's `npm run build`. site/public/ (og.png, the panel-*.png crops, browsers/*.svg, CNAME) is copied as is;
// site/launch/ (the LinkedIn post image) is not deployed. The CNAME file has no effect under
// GitHub Actions deploys (the repo's Settings → Pages custom-domain field sets the domain); it is
// kept because the spec asks for it and site:check enforces it.

/** The extension's icons, served and emitted at the site root without committed copies. */
const ICONS = new Map(
  ["icon32.png", "icon48.png", "icon128.png"].map((name) => [name, fileURLToPath(new URL(`./icons/${name}`, import.meta.url))]),
);

function landingPage(): Plugin {
  return {
    name: "orion-waypoint-landing",
    transformIndexHtml: { order: "pre", handler: (html) => renderPage(html, LINKS) },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split("?")[0]?.slice(1);
        const file = name === undefined ? undefined : ICONS.get(name);
        if (file === undefined) return next();
        res.setHeader("Content-Type", "image/png");
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [fileName, file] of ICONS) {
        this.emitFile({ type: "asset", fileName, source: readFileSync(file) });
      }
    },
  };
}

export default defineConfig({
  root: "site",
  build: { outDir: "dist", emptyOutDir: true },
  plugins: [landingPage()],
  clearScreen: false,
});
