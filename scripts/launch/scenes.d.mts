// Types for scenes.mjs, so TypeScript tests can import it.

export type GlowVariant = 1 | 2 | 3 | 4 | 5;

export interface StoreShot {
  file: string;
  title: string;
  subtitle: string;
  variant: GlowVariant;
  wide?: boolean;
  light?: boolean;
}

export const ICON_DATA_URL: string;
export const STORE_SHOTS: readonly StoreShot[];
export const PROMO_FILE: string;
export const PROMO_TAGLINE: string;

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
