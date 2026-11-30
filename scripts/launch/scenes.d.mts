// Types for scenes.mjs, so TypeScript tests can import it.

export type GlowVariant = 1 | 2 | 3 | 4 | 5;

export const ICON_DATA_URL: string;

export function glassBackground(variant: GlowVariant): string;

export function storeFrame(args: {
  title: string;
  subtitle: string;
  src: string;
  variant: GlowVariant;
  wide?: boolean;
  light?: boolean;
}): string;

export function promoTile(): string;
