// `npm run site:check`: asserts the BUILT landing page (site/dist) is safe to deploy.
import { fileURLToPath } from "node:url";
import { checkSite } from "../site/checks.mjs";

const dist = fileURLToPath(new URL("../site/dist", import.meta.url));
const failures = checkSite(dist);
if (failures.length > 0) {
  for (const f of failures) console.error(`::error::site:check: ${f}`);
  console.error(`site:check failed (${failures.length} problem${failures.length === 1 ? "" : "s"}) in ${dist}`);
  process.exit(1);
}
console.log("site:check: site/dist is good to deploy.");
