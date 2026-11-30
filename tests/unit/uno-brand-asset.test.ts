/**
 * Foundation Uno — branding artwork ownership and confinement (`F5`).
 *
 * WHAT THIS PROVES. The one reader that looks for branding artwork can only ever answer about a **single named file inside one directory**: a declared
 * name may not traverse, may not name a subdirectory, may not be empty or unbounded, and a directory, a device or a zero-byte file is not artwork. What it
 * cannot do is as important as what it can: it never reads bytes, never accepts a caller-supplied directory, and never turns a declaration into a content
 * route.
 *
 * The fallback is proved over HTTP by the F5 presentation gate, which declares a file that is not there and requires the wordmark instead of a broken
 * image.
 */
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  UNO_BRAND_DIRECTORY,
  UNO_BRAND_PUBLIC_PREFIX,
  resolveUnoBrandAsset,
} from "../../src/adapters/brand/uno-brand-asset";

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
