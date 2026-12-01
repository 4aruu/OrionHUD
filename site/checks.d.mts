export const SITE_ORIGIN: string;
export const ALLOWED_ORIGINS: Set<string>;
export function refs(html: string): string[];
export function allowedRef(ref: string): boolean;
export function checkSite(dist: string): string[];
