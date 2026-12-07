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
import { createHash } from "node:crypto";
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

/**
 * The one filename shape the branding policy admits (`IC3.1`).
 *
 * WHAT WAS WRONG. Two boundaries answered "is this a branding filename?" separately: the responder's rewrite matched any flat
 * lower-case name, and the delivery route accepted whatever the path parameter carried and relied on `proveUnoBrandAsset` to
 * refuse the rest. The reader's checks were sound, but the *admission* decision lived in two places, so the direct address
 * (`/api/brand/<file>`) could be handed a name the public policy declares invalid and only be refused by a deeper layer.
 *
 * THE POLICY IS NOW ONE PREDICATE, in one module, and both boundaries ask it: a single path segment, lower-case, starting with
 * a letter or digit, at most 64 characters, no traversal, and an extension this product actually serves. A name that fails it
 * is refused at the boundary rather than argued about further inside.
 */
const UNO_BRAND_FILE_NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/u;

/** Whether one name is a branding filename this product admits. */
export function isUnoBrandFileName(path: unknown): path is string {
  if (typeof path !== "string" || path.length === 0 || path.length > 64) return false;
  if (!UNO_BRAND_FILE_NAME.test(path)) return false;
  if (path.includes("/") || path.includes("\\") || path.includes("..") || path.includes("\u0000")) return false;
  return unoBrandAssetContentType(path) !== null;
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
      // The signature check is only "this is markup, not a raster": whether the document is *inert artwork* is decided once, by
      // `validateUnoSvgArtwork` over the parsed tree. Two opinions about the same bytes would be one too many.
      const text = head.toString("utf8").replace(/^\uFEFF/u, "").trimStart();
      return text.startsWith("<");
    }
    default:
      return false;
  }
}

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

/**
 * The SVG attributes this product will publish as artwork: a closed, positively defined vocabulary (`IC3.3`).
 *
 * WHY THE ELEMENT LIST ALONE WAS NOT ENOUGH. Refusing unknown *elements* excludes `<script>`, but every executable or fetching
 * instruction an SVG can carry in an **attribute** was previously caught by pattern — `on…=` by a prefix, a reference by its
 * value. A pattern is a list of the shapes someone thought of. A closed attribute vocabulary is the positive form of the same
 * rule: a name is admitted because it is on this list, so `onbegin`, `onrepeat`, `externalResourcesRequired` or anything
 * invented later is refused because it is *not* here.
 *
 * The two prefixes are admitted deliberately. `aria-…` carries an accessibility string and `data-…` carries an author string;
 * neither can fetch, execute or nest anything. Every other name — including `xlink:href`, which is listed literally — must
 * appear below.
 */
const UNO_SVG_INERT_ATTRIBUTES = new Set([
  // Namespace binding and document identity.
  "xmlns",
  "xmlns:xlink",
  "version",
  "id",
  "class",
  "style",
  "role",
  // Geometry.
  "viewBox",
  "preserveAspectRatio",
  "width",
  "height",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "points",
  "d",
  "pathLength",
  "transform",
  "gradientTransform",
  "gradientUnits",
  "spreadMethod",
  "offset",
  // Paint.
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "opacity",
  "color",
  "display",
  "visibility",
  "stop-color",
  "stop-opacity",
  "patternUnits",
  "patternContentUnits",
  "patternTransform",
  // Clipping, masking and markers.
  "clip-path",
  "clip-rule",
  "clipPathUnits",
  "mask",
  "maskUnits",
  "filter",
  "filterUnits",
  "marker-start",
  "marker-mid",
  "marker-end",
  "markerWidth",
  "markerHeight",
  "markerUnits",
  "orient",
  "refX",
  "refY",
  // Text, for a mark that draws its own word.
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-anchor",
  "letter-spacing",
  // References, validated by value below.
  "href",
  "xlink:href",
  "src",
  "aria-label",
  "aria-labelledby",
  "aria-hidden",
  "aria-describedby",
  "focusable",
]);

/** True when an attribute name is in the closed vocabulary, or an inert authoring/accessibility prefix. */
function isInertAttributeName(name: string): boolean {
  return UNO_SVG_INERT_ATTRIBUTES.has(name) || name.startsWith("aria-") || name.startsWith("data-");
}

/** The one namespace an SVG root must declare. A document in any other namespace is not artwork. */
const UNO_SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** An inert embedded raster: a data URI of a type that cannot carry script. `data:image/svg+xml` is deliberately absent. */
const INERT_DATA_IMAGE = /^data:image\/(?:png|jpe?g|webp|avif|gif)[;,]/u;

/** The attributes whose value is a reference the renderer will interpret. */
const UNO_SVG_REFERENCE_ATTRIBUTES = new Set(["href", "xlink:href", "src"]);

/** Why one document is not inert artwork. Each name is a distinct parser boundary. */
export type UnoSvgRefusal =
  | "svg:unterminated-document"
  | "svg:declaration"
  | "svg:processing-instruction"
  | "svg:doctype"
  | "svg:cdata"
  | "svg:malformed-tag"
  | "svg:malformed-attribute"
  | "svg:duplicate-attribute"
  | "svg:unbalanced"
  | "svg:multiple-roots"
  | "svg:no-root"
  | "svg:root-not-svg"
  | "svg:namespace"
  | "svg:element-not-inert"
  | "svg:attribute-not-inert"
  | "svg:reference"
  | "svg:executable-value"
  | "svg:stylesheet";

/**
 * The restricted-document validator's entry point (`IC3.3`): true exactly when `validateUnoSvgArtwork` accepts the document.
 */
/** One parsed element of the restricted document. */
interface UnoSvgElement {
  readonly name: string;
  readonly attributes: ReadonlyMap<string, string>;
  readonly children: readonly UnoSvgElement[];
  readonly text: string;
}

/** The outcome of parsing one document. */
type UnoSvgParse = { readonly ok: true; readonly root: UnoSvgElement } | { readonly ok: false; readonly reason: UnoSvgRefusal };

/** A name this restricted grammar admits for an element or an attribute. */
const RESTRICTED_NAME = /^[A-Za-z_][\w.:-]*/u;

/** True when a reference value — in an attribute or in a stylesheet — is inert. */
function isInertReference(value: string): boolean {
  const target = value.trim();
  if (target.startsWith("#")) return true;
  return INERT_DATA_IMAGE.test(target);
}

/**
 * The inert styling subset (`IC3.3`).
 *
 * A `<style>` element and a `style` attribute are admitted, because a mark that draws its own word needs paint. What a stylesheet
 * may contain is a **closed subset**: every at-rule is refused (`@import` fetches, `@font-face` fetches, `@namespace` rebinds), as
 * are the historical executable forms (`expression(`, `behavior:`, `-moz-binding`) and the `javascript:` scheme. Every `url(...)`
 * must be an internal fragment or an inert raster payload, so a stylesheet cannot make the product's own Page fetch from a third
 * party.
 */
function stylingIsInert(text: string): boolean {
  const lowered = text.toLowerCase();
  for (const refused of ["@import", "@font-face", "@namespace", "expression(", "behavior:", "-moz-binding", "javascript:"]) {
    if (lowered.includes(refused)) return false;
  }
  for (const match of lowered.matchAll(/url\(\s*["']?([^"')]*)/gu)) {
    if (!isInertReference(match[1] ?? "")) return false;
  }
  return true;
}

/**
 * Parse one bounded SVG document with a restricted, non-resolving grammar (`IC3.3`).
 *
 * WHY A PARSER RATHER THAN PATTERNS. The previous judgement was a set of regular expressions over the raw text, and a pattern
 * cannot see structure: it cannot tell `<g><path/></g>` from a document ending in a stray `</svg>`, it cannot tell an attribute
 * of an element from text inside a comment, and every rule it states is one someone thought of. This reads the document once,
 * builds its element tree, and judges the tree.
 *
 * NOTHING IS RESOLVED OR EXECUTED. There is no DTD reader, no parameter-entity expansion, no external resolution and no network.
 * The constructs that would need any of them — `<!DOCTYPE`, an entity declaration, a CDATA section, any `<!…>` at all — are
 * refused outright rather than half-supported.
 *
 * THE GRAMMAR. A byte-order mark, then at most one `<?xml … ?>` declaration as the very first construct, then comments and
 * whitespace. Every tag well-formed, every attribute named by the restricted name grammar, every value quoted, no duplicate
 * attribute on one element. One document element, balanced nesting, no stray end tag.
 */
function parseRestrictedSvg(source: string): UnoSvgParse {
  const text = source.replace(/^\uFEFF/u, "");
  let index = 0;
  let sawDeclaration = false;
  let rootsSeen = 0;
  let completedRoot: UnoSvgElement | null = null;

  /** One element while its children are still being read. */
  interface Open {
    readonly name: string;
    readonly attributes: Map<string, string>;
    readonly children: UnoSvgElement[];
    text: string;
  }
  const stack: Open[] = [];

  /** Finish one open element: its children are complete. */
  const close = (open: Open): UnoSvgElement => ({
    name: open.name,
    attributes: open.attributes,
    children: open.children,
    text: open.text,
  });

  /** The innermost open element, if any. */
  const top = (): Open | undefined => stack[stack.length - 1];

  /** Attach a finished element to its parent, or record it as the document element. */
  const attach = (element: UnoSvgElement) => {
    const parent = top();
    if (parent === undefined) completedRoot = element;
    else parent.children.push(element);
  };

  while (index < text.length) {
    const open = text.indexOf("<", index);
    if (open < 0) {
      const parent = top();
      if (parent !== undefined) parent.text += text.slice(index);
      index = text.length;
      break;
    }
    const parent = top();
    if (open > index && parent !== undefined) parent.text += text.slice(index, open);
    index = open;

    if (text.startsWith("<!--", index)) {
      const end = text.indexOf("-->", index + 4);
      if (end < 0) return { ok: false, reason: "svg:unterminated-document" };
      index = end + 3;
      continue;
    }
    if (text.startsWith("<![CDATA[", index)) return { ok: false, reason: "svg:cdata" };
    if (text.startsWith("<!", index)) return { ok: false, reason: "svg:doctype" };
    if (text.startsWith("<?", index)) {
      const end = text.indexOf("?>", index + 2);
      if (end < 0) return { ok: false, reason: "svg:unterminated-document" };
      if (!/^xml(?:\s|$)/iu.test(text.slice(index + 2, end).trim())) {
        return { ok: false, reason: "svg:processing-instruction" };
      }
      if (sawDeclaration || rootsSeen > 0) return { ok: false, reason: "svg:declaration" };
      sawDeclaration = true;
      index = end + 2;
      continue;
    }
    index += 1; // the '<'
    const closing = text[index] === "/";
    if (closing) index += 1;
    const nameMatch = RESTRICTED_NAME.exec(text.slice(index));
    if (nameMatch === null) return { ok: false, reason: "svg:malformed-tag" };
    const name = nameMatch[0];
    index += name.length;

    if (closing) {
      while (index < text.length && /\s/u.test(text[index] as string)) index += 1;
      if (text[index] !== ">") return { ok: false, reason: "svg:malformed-tag" };
      index += 1;
      const current = stack.pop();
      if (current === undefined || current.name !== name) return { ok: false, reason: "svg:unbalanced" };
      attach(close(current));
      continue;
    }

    const attributes = new Map<string, string>();
    let selfClose = false;
    for (;;) {
      let sawSpace = false;
      while (index < text.length && /\s/u.test(text[index] as string)) {
        index += 1;
        sawSpace = true;
      }
      if (index >= text.length) return { ok: false, reason: "svg:unterminated-document" };
      if (text[index] === ">") {
        index += 1;
        break;
      }
      if (text.startsWith("/>", index)) {
        index += 2;
        selfClose = true;
        break;
      }
      if (!sawSpace) return { ok: false, reason: "svg:malformed-attribute" };
      const attributeMatch = RESTRICTED_NAME.exec(text.slice(index));
      if (attributeMatch === null) return { ok: false, reason: "svg:malformed-attribute" };
      const attribute = attributeMatch[0];
      index += attribute.length;
      while (index < text.length && /\s/u.test(text[index] as string)) index += 1;
      if (text[index] !== "=") return { ok: false, reason: "svg:malformed-attribute" };
      index += 1;
      while (index < text.length && /\s/u.test(text[index] as string)) index += 1;
      const quote = text[index];
      if (quote !== '"' && quote !== "'") return { ok: false, reason: "svg:malformed-attribute" };
      index += 1;
      const end = text.indexOf(quote, index);
      if (end < 0) return { ok: false, reason: "svg:unterminated-document" };
      if (attributes.has(attribute)) return { ok: false, reason: "svg:duplicate-attribute" };
      attributes.set(attribute, text.slice(index, end));
      index = end + 1;
    }

    if (stack.length === 0) {
      rootsSeen += 1;
      if (rootsSeen > 1) return { ok: false, reason: "svg:multiple-roots" };
    }
    if (selfClose) {
      attach({ name, attributes, children: [], text: "" });
      continue;
    }
    stack.push({ name, attributes, children: [], text: "" });
  }

  if (stack.length > 0) return { ok: false, reason: "svg:unbalanced" };
  if (completedRoot === null) return { ok: false, reason: "svg:no-root" };
  return { ok: true, root: completedRoot };
}

/**
 * Whether an SVG document is **inert artwork**, decided positively over its parsed structure (`IC3.3`).
 *
 *  1. **A real, single, balanced document.** `parseRestrictedSvg` must accept it: one root, complete nesting, no stray end tag,
 *     no declaration but the leading one, no DOCTYPE, no entity, no CDATA, no other processing instruction.
 *  2. **The root is `svg` in the SVG namespace.** A different element, or the same element in another namespace, is not artwork.
 *  3. **Every element and every attribute is on the closed vocabularies.** `on…` handlers, `externalResourcesRequired` and anything
 *     invented later are refused because they are not listed; `<script>`, `<foreignObject>`, `<image>` and every animation element
 *     are refused for the same reason.
 *  4. **Every interpreted reference is inert**, in an attribute or in stylesheet text, and stylesheet text is a closed subset.
 *
 * The trusted immutable deployment-tree assumption is stated where it belongs: a release's `public/brand/` is fixed bytes copied
 * from an audited tree, so this policy is about *what* may be published, not about surviving an author who rewrites the file
 * mid-read (the one-read proof above already answers that).
 */
export function validateUnoSvgArtwork(text: string): { readonly ok: boolean; readonly reason: UnoSvgRefusal | null } {
  const parsed = parseRestrictedSvg(text);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  if (parsed.root.name !== "svg") return { ok: false, reason: "svg:root-not-svg" };
  if ((parsed.root.attributes.get("xmlns") ?? "") !== UNO_SVG_NAMESPACE) {
    return { ok: false, reason: "svg:namespace" };
  }

  /** Judge one element's own names, attributes and references, then its children. */
  const judge = (element: UnoSvgElement): UnoSvgRefusal | null => {
    if (!UNO_SVG_INERT_ELEMENTS.has(element.name)) return "svg:element-not-inert";
    for (const [name, value] of element.attributes) {
      if (!isInertAttributeName(name)) return "svg:attribute-not-inert";
      if (/javascript:/iu.test(value) || /expression\(/iu.test(value)) return "svg:executable-value";
      if (UNO_SVG_REFERENCE_ATTRIBUTES.has(name)) {
        if (!isInertReference(value)) return "svg:reference";
        continue;
      }
      // A presentation attribute may carry a `url(...)` reference — `fill="url(#gradient)"`, `clip-path="url(#clip)"`.
      if (/url\(/iu.test(value) && !stylingIsInert(value)) return "svg:stylesheet";
      if (name === "style" && !stylingIsInert(value)) return "svg:stylesheet";
    }
    if (element.name === "style" && !stylingIsInert(element.text)) return "svg:stylesheet";
    for (const child of element.children) {
      const reason = judge(child);
      if (reason !== null) return reason;
    }
    return null;
  };

  const verdict = judge(parsed.root);
  return verdict === null ? { ok: true, reason: null } : { ok: false, reason: verdict };
}

/** The restricted-document validator's entry point: true exactly when the document is inert artwork. */
function svgIsInert(text: string): boolean {
  return validateUnoSvgArtwork(text).ok;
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
  // `IC3.1`: admission is the shared policy, asked once, here and at the route. A name the policy declares invalid never
  // reaches the filesystem.
  if (!isUnoBrandFileName(path)) return null;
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
  if (proveUnoBrandAsset(root, path) === null) return null;
  // `M1`: a stable artwork URL is also a stable *cache* identity, so a browser that visited this origin before a replacement
  // kept showing the previous mark from `/brand/<file>` while a fresh profile showed the new one. The file is unchanged and the
  // mediation above is unchanged; only the declared address now carries the digest of the exact bytes it names, so a replaced
  // artwork is a different URL and a previously visited profile cannot serve the superseded one.
  const version = unoBrandAssetVersion(root, path);
  const suffix = version === null ? "" : `?v=${version}`;
  return `${UNO_BRAND_PUBLIC_PREFIX}/${path}${suffix}`;
}

/** One memoised artwork digest per absolute path: the file is immutable inside a deployment, and hashing it once is enough. */
const UNO_BRAND_VERSIONS = new Map<string, string | null>();

/** The first twelve hexadecimal characters of the delivered artwork's SHA-256, or `null` when the bytes cannot be proved. */
export function unoBrandAssetVersion(root: string, path: string): string | null {
  const key = `${root}\u0000${path}`;
  const known = UNO_BRAND_VERSIONS.get(key);
  if (known !== undefined) return known;
  const asset = readUnoBrandAsset(root, path);
  const version = asset === null ? null : createHash("sha256").update(asset.bytes).digest("hex").slice(0, 12);
  UNO_BRAND_VERSIONS.set(key, version);
  return version;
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
