/**
 * Foundation Uno — generic application-link resolution (`U05`).
 *
 * WHAT THIS IS. The generic boundary between an authored reference and a governed destination. A page document
 * declares `links: { "<id>": { reference: "applicationLink", key: "<application key>" } }`, and an item points at the
 * declaration with `linkId`. This module resolves the declaration's **application key** through injected resolvers and
 * returns the destination, or nothing.
 *
 * WHY THE TWO IDENTIFIERS ARE SEPARATE. The declaration id is the author's local name for a reference inside one Page;
 * the application key is the product capability the reference asks for. A renderer must never recognise a particular
 * declaration id — that would hard-code one author's vocabulary into the generic path — and a resolver must never see a
 * declaration id, because it would then be able to address a Page it does not own.
 *
 * WHAT IT REFUSES. A key no resolver knows, a resolver that answers `null`, a destination that is not an admissible
 * absolute `mailto:` or `https:` URL (or the closed literal telephone form described below), and a destination containing
 * credentials or a control character. A refused reference is simply absent from the table, so the renderer keeps its
 * inert text: no fallback destination is invented and no error page confirms that a capability exists.
 *
 * WHY A TELEPHONE IS ADMITTED HERE. A `tel:` href is still **not** an authored destination: `classifyAuthorDestination`
 * refuses it, and an author cannot write one. It is admitted only as the answer of a resolver, built from a governed
 * public contact fact, and only in one closed shape — `tel:+<digits>` with at most one `;ext=<digits>` — which cannot
 * carry a second number, a header, a parameter or a separator. That is narrower than every authored form and is the
 * reason the telephone channel can complete without widening the authoring contract.
 *
 * WHAT IT IS NOT. It is not a router, a redirect, a prefetch or a probe. It performs no I/O and reads no request; the
 * caller supplies resolvers that were composed from infrastructure it already trusts.
 */
import { classifyAuthorDestination } from "../safe-author-url";

/** One resolved reference: the application key that answered, and the destination it authorised. */
export interface UnoApplicationLinkResolution {
  readonly key: string;
  readonly href: string;
}

/**
 * What a declaration asked for beyond its key: the qualified identity of the governed fact it means, when it named one.
 *
 * A channel with several eligible facts has no single destination, so a page that means one of them says which. The
 * selector is opaque to this boundary — it is passed through unchanged — and a resolver that does not need it ignores it.
 */
export interface UnoApplicationLinkSelector {
  readonly fact?: string;
  /**
   * `F1`: the authored place id a declaration named, when the capability it asks for reads one.
   *
   * Opaque here by the same rule as `fact`: this boundary passes it through and never validates, resolves or compares it. A resolver
   * that has no use for a place ignores it.
   */
  readonly place?: string;
}

/** A resolver answers for the application keys it owns, or nothing at all. */
export type UnoApplicationLinkResolver = (
  key: string,
  selector: UnoApplicationLinkSelector,
) => UnoApplicationLinkResolution | null;

/**
 * The one admitted telephone destination: `tel:` and a canonical international number, optionally with one extension.
 *
 * Digits and the two fixed literals only, so nothing else can be smuggled into the URI — no second number after a comma,
 * no `?` parameter, no `#` fragment, no whitespace and no percent escape.
 */
const TELEPHONE_HREF_PATTERN = /^tel:\+[0-9]{1,15}(?:;ext=[0-9]{1,8})?$/u;

/** True when a resolved destination is admissible for a generic application link. */
export function isAdmissibleApplicationHref(href: unknown): href is string {
  if (typeof href !== "string") return false;
  // The telephone form is proved on its own, before the authored-destination classifier sees it: that classifier must keep
  // refusing every authored `tel:`, and this boundary must admit the one literal a resolver may answer with.
  if (href.startsWith("tel:")) return TELEPHONE_HREF_PATTERN.test(href);
  const verdict = classifyAuthorDestination(href);
  // Only the two categories the established authoring contract admits: a mailbox and a public `https` URL. `tel:` is
  // deliberately excluded here, exactly as it is excluded from every other authored destination.
  if (!verdict.accepted || (verdict.category !== "mailto" && verdict.category !== "https")) return false;
  if (/[\r\n\u0000-\u001f\u007f]/u.test(href)) return false;
  if (verdict.category === "mailto") {
    // A mailbox and nothing else. The classifier admits the `mailto` scheme; this boundary additionally refuses a
    // `?`, `&`, `,`, `;`, `%`, quote or space in the address, so the destination cannot carry a second recipient, a
    // subject or an injected header.
    const address = href.slice("mailto:".length);
    if (/[?&=,;%\s"'<>()[\]\\]/u.test(address)) return false;
    if (!/^[^@]+@[^@.]+(?:\.[^@.]+)+$/u.test(address)) return false;
  }
  if (verdict.category === "https") {
    try {
      const url = new URL(href);
      if (url.username !== "" || url.password !== "") return false;
    } catch {
      return false;
    }
  }
  return true;
}

/** The declarations one Page carries: id → application key, and the fact it selects when it names one. */
export type UnoApplicationLinkDeclarations = Readonly<
  Record<string, { readonly key: string; readonly fact?: string; readonly place?: string }>
>;

/**
 * Resolve every declared reference once, through the resolver that claims its key.
 *
 * The returned table is keyed by **declaration id**, which is what the renderer holds, and each value is the
 * destination the resolver authorised. A declaration whose key nobody claims, or whose answer is inadmissible, is
 * absent — never mapped to an empty string, so a renderer test for `has()` is meaningful.
 */
export function resolveUnoApplicationLinks(
  declarations: UnoApplicationLinkDeclarations | undefined,
  resolvers: readonly UnoApplicationLinkResolver[],
): ReadonlyMap<string, string> {
  const resolved = new Map<string, string>();
  if (declarations === undefined) return resolved;

  for (const [id, declaration] of Object.entries(declarations)) {
    const key = declaration?.key;
    if (typeof key !== "string" || key.length === 0) continue;
    const selector: UnoApplicationLinkSelector = Object.freeze({
      ...(typeof declaration?.fact === "string" && declaration.fact.length > 0 ? { fact: declaration.fact } : {}),
      ...(typeof declaration?.place === "string" && declaration.place.length > 0 ? { place: declaration.place } : {}),
    });
    for (const resolver of resolvers) {
      const answer = resolver(key, selector);
      if (answer === null) continue;
      // A resolver may only answer for the key it was asked about, and only with an admissible destination.
      if (answer.key !== key || !isAdmissibleApplicationHref(answer.href)) break;
      resolved.set(id, answer.href);
      break;
    }
  }

  return resolved;
}
