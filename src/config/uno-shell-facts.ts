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
import { resolveUnoBrandAsset, unoBrandAssetContentType } from "../adapters/brand/uno-brand-asset";
import { inspectUnoSurfaceFacts } from "../core/efs/property-facts";
import type { UnoBrandAsset, UnoShellContactFact } from "../core/efs/uno-presentation-shell";
import type { UnoDictionary } from "../core/i18n/uno-dictionary";
import type { UnoPublishedPageAccepted } from "../application/plan-uno-published-page";

/**
 * One declared branding asset, resolved for use in a document (`F6`).
 *
 * `type` is the media type of the accepted file name, so a document can state what it is serving instead of leaving a consumer to guess from a
 * suffix. It comes from the same closed allowlist the reader used to accept the file, so the two can never disagree.
 */
export interface UnoServingBrandMark {
  readonly src: string;
  readonly type: string;
}

/** The servable `src` and media type of one declared branding asset, or `null` when the file is not there or the declaration is refused. */
export function readUnoServingBrandMark(
  asset: UnoBrandAsset | null,
  root: string = process.cwd(),
): UnoServingBrandMark | null {
  if (asset === null) return null;
  const src = resolveUnoBrandAsset(root, asset.path);
  const type = unoBrandAssetContentType(asset.path);
  if (src === null || type === null) return null;
  return Object.freeze({ src, type });
}

/**
 * One contact fact as a link a visitor can use, with the label the owner authored — or, when the owner authored none, the product's
 * own word for that channel, taken from the Page's own dictionary (`F6.8`). English was previously compiled into this file, which put
 * one English label on an otherwise German footer.
 */
function contactLink(
  kind: "phone" | "email",
  fact: { readonly value: string; readonly label?: string },
  copy: UnoDictionary,
): UnoShellContactFact {
  const text = fact.value;
  return Object.freeze({
    href: kind === "phone" ? `tel:${text.replace(/[^+0-9]/gu, "")}` : `mailto:${text}`,
    label: fact.label ?? copy[kind === "phone" ? "contact.labelPhone" : "contact.labelEmail"],
    text,
  });
}

/**
 * The public contact facts of one accepted Page, as footer links.
 *
 * Only facts granted to `publicContact` appear, and only when exactly one of each kind is public to that surface: two phone numbers public to the same
 * surface is an authoring question, and choosing one would be the product deciding which number is the business's.
 */
export function readUnoServingContactLinks(
  page: UnoPublishedPageAccepted,
  copy: UnoDictionary,
): readonly UnoShellContactFact[] {
  const facts = page.facts;
  if (facts === undefined || facts.kind !== "resolved") return Object.freeze([]);
  const links: UnoShellContactFact[] = [];
  const phone = inspectUnoSurfaceFacts(facts.facts, "phone", "publicContact");
  if (phone.state === "one") links.push(contactLink("phone", phone.fact, copy));
  const email = inspectUnoSurfaceFacts(facts.facts, "email", "publicContact");
  if (email.state === "one") links.push(contactLink("email", email.fact, copy));
  return Object.freeze(links);
}
