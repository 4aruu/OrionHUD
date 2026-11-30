/// <reference types="node" />
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { LINKS } from "./site/links.ts";
import { renderPage } from "./site/render.ts";

// `npm run site:dev` / `npm run site:build`: the landing page at waypoint.aaronjacobsunil.me
// (spec §4). Its own config, root site/, output site/dist (git-ignored); not part of the
// extension's `npm run build`. site/public/ (og.png, panel-after.png, CNAME) is copied as is;
// site/launch/ (the LinkedIn post image) is not deployed.

/** The extension's icons, served and emitted at the site root without committed copies. */
const ICONS: Record<string, string> = {
  "icon32.png": fileURLToPath(new URL("./icons/icon32.png", import.meta.url)),
  "icon128.png": fileURLToPath(new URL("./icons/icon128.png", import.meta.url)),
};

function landingPage(): Plugin {
  return {
    name: "orion-waypoint-landing",
    transformIndexHtml: { order: "pre", handler: (html) => renderPage(html, LINKS) },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split("?")[0]?.slice(1);
        const file = name === undefined ? undefined : ICONS[name];
        if (file === undefined) return next();
        res.setHeader("Content-Type", "image/png");
        res.end(readFileSync(file));
      });
    },
    generateBundle() {
      for (const [fileName, file] of Object.entries(ICONS)) {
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
