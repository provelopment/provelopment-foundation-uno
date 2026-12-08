/**
 * Foundation Uno — the identity a resolved authority is memoised against (`M2.1`).
 *
 * WHAT THIS PROVES. The serving composition resolves the declarations once per process, and re-resolves when their answer changes.
 * That is only safe if the identity it compares is a function of **content**: a same-size edit, a replacement, a malformed file and
 * a removed file must each be distinguishable from the declaration that was resolved before them. Size and modification time are
 * not content — a size check cannot see a same-size edit, and a replacement can preserve a timestamp — so the identity is a digest
 * of what the confined reader actually parsed, or the closed code that refused it.
 *
 * WHY A TEMPORARY ROOT. The identity is read through the same confinement as any declaration, so a synthetic root proves the rule
 * without touching the committed declaration this repository serves.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import { afterEach, describe, expect, it } from "vitest";

import { readUnoDeclarationIdentity } from "../../src/adapters/efs/uno-confined-source-reader";

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/** A root carrying the three declarations an authority is resolved from. */
function rootWith(input: { readonly manifest?: string; readonly selection?: string }): string {
  const root = mkdtempSync(join(tmpdir(), "uno-identity-"));
  roots.push(root);
  mkdirSync(join(root, "deployment", "efs"), { recursive: true });
  if (input.manifest !== undefined) writeFileSync(join(root, "deployment", "efs", "manifest.json"), input.manifest);
  if (input.selection !== undefined) writeFileSync(join(root, "deployment", "uno.config.json"), input.selection);
  writeFileSync(join(root, "deployment", "uno.deploy.json"), JSON.stringify({ profile: "production" }));
  return root;
}

const MANIFEST = JSON.stringify({ version: 2, pages: [{ path: "/en-001" }] });
const SELECTION = JSON.stringify({ version: 2, sites: [] });

describe("the declaration identity", () => {
  it("is stable for content that did not change, and separates a same-size edit", () => {
    const first = readUnoDeclarationIdentity(rootWith({ manifest: MANIFEST, selection: SELECTION }));
    const same = readUnoDeclarationIdentity(rootWith({ manifest: MANIFEST, selection: SELECTION }));
    expect(same).toBe(first);

    // `/en-001` becomes `/en-002`: one character, the same length, a different answer.
    const edited = readUnoDeclarationIdentity(
      rootWith({ manifest: MANIFEST.replace("/en-001", "/en-002"), selection: SELECTION }),
    );
    expect(edited).not.toBe(first);
  });

  it("separates a replaced declaration from a malformed one and from a removed one", () => {
    const valid = readUnoDeclarationIdentity(rootWith({ manifest: MANIFEST, selection: SELECTION }));
    const malformed = readUnoDeclarationIdentity(rootWith({ manifest: '{"version":', selection: SELECTION }));
    const removed = readUnoDeclarationIdentity(rootWith({ selection: SELECTION }));

    expect(malformed).not.toBe(valid);
    expect(removed).not.toBe(valid);
    // A refusal is never the identity of the declaration it displaced, and the two refusals are not interchangeable either.
    expect(malformed).not.toBe(removed);
    expect(malformed).toContain("content:json-parse");
  });

  it("separates a changed statement in the selection, and names each refusal by its own code", () => {
    const base = readUnoDeclarationIdentity(rootWith({ manifest: MANIFEST, selection: SELECTION }));
    const changed = readUnoDeclarationIdentity(
      rootWith({ manifest: MANIFEST, selection: JSON.stringify({ version: 2, sites: [{}] }) }),
    );
    expect(changed).not.toBe(base);

    const noSelection = readUnoDeclarationIdentity(rootWith({ manifest: MANIFEST }));
    expect(noSelection).not.toBe(base);
    expect(noSelection).toContain("selection=");
  });
});
