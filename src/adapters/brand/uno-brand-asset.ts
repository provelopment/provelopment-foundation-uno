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

/**
 * Whether an SVG document is **inert**: markup, and nothing that could run, fetch or escape.
 *
 * WHAT IS REFUSED, AND WHY EACH ONE MATTERS.
 *
 *  - `<script>`, `javascript:` and every `on…=` handler: an SVG served as an image does not run them, but a visitor who *navigates* to the file
 *    does. The product cannot stop a visitor opening the file, so it refuses to publish one that would run.
 *  - `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, `<audio>`, `<video>`: each nests a document the file's author does not own.
 *  - `<!ENTITY>`: an internal entity declaration is how an SVG is made to expand without bound, or to read a local file.
 *  - any `href`/`src`/`xlink:href` that is absolute or protocol-relative: a mark that fetches from elsewhere tells a third party every time the
 *    Page is rendered. A `#fragment` (an internal reference) and a `data:image/…` payload (inert bytes) stay usable.
 *
 * The judgement is deliberately conservative: brand artwork is a picture of a logo, and a picture does not need any of the above.
 */
/**
 * The SVG elements this product will publish as artwork: a closed, positively defined vocabulary.
 *
 * A picture of a logo is geometry, paint and a title. Everything an SVG can *do* — run code, nest a document, fetch a resource,
 * animate, embed a raster — sits outside this list, so an unknown element is refused rather than reasoned about. The list is
 * additive: a new decorative primitive is admitted here deliberately, never inferred from a file name.
 */
const UNO_SVG_INERT_ELEMENTS = new Set([
  "svg",
  "g",
  "defs",
  "symbol",
  "use",
  "title",
  "desc",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
  "mask",
  "pattern",
  "style",
]);

/** The one namespace an SVG root must declare. A document in any other namespace is not artwork. */
const UNO_SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** An inert embedded raster: a data URI of a type that cannot carry script. `data:image/svg+xml` is deliberately absent. */
const INERT_DATA_IMAGE = /^data:image\/(?:png|jpe?g|webp|avif|gif)[;,]/u;

/**
 * Whether an SVG document is **inert artwork**, decided positively rather than by a list of things to fear.
 *
 * THE POLICY, IN ORDER. Each step refuses on its own, and the first step is the one the earlier version lacked: a document must
 * **be** an SVG before any other rule about it is meaningful.
 *
 *  1. **A real SVG document root.** After an optional byte-order mark, an optional leading XML declaration, optional comments and
 *     whitespace, the root element must be `<svg …>` and must declare `xmlns="http://www.w3.org/2000/svg"`. Arbitrary XML, HTML, a
 *     fragment without a root and a different namespace are all refused — the blacklist this replaces accepted any of them.
 *  2. **No document-level declarations.** A `<!DOCTYPE` or `<!ENTITY` is refused outright: artwork needs neither, and both are how an
 *     SVG is made to expand without bound or reach a local file. A processing instruction anywhere but the leading XML declaration is
 *     refused too.
 *  3. **Only inert elements.** Every element name must be in `UNO_SVG_INERT_ELEMENTS`. That single rule excludes `<script>`,
 *     `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, `<audio>`, `<video>`, `<handler>`, `<image>`, every animation element and
 *     anything invented later — without a list that has to be extended for each new threat.
 *  4. **No executable attribute.** Every `on…=` handler is refused, and so is a `javascript:` value anywhere.
 *  5. **No fetching reference.** A `href`/`xlink:href`/`src` value, or a CSS `url(...)`, must be an internal `#fragment` or an inert
 *     `data:image/…` payload; `@import` is refused. Stylesheet text is otherwise allowed, because a `<style>` element is not a fetch
 *     on its own — only the references inside it are.
 *
 * The trusted immutable deployment-tree assumption is stated where it belongs: a release's `public/brand/` is fixed bytes copied from
 * an audited tree, so this policy is about *what* may be published, not about surviving an author who rewrites the file mid-read (the
 * one-read proof above already answers that).
 */
function svgIsInert(text: string): boolean {
  const source = text.replace(/^\uFEFF/u, "");
  const lowered = source.toLowerCase();

  // (2) Document-level declarations are refused wherever they appear.
  if (lowered.includes("<!doctype") || lowered.includes("<!entity")) return false;

  // (1) The prolog: whitespace, comments and at most one leading XML declaration, then the SVG root.
  let index = 0;
  let sawXmlDeclaration = false;
  for (;;) {
    while (index < source.length && /\s/u.test(source[index] as string)) index += 1;
    if (source.startsWith("<!--", index)) {
      const end = source.indexOf("-->", index + 4);
      if (end < 0) return false;
      index = end + 3;
      continue;
    }
    if (!sawXmlDeclaration && source.startsWith("<?xml", index)) {
      const end = source.indexOf("?>", index + 5);
      if (end < 0) return false;
      index = end + 2;
      sawXmlDeclaration = true;
      continue;
    }
    break;
  }
  // Any other processing instruction, anywhere in the document, is refused.
  if (source.indexOf("<?", index) >= 0) return false;
  const root = /^<svg\b[^>]*>/u.exec(source.slice(index));
  if (root === null) return false;
  const declaresNamespace =
    root[0].includes(`xmlns="${UNO_SVG_NAMESPACE}"`) || root[0].includes(`xmlns='${UNO_SVG_NAMESPACE}'`);
  if (!declaresNamespace) return false;

  // (3) Every element name is in the inert vocabulary. `svg:`-free names only; a foreign prefix is not a picture primitive.
  for (const [, name] of source.matchAll(/<\s*\/?\s*([A-Za-z][\w:.-]*)/gu)) {
    if (!UNO_SVG_INERT_ELEMENTS.has(name as string)) return false;
  }

  // (4) No executable attribute or scheme.
  if (/[\s"'/]on[a-z]+\s*=/u.test(lowered)) return false;
  if (lowered.includes("javascript:")) return false;

  // (5) No fetching reference: an internal fragment or an inert raster payload only.
  for (const [, value] of lowered.matchAll(/(?:href|xlink:href|src)\s*=\s*["']([^"']*)["']/gu)) {
    const target = (value ?? "").trim();
    if (target.startsWith("#") || INERT_DATA_IMAGE.test(target)) continue;
    return false;
  }
  if (lowered.includes("@import")) return false;
  for (const [, value] of lowered.matchAll(/url\(\s*["']?([^"')]*)/gu)) {
    const target = (value ?? "").trim();
    if (target.startsWith("#") || INERT_DATA_IMAGE.test(target)) continue;
    return false;
  }
  return true;
}
/**
 * Read one candidate file **once**, bounded, and answer exactly those bytes.
 *
 * `A1.1`: there is one read. The former pair — a signature window, then a second full read for delivery — validated one set of bytes and handed
 * over another, so a file replaced between the two reads was delivered unproved. Here the buffer that is checked is the buffer that is served.
 *
 * The allocation is one byte over the ceiling so an oversized file is detected by the read itself rather than by a truncation: a file that grew
 * after `lstat` is refused, never delivered in part.
 */
function readBounded(path: string): Buffer | null {
  let handle: number | undefined;
  try {
    handle = openSync(path, "r");
    const buffer = Buffer.alloc(ARTWORK_SCAN_BYTES + 1);
    const read = readSync(handle, buffer, 0, ARTWORK_SCAN_BYTES + 1, 0);
    if (read > ARTWORK_SCAN_BYTES) return null;
    return buffer.subarray(0, read);
  } catch {
    return null;
  } finally {
    if (handle !== undefined) closeSync(handle);
  }
}

/**
 * Prove one declared branding asset against the filesystem and answer the bytes that proof accepted, or `null`.
 *
 * This is the single proof both the reference (`resolveUnoBrandAsset`) and the delivery route (`readUnoBrandAsset`) use, so a file that a Page
 * may reference is exactly a file that may be delivered — there is no second opinion for an operator to discover by experiment, and no second
 * read for a hostile file to exploit.
 */
function proveUnoBrandAsset(root: string, path: string): { readonly bytes: Buffer; readonly type: string } | null {
  if (path.length === 0 || path.length > 64) return null;
  if (path.includes("/") || path.includes("\\") || path.includes("..") || path.includes("\u0000")) return null;
  const type = unoBrandAssetContentType(path);
  if (type === null) return null;

  const zone = join(root, UNO_BRAND_DIRECTORY);
  let zoneReal: string;
  try {
    // `A1.1`: the zone itself is refused when it is a link. The product creates this directory; a link in its place is not artwork an operator
    // dropped in, it is a redirection of the whole zone, and confinement to a redirected root would confine nothing that matters.
    if (lstatSync(zone).isSymbolicLink()) return null;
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
    // Bounded before it is opened: a file larger than the ceiling cannot be scanned in full, so it is refused rather than half-checked.
    if (info.size > ARTWORK_SCAN_BYTES) return null;
    // Defence in depth: whatever that entry is, its real path must still be inside the zone's real path.
    const real = realpathSync(candidate);
    const separator = process.platform === "win32" ? "\\" : "/";
    const prefix = zoneReal.endsWith(separator) ? zoneReal : `${zoneReal}${separator}`;
    if (!real.startsWith(prefix)) return null;
    // One read, and every following judgement is made about the bytes in hand.
    const bytes = readBounded(real);
    if (bytes === null || bytes.length === 0) return null;
    const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
    if (!signatureMatches(extension, bytes)) return null;
    // `F6.13`: the *delivered* bytes must be inert too. An SVG that would run or fetch is not artwork, whether or not a Page names it.
    if (extension === "svg" && !svgIsInert(bytes.toString("utf8"))) return null;
    return { bytes, type };
  } catch {
    return null;
  }
}

/**
 * Resolve one declared branding asset to a servable `src`, or `null`.
 *
 * Every refusal is `null`, because a declaration that cannot be served is a presentation fallback rather than a Page refusal. The zone is
 * resolved first: when it does not exist, nothing inside it can.
 */
export function resolveUnoBrandAsset(root: string, path: string): string | null {
  return proveUnoBrandAsset(root, path) === null ? null : `${UNO_BRAND_PUBLIC_PREFIX}/${path}`;
}

/** The bytes and media type of one proven asset, for the one route that delivers them. */
export interface UnoBrandAssetDelivery {
  readonly bytes: Buffer;
  readonly type: string;
}

/**
 * Read one branding asset for delivery, or `null` when it may not be delivered.
 *
 * `F6.13`/`A1.1`: this is what makes the delivery surface safe. The static pipeline would hand any file in the directory to any caller, verbatim
 * and with a content type guessed from its name; this path hands over the *exact bytes the proof accepted* — a regular, bounded, non-link file
 * inside a zone that is not itself a link, bytes that match the type the name claims, and, for an SVG, no script, no handler, no nested document,
 * no external reference and no entity declaration. The caller receives the same buffer that was checked, not a fresh read of the same name.
 */
export function readUnoBrandAsset(root: string, path: string): UnoBrandAssetDelivery | null {
  const proven = proveUnoBrandAsset(root, path);
  if (proven === null) return null;
  return Object.freeze({ bytes: proven.bytes, type: proven.type });
}
