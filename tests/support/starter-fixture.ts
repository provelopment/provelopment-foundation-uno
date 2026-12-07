/**
 * The **neutral starter fixture**: the committed declarations reduced to the one Site and three Pages a neutral installation
 * ships with.
 *
 * WHY THIS EXISTS. The neutral starter's exact shape is a product invariant — one Entity, one Facet, one Site, three
 * published Pages — and it must stay assertable after a deployment publishes further Sites beside it. Deriving the fixture
 * from the committed authored files (rather than freezing a copy) means it can never drift from what is actually authored:
 * if the starter's own three Pages changed, this fixture would change with them and the assertions would still be exact.
 *
 * The selection it returns is a **version-1** declaration, which is also the proof that a neutral installation keeps working
 * on the older contract.
 */
import { readFileSync } from "node:fs";

/** The repository root, resolved from this file rather than from the process. */
export const REPO_ROOT = new URL("../../", import.meta.url);

/** The one demonstration Entity every Site belongs to. */
export const ENTITY_ID = "e_7a3knkx60eacyhca7a0cr1k6e1";

/** The starter's Facet and Site. */
export const STARTER_FACET = "foundation";
export const STARTER_SITE = "main";

/** The starter's three Pages, in authored order. */
export const STARTER_PAGES = Object.freeze(["home", "about", "components"]);

/** A deep, private copy so a case can mutate an untrusted candidate without touching another case's fixture. */
export function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** The committed manifest exactly as authored, as an untyped record a case may interrogate. */
export function readCommittedManifest(): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL("deployment/efs/manifest.json", REPO_ROOT), "utf8")) as Record<string, unknown>;
}

/** The committed Site declaration exactly as authored. */
export function readCommittedSelection(): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL("deployment/uno.config.json", REPO_ROOT), "utf8")) as Record<string, unknown>;
}

/** One Site record out of a manifest-shaped value, or `undefined`. */
export function findSite(
  manifest: Record<string, unknown>,
  facetId: string,
  siteId: string,
): Record<string, unknown> | undefined {
  const entities = (manifest["entities"] ?? []) as Record<string, unknown>[];
  for (const entity of entities) {
    for (const facet of (entity["facets"] ?? []) as Record<string, unknown>[]) {
      if (facet["id"] !== facetId) continue;
      for (const site of (facet["sites"] ?? []) as Record<string, unknown>[]) {
        if (site["id"] === siteId) return site;
      }
    }
  }
  return undefined;
}

/** The committed manifest reduced to the starter's own Facet and Site, and nothing else. */
export function readStarterManifest(): Record<string, unknown> {
  const manifest = copy(readCommittedManifest());
  const entities = (manifest["entities"] ?? []) as Record<string, unknown>[];
  for (const entity of entities) {
    const facets = ((entity["facets"] ?? []) as Record<string, unknown>[]).filter(
      (facet) => facet["id"] === STARTER_FACET,
    );
    for (const facet of facets) {
      facet["sites"] = ((facet["sites"] ?? []) as Record<string, unknown>[]).filter(
        (site) => site["id"] === STARTER_SITE,
      );
    }
    entity["facets"] = facets;
  }
  return manifest;
}

/** The starter's own address declaration, in the version-1 form a neutral installation authors. */
export function readStarterSelection(): Record<string, unknown> {
  const selection = readCommittedSelection();
  const sites = (selection["sites"] ?? []) as Record<string, unknown>[];
  const entry = sites.find(
    (site) => site["facetId"] === STARTER_FACET && site["siteId"] === STARTER_SITE,
  );
  if (entry === undefined) throw new Error("the committed declaration does not bind the starter Site");
  const prefix = typeof entry["pathPrefix"] === "string" ? entry["pathPrefix"].replace(/\/$/u, "") : "";
  const languagePreferences = selection["languagePreferences"];
  return {
    version: 1,
    entityId: selection["entityId"],
    selectedSite: { facetId: STARTER_FACET, siteId: STARTER_SITE },
    ...(languagePreferences === undefined ? {} : { languagePreferences }),
    base: {
      canonical: `${String(entry["origin"])}${prefix}`,
      aliases: Array.isArray(entry["aliases"]) ? [...(entry["aliases"] as unknown[])] : [],
    },
  };
}
