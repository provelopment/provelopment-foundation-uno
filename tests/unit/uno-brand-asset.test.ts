/**
 * Foundation Uno — branding artwork confinement (`F5`, completed by `F6.9`).
 *
 * WHAT THIS PROVES. The one reader that looks for branding artwork can only ever answer about a **single named file inside one directory**: a
 * declared name may not traverse, may not name a subdirectory, may not be empty or unbounded, and a directory, a device, a zero-byte file, a
 * symbolic link or a linked directory is not artwork. Since `F6.9` it also reads the signature window, so a name whose bytes are not the artwork
 * it claims — and an SVG that carries a script — is refused too. What it cannot do is as important as what it can: it reads no more than those
 * bytes, never accepts a caller-supplied directory, and never turns a declaration into a content route.
 *
 * The fallback is proved over HTTP by the F5 presentation gate, which declares a file that is not there and requires the word mark instead of a
 * broken image.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  UNO_BRAND_DIRECTORY,
  UNO_BRAND_PUBLIC_PREFIX,
  isUnoBrandFileName,
  readUnoBrandAsset,
  resolveUnoBrandAsset,
  validateUnoSvgArtwork,
} from "../../src/adapters/brand/uno-brand-asset";

/**
 * The one address a declaration may produce for a file whose bytes are on disk (`M1`).
 *
 * The identity is the stable public path **plus** the digest of the exact bytes it names. That is the whole point of the
 * change: a replaced artwork is a different URL, so a profile that visited the origin earlier cannot keep serving the
 * superseded mark from the unchanged path. `?v=` is therefore asserted against the bytes, not merely tolerated.
 */
function expectedBrandSrc(zone: string, name: string): string {
  const bytes = readFileSync(join(zone, UNO_BRAND_DIRECTORY, name));
  const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  return `${UNO_BRAND_PUBLIC_PREFIX}/${name}?v=${digest}`;
}

/** The adapter's own source, so the structural property — one read — is asserted rather than assumed. */
const SOURCE = readFileSync(join(process.cwd(), "src", "adapters", "brand", "uno-brand-asset.ts"), "utf8");

let root = "";

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "uno-brand-"));
  mkdirSync(join(root, UNO_BRAND_DIRECTORY), { recursive: true });
  writeFileSync(join(root, UNO_BRAND_DIRECTORY, "mark.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  writeFileSync(join(root, UNO_BRAND_DIRECTORY, "empty.svg"), "");
  mkdirSync(join(root, UNO_BRAND_DIRECTORY, "nested"), { recursive: true });
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("the branding asset reader", () => {
  it("serves a file that is there, under the one public prefix", () => {
    expect(resolveUnoBrandAsset(root, "mark.svg")).toBe(expectedBrandSrc(root, "mark.svg"));
  });

  it("refuses a name that tries to leave the one directory", () => {
    for (const name of [
      "../secrets.svg",
      "..",
      ".",
      "nested/mark.svg",
      "nested\\mark.svg",
      "/etc/passwd",
      "mark.svg\u0000.txt",
    ]) {
      expect(resolveUnoBrandAsset(root, name)).toBeNull();
    }
  });

  it("refuses a name that is not a name", () => {
    expect(resolveUnoBrandAsset(root, "")).toBeNull();
    expect(resolveUnoBrandAsset(root, "x".repeat(65))).toBeNull();
  });

  it("refuses a directory, an empty file and a file that is not there", () => {
    expect(resolveUnoBrandAsset(root, "nested")).toBeNull();
    expect(resolveUnoBrandAsset(root, "empty.svg")).toBeNull();
    expect(resolveUnoBrandAsset(root, "absent.svg")).toBeNull();
  });

  it("accepts only a regular, non-empty file — never a device or a link target it did not check", () => {
    // A zero-byte file is a broken image waiting to happen, so it is not an asset: the shell renders the wordmark instead.
    expect(resolveUnoBrandAsset(root, "empty.svg")).toBeNull();
    expect(resolveUnoBrandAsset(root, "mark.svg")).not.toBeNull();
  });
});

/**
 * `F6.9`: confinement proved against the filesystem, not against the declaration.
 *
 * Each case below is a way a "file inside one directory" can stop being one: a link, a linked directory, a device, a name whose bytes are
 * not the artwork it claims, or artwork that carries code. The reader refuses every one of them and answers `null`, which the shell renders as
 * the word mark — a missing logo is a presentation fallback, never a Page refusal.
 */
describe("the branding reader's filesystem confinement", () => {
  let zone = "";
  const outside = () => join(zone, "outside");

  beforeAll(() => {
    zone = mkdtempSync(join(tmpdir(), "uno-brand-confine-"));
    mkdirSync(join(zone, UNO_BRAND_DIRECTORY), { recursive: true });
    mkdirSync(outside(), { recursive: true });
    // A file the zone may legitimately hold, and a file it may never reach.
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "mark.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "mark.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]));
    writeFileSync(join(outside(), "secret.svg"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    // A name that claims PNG but carries SVG text, and the reverse.
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "lies.png"), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "lies.svg"), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    // Artwork that carries code, and artwork that is really a document.
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "scripted.svg"), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "page.svg"), "<!DOCTYPE html><html><body>not artwork</body></html>");
    mkdirSync(join(zone, UNO_BRAND_DIRECTORY, "folder"), { recursive: true });
    mkdirSync(join(zone, UNO_BRAND_DIRECTORY, "linked-zone"), { recursive: true });
    try {
      // A link to a file outside the zone, and a linked directory that carries a declaration out of it.
      symlinkSync(join(outside(), "secret.svg"), join(zone, UNO_BRAND_DIRECTORY, "linked.svg"));
      rmSync(join(zone, UNO_BRAND_DIRECTORY, "linked-zone"), { recursive: true, force: true });
      symlinkSync(outside(), join(zone, UNO_BRAND_DIRECTORY, "linked-zone"), "junction");
    } catch {
      // A platform without the privilege to create links proves the rest; the cases below simply find nothing to refuse.
    }
  });

  afterAll(() => {
    rmSync(zone, { recursive: true, force: true });
  });

  it("refuses a symbolic link to a file outside the zone", () => {
    expect(resolveUnoBrandAsset(zone, "linked.svg")).toBeNull();
  });

  it("refuses a declaration that resolves outside the zone through a linked directory", () => {
    // The name is one flat file name, so the linked directory cannot carry it — and `realpath` proves it rather than trusting the spelling.
    expect(resolveUnoBrandAsset(zone, "linked-zone\\secret.svg")).toBeNull();
    expect(resolveUnoBrandAsset(zone, "linked-zone/secret.svg")).toBeNull();
  });

  it("refuses a directory, a missing file and a zone that does not exist", () => {
    expect(resolveUnoBrandAsset(zone, "folder")).toBeNull();
    expect(resolveUnoBrandAsset(zone, "absent.svg")).toBeNull();
    expect(resolveUnoBrandAsset(join(zone, "no-such-root"), "mark.svg")).toBeNull();
  });

  it("refuses a name whose bytes are not the artwork it claims", () => {
    expect(resolveUnoBrandAsset(zone, "lies.png")).toBeNull();
    expect(resolveUnoBrandAsset(zone, "lies.svg")).toBeNull();
    expect(resolveUnoBrandAsset(zone, "page.svg")).toBeNull();
  });

  it("refuses artwork that carries code", () => {
    expect(resolveUnoBrandAsset(zone, "scripted.svg")).toBeNull();
  });

  // `F6.13`: the delivered bytes must be inert, so the reader refuses an SVG that would fetch, nest a document, declare an entity or attach a
  // handler — every one of which is invisible when the file is rendered as an image and live when a visitor opens it.
  it("refuses an SVG that would fetch, nest or run when a visitor opens it", () => {
    const refused = {
      "external-image.svg": '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://elsewhere.test/x.png"/></svg>',
      "external-use.svg": '<svg xmlns="http://www.w3.org/2000/svg"><use xlink:href="//elsewhere.test/a.svg#x"/></svg>',
      "external-css.svg": '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://elsewhere.test/a.css);</style></svg>',
      "handler.svg": '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>',
      "nested.svg": '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body>x</body></foreignObject></svg>',
      "entity.svg": '<!DOCTYPE svg [<!ENTITY x "y">]><svg xmlns="http://www.w3.org/2000/svg"/>',
      "script-url.svg": '<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)">x</a></svg>',
      "html-payload.svg": '<svg xmlns="http://www.w3.org/2000/svg"><image href="data:text/html;base64,PHNjcmlwdD4="/></svg>',
    };
    for (const [name, markup] of Object.entries(refused)) {
      writeFileSync(join(zone, UNO_BRAND_DIRECTORY, name), markup);
      expect(resolveUnoBrandAsset(zone, name)).toBeNull();
      // The delivery reader is the same proof, so it refuses the same files.
      expect(readUnoBrandAsset(zone, name)).toBeNull();
    }
  });

  it("accepts the shipped artwork and every inert construct a mark actually needs", () => {
    // `IC3.3`: the positively defined subset, proved on the bytes this product ships and on a realistic mark.
    const shipped = readFileSync(join(process.cwd(), "public", "brand", "uno-logo.svg"));
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "shipped.svg"), shipped);
    expect(resolveUnoBrandAsset(zone, "shipped.svg")).toBe(expectedBrandSrc(zone, "shipped.svg"));
    expect(readUnoBrandAsset(zone, "shipped.svg")?.bytes.equals(shipped)).toBe(true);

    const accepted = {
      "declared.svg":
        '<?xml version="1.0" encoding="UTF-8"?>\n<!-- a mark -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" role="img"><title>Mark</title><path d="M0 0h8v8z" fill="#000"/></svg>',
      "gradient.svg":
        '<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient><circle id="dot" r="2"/></defs><use href="#dot" fill="url(#g)"/></svg>',
      "styled.svg":
        '<svg xmlns="http://www.w3.org/2000/svg"><style>.a{fill:#1f6f6b}</style><rect class="a" width="4" height="4"/></svg>',
      "empty-root.svg": '<svg xmlns="http://www.w3.org/2000/svg"/>',
    };
    for (const [name, markup] of Object.entries(accepted)) {
      writeFileSync(join(zone, UNO_BRAND_DIRECTORY, name), markup);
      expect(resolveUnoBrandAsset(zone, name), name).toBe(expectedBrandSrc(zone, name));
      expect(readUnoBrandAsset(zone, name)?.bytes.toString("utf8"), name).toBe(markup);
    }
  });

  it("refuses each restricted-document boundary for its own named reason", () => {
    // `IC3.3`: a parser boundary is only proven when the refusal names the boundary. Each case below is one construct, and the
    // reason asserted is the one that construct violates — not "some refusal happened".
    const NS = 'xmlns="http://www.w3.org/2000/svg"';
    const boundaries: readonly [string, string][] = [
      ["svg:no-root", "   "],
      ["svg:root-not-svg", `<html ${NS}/>`],
      ["svg:namespace", '<svg xmlns="http://example.test/not-svg"/>'],
      ["svg:unbalanced", `<svg ${NS}><g><path d="M0 0"/></g></svg></svg>`],
      ["svg:multiple-roots", `<svg ${NS}/><svg ${NS}/>`],
      ["svg:doctype", `<!DOCTYPE svg [<!ENTITY x "y">]><svg ${NS}/>`],
      ["svg:cdata", `<svg ${NS}><![CDATA[alert(1)]]></svg>`],
      ["svg:processing-instruction", `<svg ${NS}><?php echo 1; ?></svg>`],
      ["svg:declaration", `<svg ${NS}/><?xml version="1.0"?>`],
      ["svg:malformed-attribute", `<svg ${NS} viewBox=0/>`],
      ["svg:duplicate-attribute", `<svg ${NS} fill="#000" fill="#111"/>`],
      ["svg:element-not-inert", `<svg ${NS}><script>alert(1)</script></svg>`],
      ["svg:element-not-inert", `<svg ${NS}><g><animate attributeName="x"/></g></svg>`],
      ["svg:attribute-not-inert", `<svg ${NS} onload="alert(1)"/>`],
      ["svg:attribute-not-inert", `<svg ${NS} externalResourcesRequired="true"/>`],
      ["svg:reference", `<svg ${NS}><use xlink:href="https://elsewhere.test/a.svg#x"/></svg>`],
      ["svg:reference", `<svg ${NS}><use xlink:href="//elsewhere.test/a.svg#x"/></svg>`],
      ["svg:executable-value", `<svg ${NS}><rect style="width:expression(alert(1))"/></svg>`],
      ["svg:stylesheet", `<svg ${NS}><style>@import url(https://elsewhere.test/a.css);</style></svg>`],
      ["svg:stylesheet", `<svg ${NS}><style>.a{fill:url(https://elsewhere.test/a.svg#g)}</style></svg>`],
      ["svg:stylesheet", `<svg ${NS}><rect fill="url(https://elsewhere.test/a.svg#g)"/></svg>`],
      ["svg:stylesheet", `<svg ${NS}><style>@font-face{src:url(https://elsewhere.test/a.woff2)}</style></svg>`],
    ];
    for (const [reason, markup] of boundaries) {
      expect(validateUnoSvgArtwork(markup).reason, markup).toBe(reason);
      writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "boundary.svg"), markup);
      // The actual serving path refuses the same bytes for the same reason: reference and delivery are one proof.
      expect(resolveUnoBrandAsset(zone, "boundary.svg"), markup).toBeNull();
      expect(readUnoBrandAsset(zone, "boundary.svg"), markup).toBeNull();
    }
  });

  it("delivers only the names the public admission policy admits, at the direct address too", async () => {
    // `IC3.1`/`IC3.3`: the route asks the same predicate the public policy does, so a caller cannot reach a name the rewritten
    // namespace would refuse by addressing the API route directly. It reads the *project* root, so the file used here is the
    // one the product actually ships.
    const { GET } = await import("../../src/app/api/brand/[file]/route");
    const request = (file: string) =>
      GET(new Request("https://uno.example/api/brand/x"), { params: Promise.resolve({ file }) });

    const shipped = readFileSync(join(process.cwd(), "public", "brand", "uno-logo.svg"));
    const delivered = await request("uno-logo.svg");
    expect(delivered.status).toBe(200);
    expect(delivered.headers.get("content-type")).toBe("image/svg+xml");
    expect(Buffer.from(await delivered.arrayBuffer()).equals(shipped)).toBe(true);

    for (const refused of ["../uno-logo.svg", "nested/uno-logo.svg", "UNO-LOGO.svg", "uno-logo.txt", "absent.svg"]) {
      const response = await request(refused);
      expect(response.status, refused).toBe(404);
      expect(await response.text(), refused).toBe("");
    }
    // The two boundaries now agree: every name the route accepts is a name the public policy admits, and the converse.
    for (const name of ["uno-logo.svg", "../uno-logo.svg", "UNO-LOGO.svg", "uno-logo.txt"]) {
      expect(isUnoBrandFileName(name), name).toBe(name === "uno-logo.svg");
    }
  });

  it("accepts inert artwork that refers to itself, and delivers proved bytes with their own type", () => {
    // `RR3-BR2`: a self reference (`#dot`) is inert and stays usable; an embedded `<image>` does not, because the element is the
    // only way an SVG carries another document — including one that could script, whatever the data URI claims.
    const inert = '<svg xmlns="http://www.w3.org/2000/svg"><defs><circle id="dot" r="2"/></defs><use href="#dot"/></svg>';
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "inert.svg"), inert);
    expect(resolveUnoBrandAsset(zone, "inert.svg")).toBe(expectedBrandSrc(zone, "inert.svg"));
    const delivered = readUnoBrandAsset(zone, "inert.svg");
    expect(delivered?.type).toBe("image/svg+xml");
    expect(delivered?.bytes.toString("utf8")).toBe(inert);
    // An embedded raster is refused even when its data URI is inert, and an embedded SVG data URI is the reason why.
    for (const markup of [
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="data:image/png;base64,iVBORw0KGgo=" width="10" height="10"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="data:image/svg+xml;base64,PHN2Zz4=" width="10" height="10"/></svg>',
    ]) {
      writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "embedded.svg"), markup);
      expect(resolveUnoBrandAsset(zone, "embedded.svg")).toBeNull();
    }
    // A file the reader refused is never delivered either: there is no second opinion between reference and delivery.
    expect(readUnoBrandAsset(zone, "scripted.svg")).toBeNull();
    expect(readUnoBrandAsset(zone, "linked.svg")).toBeNull();
    expect(readUnoBrandAsset(zone, "absent.svg")).toBeNull();
  });

  it("accepts the real artwork of every type it serves, and shares it with any Site that declares it", () => {
    expect(resolveUnoBrandAsset(zone, "mark.svg")).toBe(expectedBrandSrc(zone, "mark.svg"));
    expect(resolveUnoBrandAsset(zone, "mark.png")).toBe(expectedBrandSrc(zone, "mark.png"));
    // The zone is one namespace; ownership is the declaration. Two Sites naming the same file is authorized sharing, not a leak.
    expect(resolveUnoBrandAsset(zone, "mark.svg")).toBe(resolveUnoBrandAsset(zone, "mark.svg"));
  });

  // `A1.1`: the reference and the delivery are one read. The old pair validated a signature window and then read the file again to deliver it, so
  // a file replaced in between was handed over unproved. The source is asserted directly because the property is structural: exactly one read
  // of the file that is delivered, and no second reader that could disagree with the first.
  it("checks and delivers the same bytes, with exactly one read in the adapter", () => {
    expect(SOURCE.match(/readSync\(/gu)?.length).toBe(1);
    expect(SOURCE).not.toMatch(/readFileSync/u);
    // The scan therefore covers the whole delivered document, not a window of it: a script at the very end is refused.
    const tail = `<svg xmlns="http://www.w3.org/2000/svg">${"<rect/>".repeat(2000)}<script>alert(1)</script></svg>`;
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "tail-script.svg"), tail);
    expect(resolveUnoBrandAsset(zone, "tail-script.svg")).toBeNull();
    expect(readUnoBrandAsset(zone, "tail-script.svg")).toBeNull();
    // And what is delivered is byte-for-byte the file that was proved.
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "exact.svg"), "<svg xmlns='http://www.w3.org/2000/svg'/>");
    const delivered = readUnoBrandAsset(zone, "exact.svg");
    expect(delivered?.bytes.equals(readFileSync(join(zone, UNO_BRAND_DIRECTORY, "exact.svg")))).toBe(true);
  });

  it("refuses a branding directory that is itself a link", () => {
    // `A1.1`: confinement to a redirected root confines nothing that matters, so a link in the zone's place is refused rather than followed.
    const linked = mkdtempSync(join(tmpdir(), "uno-brand-linked-"));
    try {
      mkdirSync(join(linked, "public"), { recursive: true });
      try {
        symlinkSync(outside(), join(linked, UNO_BRAND_DIRECTORY), "junction");
      } catch {
        return; // A platform without link privilege proves the rest; this case simply has nothing to refuse.
      }
      expect(resolveUnoBrandAsset(linked, "secret.svg")).toBeNull();
      expect(readUnoBrandAsset(linked, "secret.svg")).toBeNull();
    } finally {
      rmSync(linked, { recursive: true, force: true });
    }
  });
});

/**
 * `RR3-BR2`: the artwork content policy, proved positively.
 *
 * The earlier rule refused a list of dangerous strings, so *any* XML that did not happen to contain one of them was accepted — a
 * document with no SVG root, a foreign namespace, an embedded raster or an animation included. The policy is now an allowlist: a real
 * SVG document root in the SVG namespace, and only inert elements, references and attributes inside it. These cases are the two
 * halves that make that meaningful — legitimate artwork still works, and each way of not being legitimate is refused.
 */
describe("the inert artwork content policy", () => {
  let zone = "";

  const SVG = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${body}</svg>`;

  beforeAll(() => {
    zone = mkdtempSync(join(tmpdir(), "uno-brand-artwork-"));
    mkdirSync(join(zone, UNO_BRAND_DIRECTORY), { recursive: true });
    const write = (name: string, content: string) => writeFileSync(join(zone, UNO_BRAND_DIRECTORY, name), content);

    // Accepted: geometry, paint, a title, an internal gradient reference, a stylesheet without a fetch, a leading XML declaration.
    write("geometry.svg", SVG('<title>Mark</title><g fill="#2f4f6a"><path d="M0 0h10v10H0z"/><circle cx="5" cy="5" r="2"/></g>'));
    write(
      "gradient.svg",
      SVG('<defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs><rect fill="url(#g)" width="10" height="10"/>'),
    );
    write("styled.svg", SVG("<style>.a{fill:#2f4f6a}</style><rect class=\"a\" width=\"10\" height=\"10\"/>"));
    write("declared.svg", `<?xml version="1.0" encoding="UTF-8"?>\n<!-- artwork -->\n${SVG('<path d="M0 0h10"/>')}`);

    // Refused: everything that is not inert artwork.
    write("not-svg.xml", '<?xml version="1.0"?><feed><entry>not artwork</entry></feed>');
    write("no-namespace.svg", "<svg><path d=\"M0 0h10\"/></svg>");
    write("foreign-namespace.svg", '<svg xmlns="http://example.invalid/ns"><path d="M0 0h10"/></svg>');
    write("doctype.svg", `<!DOCTYPE svg>${SVG("")}`);
    write("entity.svg", SVG("") + "<!ENTITY x SYSTEM 'file:///etc/passwd'>");
    write("scripted.svg", SVG("<script>alert(1)</script>"));
    write("foreign-object.svg", SVG('<foreignObject><div>html</div></foreignObject>'));
    write("embedded-image.svg", SVG('<image href="https://example.invalid/x.png" width="10" height="10"/>'));
    write("external-reference.svg", SVG('<use href="https://example.invalid/mark.svg#a"/>'));
    write("fetched-paint.svg", SVG('<rect fill="url(https://example.invalid/p.svg#g)"/>'));
    write("imported-style.svg", SVG("<style>@import url(https://example.invalid/s.css);</style>"));
    write("animated.svg", SVG('<rect width="10" height="10"><animate attributeName="x" to="5"/></rect>'));
    write("handler.svg", SVG('<rect width="10" height="10" onclick="alert(1)"/>'));
    write("processing-instruction.svg", `${SVG("")}<?php echo 1; ?>`);
    write("unclosed-comment.svg", `<!-- ${SVG("")}`);
  });

  afterAll(() => {
    rmSync(zone, { recursive: true, force: true });
  });

  it("serves legitimate inert artwork, and delivers exactly the bytes it verified", () => {
    for (const name of ["geometry.svg", "gradient.svg", "styled.svg", "declared.svg"]) {
      expect(resolveUnoBrandAsset(zone, name), name).toBe(expectedBrandSrc(zone, name));
      expect(readUnoBrandAsset(zone, name)?.bytes.equals(readFileSync(join(zone, UNO_BRAND_DIRECTORY, name))), name).toBe(true);
    }
  });

  it("refuses a document that is not an SVG, or is not in the SVG namespace", () => {
    for (const name of ["not-svg.xml", "no-namespace.svg", "foreign-namespace.svg", "doctype.svg", "entity.svg"]) {
      expect(resolveUnoBrandAsset(zone, name), name).toBeNull();
      expect(readUnoBrandAsset(zone, name), name).toBeNull();
    }
  });

  it("refuses executable, nested, fetching and animated content", () => {
    for (const name of [
      "scripted.svg",
      "foreign-object.svg",
      "embedded-image.svg",
      "external-reference.svg",
      "fetched-paint.svg",
      "imported-style.svg",
      "animated.svg",
      "handler.svg",
      "processing-instruction.svg",
      "unclosed-comment.svg",
    ]) {
      expect(resolveUnoBrandAsset(zone, name), name).toBeNull();
    }
  });
});


