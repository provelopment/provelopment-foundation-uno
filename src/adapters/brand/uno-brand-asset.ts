/**
 * Foundation Uno — the bounded reader for branding artwork (`F5`).
 *
 * WHAT THIS IS. The one adapter that looks inside `public/brand/`: it answers whether one declared file exists, and the `src` that serves it. It reads no
 * bytes: the file is served by the ordinary static pipeline, so nothing here can turn a declaration into a content route.
 *
 * WHY IT IS AN ADAPTER. `tests/architecture/u01-boundaries.test.mjs` confines filesystem access to named readers, so "which code can look at a file" is a
 * reviewed list rather than a habit. Confinement is structural: one fixed directory, one file name validated by the contract, no caller-supplied
 * directory, no traversal, and a regular-file check so a directory or a device can never be presented as artwork.
 *
 * WHAT AN ABSENT FILE MEANS. The caller renders the wordmark instead. A missing logo is a presentation fallback, never a broken image and never a Page
 * refusal.
 */
import { statSync } from "node:fs";
import { join } from "node:path";

/** The one directory branding artwork may live in, relative to the project root. */
export const UNO_BRAND_DIRECTORY = "public/brand";

/** The public prefix that serves it. */
export const UNO_BRAND_PUBLIC_PREFIX = "/brand";

/**
 * The artwork types this reader accepts (`F6`), and the media type each one is served as.
 *
 * The allowlist is deliberately a closed map rather than a suffix check: an unknown extension would be served by the static pipeline with a
 * guessed content type, and a browser that guesses differently renders a broken image. `svg` is first because it is what an authored mark
 * almost always is; the raster forms are listed because an owner who supplies one has still supplied artwork.
 */
const UNO_BRAND_MEDIA_TYPES: Readonly<Record<string, string>> = Object.freeze({
  svg: "image/svg+xml",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
});

/** The media type of one accepted artwork name, or `null` when the type is not one this product serves. */
export function unoBrandAssetContentType(path: string): string | null {
  const dot = path.lastIndexOf(".");
  if (dot <= 0 || dot === path.length - 1) return null;
  const extension = path.slice(dot + 1).toLowerCase();
  return UNO_BRAND_MEDIA_TYPES[extension] ?? null;
}

/** One resolved branding asset: the `src` a document may use, or `null` when the declared file is not there. */
export function resolveUnoBrandAsset(root: string, path: string): string | null {
  if (path.length === 0 || path.length > 64) return null;
  if (path.includes("/") || path.includes("\\") || path.includes("..") || path.includes("\u0000")) return null;
  if (unoBrandAssetContentType(path) === null) return null;
  try {
    const info = statSync(join(root, UNO_BRAND_DIRECTORY, path));
    if (!info.isFile() || info.size === 0) return null;
  } catch {
    return null;
  }
  return `${UNO_BRAND_PUBLIC_PREFIX}/${path}`;
}
