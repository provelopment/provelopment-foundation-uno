/**
 * Foundation Uno — the shell's own facts: branding artwork and the governed public contact links (`F5`).
 *
 * WHAT THIS IS. Two narrow reads the shell needs and nothing else: whether an authored branding file is actually there, and which public contact facts an
 * owner granted to the **publicContact** surface.
 *
 * WHAT IT DOES NOT DO. It publishes no fact the owner did not grant to that exact surface: the phone number a Site publishes in structured data is *not*
 * therefore shown in the footer, because the two are separate grants. It invents nothing when a grant is absent, when two facts are public to the same
 * surface (an authoring question, never a resolver's choice), or when the site states no title at all.
 */
import { resolveUnoBrandAsset } from "../adapters/brand/uno-brand-asset";
import type { UnoSiteContactFact } from "../components/uno-site-shell";
import { inspectUnoSurfaceFacts } from "../core/efs/property-facts";
import type { UnoBrandAsset } from "../core/efs/uno-presentation-shell";
import type { UnoPublishedPageAccepted } from "../application/plan-uno-published-page";

/** The servable `src` of one declared branding asset, or `null` when the file is not there or the declaration is refused. */
export function readUnoServingBrandMark(asset: UnoBrandAsset | null, root: string = process.cwd()): { readonly src: string } | null {
  if (asset === null) return null;
  const src = resolveUnoBrandAsset(root, asset.path);
  return src === null ? null : Object.freeze({ src });
}

/** One contact fact as a link a visitor can use, with the label the owner authored. */
function contactLink(kind: "phone" | "email", fact: { readonly value: string; readonly label?: string }): UnoSiteContactFact {
  const text = fact.value;
  return Object.freeze({
    href: kind === "phone" ? `tel:${text.replace(/[^+0-9]/gu, "")}` : `mailto:${text}`,
    label: fact.label ?? (kind === "phone" ? "Telephone" : "Email"),
    text,
  });
}

/**
 * The public contact facts of one accepted Page, as footer links.
 *
 * Only facts granted to `publicContact` appear, and only when exactly one of each kind is public to that surface: two phone numbers public to the same
 * surface is an authoring question, and choosing one would be the product deciding which number is the business's.
 */
export function readUnoServingContactLinks(page: UnoPublishedPageAccepted): readonly UnoSiteContactFact[] {
  const facts = page.facts;
  if (facts === undefined || facts.kind !== "resolved") return Object.freeze([]);
  const links: UnoSiteContactFact[] = [];
  const phone = inspectUnoSurfaceFacts(facts.facts, "phone", "publicContact");
  if (phone.state === "one") links.push(contactLink("phone", phone.fact));
  const email = inspectUnoSurfaceFacts(facts.facts, "email", "publicContact");
  if (email.state === "one") links.push(contactLink("email", email.fact));
  return Object.freeze(links);
}
