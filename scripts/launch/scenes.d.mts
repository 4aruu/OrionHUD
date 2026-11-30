// Types for scenes.mjs, so TypeScript tests can import it.

export type GlowVariant = 1 | 2 | 3 | 4 | 5;

export interface StoreShot {
  file: string;
  title: string;
  subtitle: string;
  variant: GlowVariant;
  wide?: boolean;
  light?: boolean;
  fit?: boolean;
}

export const ICON_DATA_URL: string;
export const THIRD_PARTY_BRANDS: readonly string[];
export const STORE_SHOTS: readonly StoreShot[];
export const PROMO_FILE: string;
export const PROMO_TAGLINE: string;
export const BUSYWORK: readonly string[];
export const POST_LAYOUT: Readonly<{ width: number; height: number; panelTop: number; panelMax: number }>;

export function glassBackground(variant: GlowVariant): string;

export function storeFrame(args: {
  title: string;
  subtitle: string;
  src: string;
  variant: GlowVariant;
  wide?: boolean;
  light?: boolean;
  fit?: boolean;
}): string;

export function promoTile(): string;

export function postScene(args: { src: string }): string;

export function ogCard(): string;

export function panelOnly(args: { src: string }): string;
