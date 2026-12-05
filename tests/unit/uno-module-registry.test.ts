/**
 * `U02`: the module registry and a real synthetic-module exercise.
 *
 * The exercise the direction asks for: an additional module is registered, it is invoked and rendered, it is disabled, and
 * it is removed — all without editing an unrelated module, the Page document grammar, the routing policy or the EFS. The
 * production composition is checked at the same time, so the registry cannot pass this suite while being disconnected from
 * the build.
 *
 * The host renders what the walker accepted, so props are validated exactly once — by the contract — and never again here.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  createUnoModuleRegistry,
  UNO_ALL_CAPABILITIES,
  unoModulesEnabled,
} from "../../src/core/modules/module-registry";
import { UNO_MODULE_CONTRACT_VERSION, type UnoModuleContract } from "../../src/core/modules/module-contract";
import { lookupForRegistry } from "../../src/core/modules/page-capabilities";
import { createUnoModuleHost } from "../../src/components/uno-module-host";
import { collectUnoModuleIds, unoComposition, unoPageModulesAdmitted } from "../../src/composition/uno-composition";

/** A synthetic module: an approved capability id carried by its own contract and a private binding. */
const SYNTHETIC_CONTRACT: UnoModuleContract = Object.freeze({
  id: "content.stats" as const,
  contract: UNO_MODULE_CONTRACT_VERSION,
  children: Object.freeze({ kind: "none" as const }),
  readProps: (input: unknown) =>
    typeof input === "object" && input !== null && typeof (input as { text?: unknown }).text === "string"
      ? { ok: true as const, props: { text: (input as { text: string }).text } }
      : { ok: false as const, reason: "document:invalid-props" as const },
});

const SYNTHETIC = {
  id: "content.stats" as const,
  version: 1 as const,
  pageContract: SYNTHETIC_CONTRACT,
};

describe("the module registry", () => {
  it("registers, renders, disables and removes one added module", () => {
    const registry = createUnoModuleRegistry();
    const host = createUnoModuleHost(lookupForRegistry(registry), {
      // A renderer that knows nothing about the registry, the Page document or routing.
      "content.stats": ({ props }) => createElement("p", { className: "synthetic" }, (props as { text: string }).text),
    });

    // Nothing is registered yet, so nothing renders.
    expect(host(SYNTHETIC.id, { text: "hello" })).toBeNull();

    expect(registry.register(SYNTHETIC).ok).toBe(true);
    expect(registry.isEnabled(SYNTHETIC.id)).toBe(true);
    expect(registry.enabled().map((descriptor) => descriptor.id)).toEqual([SYNTHETIC.id]);
    // The descriptor carries the contract the reader consults, and nothing else about rendering.
    expect(registry.get(SYNTHETIC.id)?.pageContract?.id).toBe(SYNTHETIC.id);

    // The host renders the module it was handed, and only while the live lookup admits the id.
    expect(renderToStaticMarkup(host(SYNTHETIC.id, { text: "hello" }) as never)).toContain("hello");

    // Disabled: the module stays registered but cannot be invoked or rendered.
    expect(registry.disable(SYNTHETIC.id).ok).toBe(true);
    expect(registry.isEnabled(SYNTHETIC.id)).toBe(false);
    expect(host(SYNTHETIC.id, { text: "hello" })).toBeNull();
    expect(lookupForRegistry(registry)(SYNTHETIC.id)).toBeUndefined();

    // Re-enabled, then removed: no descriptor remains.
    expect(registry.enable(SYNTHETIC.id).ok).toBe(true);
    expect(registry.remove(SYNTHETIC.id).ok).toBe(true);
    expect(registry.get(SYNTHETIC.id)).toBeUndefined();
    expect(host(SYNTHETIC.id, { text: "hello" })).toBeNull();
  });


  it("refuses an unapproved id, a wrong version, a duplicate, an unknown or missing dependency and a needed module", () => {
    const registry = createUnoModuleRegistry();
    expect(registry.register({ ...SYNTHETIC, id: "content.unknown" as never }).ok).toBe(false);
    expect(registry.register({ ...SYNTHETIC, version: 2 as never })).toEqual({
      ok: false,
      reason: "module:incompatible-version",
    });
    expect(registry.register({ ...SYNTHETIC, requires: ["interaction.tabs"] }).ok).toBe(false);
    expect(registry.register({ ...SYNTHETIC, requires: ["content.unknown" as never] }).ok).toBe(false);

    expect(registry.register(SYNTHETIC).ok).toBe(true);
    expect(registry.register(SYNTHETIC)).toEqual({ ok: false, reason: "module:duplicate" });

    // A module another enabled module requires cannot be removed while that dependency stands.
    const dependent = {
      id: "content.pricing" as const,
      version: 1 as const,
      requires: [SYNTHETIC.id] as const,
    };
    expect(registry.register(dependent).ok).toBe(true);
    expect(registry.remove(SYNTHETIC.id)).toEqual({ ok: false, reason: "module:still-required" });
    expect(registry.remove(dependent.id).ok).toBe(true);
    expect(registry.remove(SYNTHETIC.id).ok).toBe(true);
  });

  it("holds one prerequisite decision across registration, enablement, disablement, removal and re-enablement", () => {
    const registry = createUnoModuleRegistry();
    const base = { id: "layout.stack" as const, version: 1 as const };
    const dependent = { id: "content.pricing" as const, version: 1 as const, requires: ["layout.stack"] as const };

    // A prerequisite must exist before a dependant registers at all.
    expect(registry.register(dependent)).toEqual({ ok: false, reason: "module:missing-dependency" });
    expect(registry.register(base).ok).toBe(true);
    // A prerequisite that exists but is disabled is present, not available.
    expect(registry.disable(base.id).ok).toBe(true);
    expect(registry.register(dependent)).toEqual({ ok: false, reason: "module:dependency-unavailable" });

    // Available again: the dependant registers, and the edge is then live in both directions.
    expect(registry.enable(base.id).ok).toBe(true);
    expect(registry.register(dependent).ok).toBe(true);
    expect(registry.enabled().map((descriptor) => descriptor.id)).toEqual([base.id, dependent.id]);
    expect(registry.disable(base.id)).toEqual({ ok: false, reason: "module:still-required" });
    expect(registry.remove(base.id)).toEqual({ ok: false, reason: "module:still-required" });

    // Disabling the dependant frees the prerequisite — but not the edge. Removal stays refused, because a disabled
    // dependant may be enabled again and must not be enabled against a prerequisite that no longer exists.
    expect(registry.disable(dependent.id).ok).toBe(true);
    expect(registry.disable(base.id).ok).toBe(true);
    expect(registry.enable(dependent.id)).toEqual({ ok: false, reason: "module:dependency-unavailable" });
    expect(registry.remove(base.id)).toEqual({ ok: false, reason: "module:still-required" });

    // Removing the dependant ends the edge; the prerequisite may then go, and re-enablement is an unknown module rather
    // than a resurrection of one that was removed.
    expect(registry.remove(dependent.id).ok).toBe(true);
    expect(registry.remove(base.id).ok).toBe(true);
    expect(registry.enable(dependent.id)).toEqual({ ok: false, reason: "module:unknown-module" });
    expect(registry.enable(base.id)).toEqual({ ok: false, reason: "module:unknown-module" });
  });

  it("applies the prerequisite closure transitively, not just one hop", () => {
    const registry = createUnoModuleRegistry();
    expect(registry.register({ id: "layout.stack", version: 1 }).ok).toBe(true);
    expect(registry.register({ id: "content.pricing", version: 1, requires: ["layout.stack"] }).ok).toBe(true);
    expect(registry.register({ id: "content.timeline", version: 1, requires: ["content.pricing"] }).ok).toBe(true);

    // Neither the middle module nor its own prerequisite may be taken away while the chain is live.
    expect(registry.disable("layout.stack")).toEqual({ ok: false, reason: "module:still-required" });
    expect(registry.disable("content.pricing")).toEqual({ ok: false, reason: "module:still-required" });

    // Tear the chain down from the outside in; it may only be rebuilt from the inside out.
    expect(registry.disable("content.timeline").ok).toBe(true);
    expect(registry.disable("content.pricing").ok).toBe(true);
    expect(registry.disable("layout.stack").ok).toBe(true);
    expect(registry.enable("content.pricing")).toEqual({ ok: false, reason: "module:dependency-unavailable" });
    expect(registry.enable("content.timeline")).toEqual({ ok: false, reason: "module:dependency-unavailable" });
    expect(registry.isEnabled("content.timeline")).toBe(false);
    expect(registry.enabled()).toEqual([]);

    expect(registry.enable("layout.stack").ok).toBe(true);
    expect(registry.enable("content.pricing").ok).toBe(true);
    expect(registry.enable("content.timeline").ok).toBe(true);
    expect(registry.enabled().map((descriptor) => descriptor.id)).toEqual([
      "layout.stack",
      "content.pricing",
      "content.timeline",
    ]);
  });

  it("makes live document admission and the renderer host observe the same prerequisite decision", () => {
    const registry = createUnoModuleRegistry();
    const lookup = lookupForRegistry(registry);
    const contractFor = (id: "layout.stack" | "content.pricing"): UnoModuleContract => ({
      id,
      contract: UNO_MODULE_CONTRACT_VERSION,
      children: { kind: "none" },
      readProps: () => ({ ok: true, props: {} }),
    });
    const host = createUnoModuleHost(lookup, {
      "layout.stack": () => createElement("p", { className: "synthetic" }, "stack"),
      "content.pricing": () => createElement("p", { className: "synthetic" }, "pricing"),
    });
    const page = [
      { id: "a", module: "layout.stack" },
      { id: "b", module: "content.pricing" },
    ];

    // Nothing is registered, so the Page is refused before a renderer is consulted and the host draws nothing.
    expect(unoPageModulesAdmitted(page, lookup)).toBe(false);
    expect(host("content.pricing", {})).toBeNull();

    expect(registry.register({ id: "layout.stack", version: 1, pageContract: contractFor("layout.stack") }).ok).toBe(true);
    expect(
      registry.register({
        id: "content.pricing",
        version: 1,
        pageContract: contractFor("content.pricing"),
        requires: ["layout.stack"],
      }).ok,
    ).toBe(true);
    expect(unoPageModulesAdmitted(page, lookup)).toBe(true);
    expect(renderToStaticMarkup(host("content.pricing", {}) as never)).toContain("pricing");

    // Disabling the dependant is the only way to take it out, and both observers see it at the same moment.
    expect(registry.disable("content.pricing").ok).toBe(true);
    expect(unoPageModulesAdmitted(page, lookup)).toBe(false);
    expect(host("content.pricing", {})).toBeNull();
    expect(host("layout.stack", {})).not.toBeNull();

    // With the dependant disabled the prerequisite may be disabled too — then no declared module is available at all.
    expect(registry.disable("layout.stack").ok).toBe(true);
    expect(unoPageModulesAdmitted([{ id: "a", module: "layout.stack" }], lookup)).toBe(false);
    expect(host("layout.stack", {})).toBeNull();
    expect(registry.enabled()).toEqual([]);
  });

  it("keeps every approved capability enabled in the production composition", () => {
    expect(unoComposition.enabled().map((descriptor) => descriptor.id)).toEqual([...UNO_ALL_CAPABILITIES]);
    expect(unoModulesEnabled(unoComposition, [...UNO_ALL_CAPABILITIES])).toBe(true);
    // A capability the vocabulary does not carry, or a module this build does not enable, is not admitted.
    expect(unoModulesEnabled(unoComposition, ["content.unknown"])).toBe(false);
  });

  it("admits a served Page only when every module it declares is enabled", () => {
    const sections = [
      {
        id: "a",
        module: "layout.stack",
        children: [{ id: "b", module: "content.heading", props: { text: "x", level: 2 } }],
      },
    ];
    expect(collectUnoModuleIds(sections)).toEqual(["layout.stack", "content.heading"]);
    expect(unoPageModulesAdmitted(sections)).toBe(true);
    expect(unoPageModulesAdmitted([{ id: "c", module: "content.not-a-module" }])).toBe(false);
    expect(unoPageModulesAdmitted([{ id: "d", module: 42 }])).toBe(true);
  });

  /**
   * `RR2-M1`: registration transfers ownership of the prerequisite declaration.
   *
   * The defect this replaces was a shallow freeze: the registry copied the descriptor, so the descriptor could not be
   * rewritten, but the `requires` array inside it was still the caller's. `push`, `splice` or an index assignment on that
   * array silently changed the registered dependency graph — which decides availability, Page admission and the host's
   * lookup — through a reference the registry never handed out. Each case below mutates one retained reference and then
   * asks the *registry* what it now believes.
   */
  it("cannot have its registered prerequisite graph altered through the caller's retained array", () => {
    const registry = createUnoModuleRegistry();
    const lookup = lookupForRegistry(registry);
    const contractFor = (id: "layout.stack" | "content.pricing"): UnoModuleContract => ({
      id,
      contract: UNO_MODULE_CONTRACT_VERSION,
      children: { kind: "none" },
      readProps: () => ({ ok: true, props: {} }),
    });
    expect(
      registry.register({ id: "layout.stack", version: 1, pageContract: contractFor("layout.stack") }).ok,
    ).toBe(true);
    const requires: string[] = ["layout.stack"];
    const declaration = { id: "content.pricing" as const, version: 1 as const, requires };
    expect(
      registry.register({ ...declaration, requires: requires as never, pageContract: contractFor("content.pricing") }).ok,
    ).toBe(true);
    expect(registry.isEnabled("content.pricing")).toBe(true);
    expect(unoPageModulesAdmitted([{ id: "a", module: "content.pricing" }], lookup)).toBe(true);

    // The caller still holds its own array. Every way of mutating it must leave the registered graph alone.
    expect(Object.isFrozen(requires)).toBe(false);
    requires.push("content.unknown" as never);
    expect(registry.get("content.pricing")?.requires).toEqual(["layout.stack"]);
    expect(registry.isEnabled("content.pricing")).toBe(true);

    requires.splice(0, 1, "layout.stack", "layout.grid");
    expect(registry.get("content.pricing")?.requires).toEqual(["layout.stack"]);

    requires.length = 0;
    expect(registry.get("content.pricing")?.requires).toEqual(["layout.stack"]);
    expect(registry.enabled().map((descriptor) => descriptor.id)).toEqual(["layout.stack", "content.pricing"]);
    expect(unoPageModulesAdmitted([{ id: "a", module: "content.pricing" }], lookup)).toBe(true);

    // Replacing the array behind the original declaration object is the same attempt by another route.
    (declaration as unknown as { requires: string[] }).requires = [];
    expect(registry.get("content.pricing")?.requires).toEqual(["layout.stack"]);
    expect(registry.disable("layout.stack")).toEqual({ ok: false, reason: "module:still-required" });
  });

  it("cannot have its registered prerequisite graph altered through a returned descriptor", () => {
    const registry = createUnoModuleRegistry();
    expect(registry.register({ id: "layout.stack", version: 1 }).ok).toBe(true);
    const returned = registry.register({ id: "content.pricing", version: 1, requires: ["layout.stack"] });
    expect(returned.ok).toBe(true);
    const descriptor = registry.get("content.pricing");
    expect(descriptor).toBeDefined();

    // The returned value, the stored value and the array inside it are all frozen: a strict-mode write throws rather than
    // silently succeeding, and the graph is unchanged either way.
    expect(Object.isFrozen(descriptor)).toBe(true);
    expect(Object.isFrozen(descriptor?.requires)).toBe(true);
    expect(Object.isFrozen((returned as { value: unknown }).value)).toBe(true);
    expect(() => {
      (descriptor as unknown as { requires: string[] }).requires.push("layout.grid");
    }).toThrow(TypeError);
    expect(() => {
      (descriptor as unknown as { requires: string[] }).requires = [];
    }).toThrow(TypeError);

    expect(registry.get("content.pricing")?.requires).toEqual(["layout.stack"]);
    expect(registry.isEnabled("content.pricing")).toBe(true);
    expect(registry.disable("layout.stack")).toEqual({ ok: false, reason: "module:still-required" });

    // `enabled()` hands out frozen descriptors too, so a caller cannot rewrite the graph it was shown.
    const shown = registry.enabled().find((entry) => entry.id === "content.pricing");
    expect(Object.isFrozen(shown)).toBe(true);
    expect(() => {
      (shown as unknown as { requires: string[] }).requires.push("content.unknown");
    }).toThrow(TypeError);
    expect(registry.get("content.pricing")?.requires).toEqual(["layout.stack"]);
  });

  it("keeps a registration that declared no prerequisites free of them", () => {
    const registry = createUnoModuleRegistry();
    expect(registry.register({ id: "layout.stack", version: 1 }).ok).toBe(true);
    const stored = registry.get("layout.stack");
    expect(stored?.requires).toBeUndefined();
    expect(Object.isFrozen(stored)).toBe(true);
  });
});
