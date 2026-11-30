// Colour tokens for both themes: the single source for src/shared/tokens.css
// (test-locked) and the capture box. DARK is the graphite theme; BEIGE is the warm light theme.
export const TOKEN_NAMES = [
  "bg", "surface", "surface-2", "surface-raised", "surface-hover", "tooltip", "hover",
  "line", "line-strong", "line-hover", "guide",
  "accent", "accent-hover", "accent-text", "on-accent", "accent-soft", "accent-line",
  "focus",
  "ok", "red", "red-soft", "red-line",
  "text", "text-2", "text-3",
  "scrim", "shadow-color",
] as const;

export type TokenName = (typeof TOKEN_NAMES)[number];

export const DARK: Record<TokenName, string> = {
  "bg": "#1b1c1f",
  "surface": "#202124",
  "surface-2": "#26282b",
  "surface-raised": "#2a2c30",
  "surface-hover": "#2c2e32",
  "tooltip": "#313338",
  "hover": "rgba(255, 255, 255, 0.06)",
  "line": "#2f3135",
  "line-strong": "#41444a",
  "line-hover": "#575b62",
  // Plan tree connectors: one step above --line-strong so the branches read.
  "guide": "#53565d",
  "accent": "#d9a052",
  "accent-hover": "#e3ae66",
  "accent-text": "#dda75c",
  "on-accent": "#1a1408",
  "accent-soft": "rgba(217, 160, 82, 0.12)",
  "accent-line": "rgba(217, 160, 82, 0.45)",
  // Focus rings: 3:1 against every surface (WCAG 1.4.11). Bright amber fails on beige.
  "focus": "#dda75c",
  "ok": "#8fbf96",
  "red": "#e8907f",
  "red-soft": "rgba(232, 144, 127, 0.1)",
  "red-line": "rgba(232, 144, 127, 0.45)",
  "text": "#d8d6d0",
  "text-2": "#a3a29c",
  "text-3": "#999892",
  "scrim": "rgba(10, 10, 12, 0.65)",
  "shadow-color": "rgba(0, 0, 0, 0.45)",
};

export const BEIGE: Record<TokenName, string> = {
  "bg": "#eeeae3",
  "surface": "#f4f1ec",
  "surface-2": "#e7e2d9",
  "surface-raised": "#f8f6f2",
  "surface-hover": "#e3ddd3",
  "tooltip": "#f8f6f2",
  "hover": "rgba(60, 45, 20, 0.07)",
  "line": "#dbd5ca",
  "line-strong": "#c8c0b2",
  "line-hover": "#b2a998",
  "guide": "#b2a998",
  "accent": "#dda04e",
  "accent-hover": "#d0923f",
  "accent-text": "#8a5412",
  "on-accent": "#1a1408",
  "accent-soft": "rgba(221, 160, 78, 0.16)",
  "accent-line": "rgba(138, 84, 18, 0.45)",
  "focus": "#8a5412",
  "ok": "#3a6b42",
  "red": "#ad2d24",
  "red-soft": "rgba(173, 45, 36, 0.08)",
  "red-line": "rgba(173, 45, 36, 0.4)",
  "text": "#302b25",
  "text-2": "#5c554b",
  "text-3": "#625a4f",
  "scrim": "rgba(60, 45, 20, 0.3)",
  "shadow-color": "rgba(70, 50, 20, 0.14)",
};

/** CSS custom-property declarations for a palette, in TOKEN_NAMES order. */
export function cssVars(p: Record<TokenName, string>): string {
  return TOKEN_NAMES.map((k) => `--${k}: ${p[k]};`).join(" ");
}
