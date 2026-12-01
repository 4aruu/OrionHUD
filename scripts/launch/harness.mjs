// Is HARNESS_URL this checkout's dev harness? launch-assets.mjs fetches a dev file as a
// Vite `?raw` module and compares it with the copy on disk. Pure, so the tests can drive it.

/**
 * The file text inside a Vite `?raw` module (`export default "<JSON string>"`, optionally
 * followed by `;` and comment lines), or null if `body` isn't one.
 */
export function rawModuleText(body) {
  const m = /^export default ("(?:[^"\\]|\\.)*")(.*)$/s.exec(body);
  if (!m) return null;
  const rest = m[2].replace(/^;/, "").split("\n").filter((line) => line.trim() !== "");
  if (!rest.every((line) => line.trim().startsWith("//"))) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

/** Whether a harness's `?raw` response for a file is byte-for-byte this checkout's copy (`local`). */
export function servesThisCheckout(body, local) {
  return rawModuleText(body) === local;
}
