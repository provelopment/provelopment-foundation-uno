/**
 * Foundation Uno — the bounded reader for branding artwork (`F5`, completed by `F6.9`).
 *
 * WHAT THIS IS. The one adapter that looks inside `public/brand/`: it answers whether one declared file exists, what media type it really
 * is, and the `src` that serves it.
 *
 * WHAT "CONFINEMENT" MEANS HERE, CONCRETELY. The declaration may only name a file, inside one directory, of a type this product serves —
 * and the reader proves all three against the *filesystem*, not against the string:
 *
 *  - **A symlink is not artwork.** The file is examined with `lstat`, so a link is refused rather than followed. Nothing in this zone can
 *    point at another directory's file, a mounted secret or a sibling installation's content, however the declaration is spelled.
 *  - **The resolved path must still be inside the zone.** The candidate is resolved with `realpath` and compared against the zone's own real
 *    path, so a linked directory (a junction on Windows) cannot carry a file name out of the directory it claims to be in.
 *  - **A regular, non-empty file.** A directory, a device, a FIFO or a zero-byte file is refused: a zero-byte file renders as a broken image,
 *    and a device is not a picture at all.
 *  - **The bytes must be the artwork the name claims.** The first bytes are read and compared with the signature of the declared type, so a
 *    `.png` that is really a script, an HTML page or a different image is refused. An SVG carrying a `<script>` element is refused too:
 *    served as an image it would not run, but navigated directly it would, and brand artwork has no business carrying code.
 *
 * WHAT IT IS NOT. It reads no more than the signature window, never serves bytes itself (the ordinary static pipeline does that), never
 * accepts a caller-supplied directory, and never turns a declaration into a content route. An absent or refused file renders the word mark:
 * a missing logo is a presentation fallback, never a Page refusal.
 */
import { closeSync, lstatSync, openSync, readSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";

/** The one directory branding artwork may live in, relative to the project root. */
export const UNO_BRAND_DIRECTORY = "public/brand";

/** The public prefix that serves it. */
export const UNO_BRAND_PUBLIC_PREFIX = "/brand";

/**
 * The ceiling for one piece of artwork, and the window scanned for a script element.
 *
 * A brand mark is a few kilobytes. The ceiling keeps this reader bounded on a file an operator may not have authored, and the whole file is
 * scanned inside it because an SVG's script can appear anywhere in the document, not only in its first bytes.
 */
const ARTWORK_SCAN_BYTES = 256 * 1024;

/**
 * The artwork types this reader accepts, and the media type each one is served as.
 *
 * The allowlist is a closed map rather than a suffix check: an unknown extension would be served by the static pipeline with a guessed
 * content type, and a browser that guesses differently renders something other than the author's mark.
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


/** True when the leading bytes are the raster or vector form the extension claims. */
function signatureMatches(extension: string, head: Buffer): boolean {
  switch (extension) {
    case "png":
      return head.length >= 8 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case "jpg":
    case "jpeg":
      return head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    case "webp":
      return (
        head.length >= 12 &&
        head.subarray(0, 4).toString("latin1") === "RIFF" &&
        head.subarray(8, 12).toString("latin1") === "WEBP"
      );
    case "avif":
      // ISO-BMFF: a box length, then `ftyp`, then a brand within the signature window.
      return (
        head.length >= 12 &&
        head.subarray(4, 8).toString("latin1") === "ftyp" &&
        head.subarray(8, 32).toString("latin1").includes("avif")
      );
    case "svg": {
      // An SVG document may open with a byte-order mark, a comment, an XML declaration or an SVG doctype before its root element. Any other
      // doctype is a document that is not artwork, and a script element — anywhere in the file — is code this zone has no business carrying:
      // served as an image a script would not run, but a visitor who navigates to the file would run it.
      const text = head.toString("utf8").replace(/^\uFEFF/u, "").trimStart();
      const opensAsMarkup =
        text.startsWith("<svg") ||
        text.startsWith("<?xml") ||
        text.startsWith("<!--") ||
        /^<!doctype\s+svg[\s>]/iu.test(text);
      return opensAsMarkup && !/<script/iu.test(head.toString("utf8"));
    }
    default:
      return false;
  }
}

/** The leading window of one file, or `null` when it cannot be read within the ceiling. */
function readSignature(path: string): Buffer | null {
  let handle: number | undefined;
  try {
    handle = openSync(path, "r");
    const buffer = Buffer.alloc(ARTWORK_SCAN_BYTES);
    const read = readSync(handle, buffer, 0, ARTWORK_SCAN_BYTES, 0);
    return buffer.subarray(0, read);
  } catch {
    return null;
  } finally {
    if (handle !== undefined) closeSync(handle);
  }
}

/**
 * Resolve one declared branding asset to a servable `src`, or `null`.
 *
 * Every refusal is `null`, because a declaration that cannot be served is a presentation fallback rather than a Page refusal. The zone is
 * resolved first: when it does not exist, nothing inside it can.
 */
export function resolveUnoBrandAsset(root: string, path: string): string | null {
  if (path.length === 0 || path.length > 64) return null;
  if (path.includes("/") || path.includes("\\") || path.includes("..") || path.includes("\u0000")) return null;
  if (unoBrandAssetContentType(path) === null) return null;

  const zone = join(root, UNO_BRAND_DIRECTORY);
  let zoneReal: string;
  try {
    zoneReal = realpathSync(zone);
    if (!statSync(zoneReal).isDirectory()) return null;
  } catch {
    return null;
  }

  const candidate = join(zone, path);
  try {
    // `lstat`, not `stat`: a link is refused rather than followed, so a declaration cannot borrow another file's bytes.
    const info = lstatSync(candidate);
    if (info.isSymbolicLink() || !info.isFile() || info.size === 0) return null;
    // Bounded: a file larger than the scan ceiling cannot be scanned in full, so it is refused rather than half-checked.
    if (info.size > ARTWORK_SCAN_BYTES) return null;
    // Defence in depth: whatever that entry is, its real path must still be inside the zone's real path.
    const real = realpathSync(candidate);
    const separator = process.platform === "win32" ? "\\" : "/";
    const prefix = zoneReal.endsWith(separator) ? zoneReal : `${zoneReal}${separator}`;
    if (!real.startsWith(prefix)) return null;
    const head = readSignature(real);
    if (head === null) return null;
    const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
    if (!signatureMatches(extension, head)) return null;
  } catch {
    return null;
  }
  return `${UNO_BRAND_PUBLIC_PREFIX}/${path}`;
}
