// WCAG contrast helpers shared by the palette tests (test/theme.test.ts) and the landing page
// tests (test/site.test.ts).

export type Rgba = [number, number, number, number];

/** Parses #rgb, #rrggbb, rgb() and rgba() colours; anything else throws. */
export function parse(c: string): Rgba {
  const hex6 = /^#([0-9a-f]{6})$/i.exec(c);
  if (hex6) {
    const n = parseInt(hex6[1]!, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const hex3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);
  if (hex3) return [parseInt(hex3[1]! + hex3[1]!, 16), parseInt(hex3[2]! + hex3[2]!, 16), parseInt(hex3[3]! + hex3[3]!, 16), 1];
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(c);
  if (!m) throw new Error(`unparseable colour ${c}`);
  return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
}

/** `fg` (possibly translucent) composited over an opaque `base`. */
export function over(fg: Rgba, base: Rgba): Rgba {
  const a = fg[3];
  return [0, 1, 2].map((i) => fg[i]! * a + base[i]! * (1 - a)).concat(1) as Rgba;
}

export function luminance([r, g, b]: Rgba): number {
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio of `fg` (composited over `bg` first) against an opaque `bg`. */
export function contrast(fg: Rgba, bg: Rgba): number {
  const a = luminance(over(fg, bg));
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
