/**
 * Foundation Uno — the U04 navigation wiring (`U04`, navigation).
 *
 * The navigation is only as trustworthy as the clauses that build it: a planner that stops checking eligibility, a route that
 * stops rendering the current-Page indication, a build that stops shipping the presentation file, or a browser proof that
 * stops asserting destinations would each leave a label claiming something no longer executed. This guard requires every one
 * of those clauses to stay in place, and proves its own sensitivity by removing and neutering each one.
 *
 * The validator and planner are proven **behaviourally** by `tests/unit/uno-site-navigation.test.ts`; this guard proves the
 * wiring and the committed data, so neither half can pass while the other is disconnected.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();
const read = (relativePath) => readFileSync(resolve(ROOT, relativePath), "utf8");

/** Every clause the navigation depends on, with the file that must keep it. */
const REQUIRED = Object.freeze([
  ["src/core/efs/uno-presentation.ts", "export function validateUnoPresentationConfig"],
  ["src/core/efs/uno-presentation.ts", 'return { accepted: false, reason: "presentation:unknown-key" };'],
  ["src/core/efs/uno-presentation.ts", 'if (seen.has(key)) return { accepted: false, reason: "presentation:duplicate-site" };'],
  ["src/core/efs/uno-presentation.ts", 'if (seen.has(item.pageId)) return "presentation:duplicate-item";'],
  ["src/application/plan-uno-site-navigation.ts", "page.delivery.public === true"],
  ["src/application/plan-uno-site-navigation.ts", "page.delivery.unlisted === false"],
  ["src/application/plan-uno-site-navigation.ts", 'page.document.visibility === "public"'],
  ["src/application/plan-uno-site-navigation.ts", "page.identity.localeTag === localeTag"],
  ["src/application/plan-uno-site-navigation.ts", "page.identity.siteId === site.siteId"],
  ["src/application/plan-uno-site-navigation.ts", "href: page.identity.pathname"],
  ["src/application/plan-uno-site-navigation.ts", 'if (input.presentation === null) return { status: "absent", reason: "navigation:not-configured" };'],
  ["src/application/plan-uno-site-navigation.ts", 'return { status: "absent", reason: "navigation:no-eligible-entry" };'],
  ["src/config/uno-serving.ts", "export async function planUnoServingNavigation"],
  ["src/config/uno-serving.ts", 'return { status: "absent", reason: "navigation:configuration-invalid" };'],
  ["src/config/uno-serving.ts", "const presentation = readPresentation(authority.root);"],
  ["src/app/(site)/[...segments]/site-shell.tsx", "planUnoServingNavigation({"],
  // `F5`/`UX-01`: the landmarks are document markup, not a script — the `bar` composition's row, and the rail's own landmark.
  [
    "src/components/uno-site-shell.tsx",
    '<nav aria-label={ariaLabel ?? copy["nav.primary"]} className="uno-nav" data-variant={variant}>',
  ],
  ["src/components/uno-site-shell.tsx", 'className="uno-rail" data-state={state}'],
  // `UX-01`/`UX-03`: below the small band the labelled panel is a native disclosure — no script, no stored state, so a destination
  // the visitor follows out of it closes it, and no route can reopen it.
  ["src/components/uno-site-shell.tsx", '<details className="uno-rail__disclosure">'],
  ["src/components/uno-site-shell.tsx", '<summary className="uno-rail__summary">'],
  // `UX-02`: the compact mark is decorative and the authored label stays the accessible name.
  ["src/components/uno-site-shell.tsx", 'aria-hidden="true" className="uno-nav__mark"'],
  // `UX-01`: the persisted disclosure is a submission, and it names the list it controls.
  ["src/components/uno-site-shell.tsx", 'aria-controls="uno-rail-list"'],
  ["src/components/uno-site-shell.tsx", 'aria-expanded={state === "expanded"}'],
  // The composition the document is rendered in, and the choice the Site allowed, are stated on the frame.
  ["src/components/uno-site-shell.tsx", 'data-nav={mode ?? "bar"}'],
  ["src/components/uno-site-shell.tsx", 'data-nav-switch={modeChooser ? "on" : undefined}'],
  ["src/app/(site)/[...segments]/site-shell.tsx", '<div className="uno-frame__body" data-nav="sidebar">'],
  ["src/components/uno-site-shell.tsx", 'aria-current={entry.current ? "page" : undefined}'],
  // `UX-05`: the composition control is two submissions, present only where the Site enabled the choice.
  ["src/components/uno-site-shell.tsx", 'aria-label={copy["nav.composition.label"]} className="uno-mode"'],
  ["src/app/(site)/[...segments]/site-shell.tsx", 'modeHrefOf={modeChooser ? modeHrefOf : null}'],
  // `UX-03`/`UX-05`: one authority per preference, read at the document edge, written only by its own POST route.
  ["src/app/(site)/[...segments]/site-shell.tsx", "(await cookies()).get(UNO_RAIL_COOKIE)?.value"],
  ["src/app/(site)/[...segments]/site-shell.tsx", "(await cookies()).get(UNO_NAVIGATION_COOKIE)?.value"],
  ["src/app/uno-rail/[...target]/route.ts", "export function GET(): NextResponse {"],
  ["src/app/uno-rail/[...target]/route.ts", "allow: 'POST',"],
  ["src/app/uno-rail/[...target]/route.ts", "readUnoPreferenceIntent(request.headers) === 'deliberate'"],
  ["src/app/uno-nav/[...target]/route.ts", "export function GET(): NextResponse {"],
  ["src/app/uno-nav/[...target]/route.ts", "(UNO_NAVIGATION_MODES as readonly string[]).includes(value)"],
  ["src/app/uno-nav/[...target]/route.ts", "readUnoPreferenceIntent(request.headers) === 'deliberate'"],
  // `F4`: an authored label wins; with none, the served locale's dictionary names the landmark, so the shell never hardcodes English.
  ["src/app/(site)/[...segments]/site-shell.tsx", "ariaLabel={navigation.plan.ariaLabel}"],
  // `F5`: the page hands the planner's own entries to the shell rather than re-deriving a destination.
  ["src/app/(site)/[...segments]/site-shell.tsx", "entries={navigation.plan.entries}"],
  ["scripts/verify-u03-browser.mjs", "async function assertShellNavigation("],
  ["scripts/verify-u03-browser.mjs", "excludedPaths"],
  ["scripts/verify-u03-browser.mjs", "offers only destinations this run serves publicly"],
  ["scripts/verify-u03-browser.mjs", "labels every entry with the authored title of its own Page"],
  ["scripts/verify-u03-browser.mjs", "keeps every destination inside the served Page's own locale"],
  ["scripts/verify-u03-browser.mjs", "reaches every destination by keyboard with the token focus ring"],
  ["next.config.ts", "'./deployment/site.config.json'"],
  ["scripts/verify-u03-trace.mjs", '"deployment/site.config.json"'],
]);

describe("the U04 navigation is wired end to end", () => {
  it("keeps every clause in the file that owns it", () => {
    for (const [file, token] of REQUIRED) {
      assert.deepEqual(missing(read(file), [token]), [], `${file} :: ${token}`);
    }
  });

  it("fails the same audit when any clause is removed", () => {
    for (const [file, token] of REQUIRED) {
      const text = read(file);
      const mutated = text.split(token).join("REMOVED");
      assert.notEqual(mutated, text, `${file} :: ${token}`);
      assert.ok(missing(mutated, [token]).includes(token), `${file} :: ${token}`);
    }
  });

  it("fails the same audit when an eligibility clause is neutered", () => {
    const planner = read("src/application/plan-uno-site-navigation.ts");
    for (const [clause, neutered] of [
      ["page.delivery.public === true", "true"],
      ["page.delivery.unlisted === false", "true"],
      ['page.document.visibility === "public"', "true"],
      ["page.identity.localeTag === localeTag", "true"],
      ["page.identity.siteId === site.siteId", "true"],
    ]) {
      const mutated = planner.split(clause).join(neutered);
      assert.notEqual(mutated, planner, clause);
      assert.ok(missing(mutated, [clause]).includes(clause), clause);
    }
  });
});

describe("the committed navigation configuration is the one the manifest describes", () => {
  const presentation = JSON.parse(read("deployment/site.config.json"));
  const manifest = JSON.parse(read("deployment/efs/manifest.json"));
  const selection = JSON.parse(read("deployment/uno.config.json"));

  it("declares version 1, one Site entry, and that entry is the selected Site", () => {
    assert.equal(presentation.version, 1);
    assert.equal(presentation.sites.length, 1);
    assert.deepEqual(presentation.sites[0].site, selection.selectedSite);
  });

  it("names the three authored starter Pages in order, with Home as the brand destination", () => {
    const site = manifest.entities[0].facets[0].sites[0];
    const authored = site.pages.map((page) => page.id);
    const items = presentation.sites[0].navigation.items.map((item) => item.page);
    assert.deepEqual(items, ["home", "about", "components"]);
    for (const pageId of items) assert.ok(authored.includes(pageId), pageId);
    assert.equal(presentation.sites[0].brand.homePage, "home");
    assert.equal(presentation.sites[0].navigation.ariaLabel, "Primary");
  });

  it("carries no field the envelope does not define", () => {
    assert.deepEqual(Object.keys(presentation).sort(), ["sites", "version"]);
    // `F5`: the declared shell composition is part of the envelope, and every key of it is validated before it is read.
    assert.deepEqual(Object.keys(presentation.sites[0]).sort(), [
      "brand",
      "branding",
      "footer",
      "layout",
      "mode",
      "modeChooser",
      "navigation",
      "seo",
      "site",
      "theme",
    ]);
    assert.deepEqual(Object.keys(presentation.sites[0].site).sort(), ["facetId", "siteId"]);
    assert.deepEqual(Object.keys(presentation.sites[0].navigation).sort(), ["ariaLabel", "items"]);
  });
});


/** The tokens still missing from one source text. */
const missing = (text, tokens) => tokens.filter((token) => !text.includes(token));
