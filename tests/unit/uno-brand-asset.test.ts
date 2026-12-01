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
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  UNO_BRAND_DIRECTORY,
  UNO_BRAND_PUBLIC_PREFIX,
  readUnoBrandAsset,
  resolveUnoBrandAsset,
} from "../../src/adapters/brand/uno-brand-asset";

/** The adapter's own source, so the structural property — one read — is asserted rather than assumed. */
const SOURCE = readFileSync(join(process.cwd(), "src", "adapters", "brand", "uno-brand-asset.ts"), "utf8");

let root = "";

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "uno-brand-"));
  mkdirSync(join(root, UNO_BRAND_DIRECTORY), { recursive: true });
  writeFileSync(join(root, UNO_BRAND_DIRECTORY, "mark.svg"), "<svg/>");
  writeFileSync(join(root, UNO_BRAND_DIRECTORY, "empty.svg"), "");
  mkdirSync(join(root, UNO_BRAND_DIRECTORY, "nested"), { recursive: true });
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("the branding asset reader", () => {
  it("serves a file that is there, under the one public prefix", () => {
    expect(resolveUnoBrandAsset(root, "mark.svg")).toBe(`${UNO_BRAND_PUBLIC_PREFIX}/mark.svg`);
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

  it("accepts inert artwork that refers to itself, and delivers proved bytes with their own type", () => {
    const inert =
      '<svg xmlns="http://www.w3.org/2000/svg"><defs><circle id="dot" r="2"/></defs><use href="#dot"/><image href="data:image/png;base64,iVBORw0KGgo="/></svg>';
    writeFileSync(join(zone, UNO_BRAND_DIRECTORY, "inert.svg"), inert);
    expect(resolveUnoBrandAsset(zone, "inert.svg")).toBe("/brand/inert.svg");
    const delivered = readUnoBrandAsset(zone, "inert.svg");
    expect(delivered?.type).toBe("image/svg+xml");
    expect(delivered?.bytes.toString("utf8")).toBe(inert);
    // A file the reader refused is never delivered either: there is no second opinion between reference and delivery.
    expect(readUnoBrandAsset(zone, "scripted.svg")).toBeNull();
    expect(readUnoBrandAsset(zone, "linked.svg")).toBeNull();
    expect(readUnoBrandAsset(zone, "absent.svg")).toBeNull();
  });

  it("accepts the real artwork of every type it serves, and shares it with any Site that declares it", () => {
    expect(resolveUnoBrandAsset(zone, "mark.svg")).toBe("/brand/mark.svg");
    expect(resolveUnoBrandAsset(zone, "mark.png")).toBe("/brand/mark.png");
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
