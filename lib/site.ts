/**
 * Resolves the site's absolute base URL for metadata, robots and the sitemap.
 *
 * This must never throw. A bad or blank value here fails the whole production
 * build at "collect page data" — an empty `NEXT_PUBLIC_SITE_URL` (easy to
 * create by adding the variable in Vercel and leaving the value blank) is not
 * caught by `??`, which only falls back on null/undefined, so `new URL("")`
 * blows up. Everything below is defensive on purpose.
 *
 * Resolution order:
 *   1. NEXT_PUBLIC_SITE_URL   — your custom domain, if you've set one
 *   2. VERCEL_PROJECT_PRODUCTION_URL — the stable production domain
 *   3. VERCEL_URL             — the per-deployment preview domain
 *   4. http://localhost:3000  — local development
 */

const FALLBACK = "http://localhost:3000";

function normalise(value: string | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;

  // Vercel supplies bare hostnames ("my-app.vercel.app"), not full URLs.
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  try {
    const url = new URL(withProtocol);
    if (!url.hostname) return null;
    // Strip any trailing slash so callers can safely concatenate paths.
    return url.origin;
  } catch {
    return null;
  }
}

export function getSiteUrl(): string {
  return (
    normalise(process.env.NEXT_PUBLIC_SITE_URL) ??
    normalise(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normalise(process.env.VERCEL_URL) ??
    FALLBACK
  );
}

/** `metadataBase` wants a URL object; this one is always constructible. */
export function getSiteUrlObject(): URL {
  try {
    return new URL(getSiteUrl());
  } catch {
    return new URL(FALLBACK);
  }
}
