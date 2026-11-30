/**
 * Foundation Uno — the application-link resolvers this build composes.
 *
 * WHAT THIS IS. The one place that maps an **application key** to a capability. The composed capabilities are the Site's
 * authorised public contact destinations — one key per channel, both fed by the same Connect projection; the mapping lives
 * here, in composition, so neither the generic renderer nor the Connect module knows the other exists.
 *
 * WHY HERE. The renderer receives `linkId` → destination and nothing else. It has no table of keys, no knowledge that
 * `public-contact-telephone` exists, and no way to reach a Site it did not render. Connect receives a verified authority
 * and the methods it authorised; it never learns which page asked. Composition is the only layer allowed to know both.
 *
 * SELECTION, NOT GUESSING. A channel with exactly one eligible method answers for itself. A channel with several answers
 * only when the declaration named one by its qualified fact id: answering with the first, the nearest or the newest would
 * publish a fact the owner never chose. A selection that names a method this projection does not hold answers nothing, so
 * a page cannot reach another Site's or a suppressed fact by guessing an id.
 */
import type { PublicContactChannel, PublicContactMethod, PublicContactProjection } from "../connect/public-contact";
import type {
  UnoApplicationLinkResolution,
  UnoApplicationLinkResolver,
  UnoApplicationLinkSelector,
} from "../core/links/uno-application-link";

/** The application keys this build answers. Each is a product capability, not an author's declaration id. */
export const UNO_APPLICATION_KEYS = Object.freeze({
  publicContactEmail: "public-contact-email",
  publicContactTelephone: "public-contact-telephone",
  directions: "directions",
  booking: "booking",
} as const);

/** The channel each composed key speaks for. */
const KEY_CHANNELS: readonly { readonly key: string; readonly channel: PublicContactChannel }[] = Object.freeze([
  Object.freeze({ key: UNO_APPLICATION_KEYS.publicContactEmail, channel: "email" as const }),
  Object.freeze({ key: UNO_APPLICATION_KEYS.publicContactTelephone, channel: "telephone" as const }),
]);

/** Every method of one channel that this projection actually holds. */
function methodsOf(projection: PublicContactProjection, channel: PublicContactChannel): readonly PublicContactMethod[] {
  if (projection.kind !== "available") return [];
  return projection.methods.filter((method) => method.channel === channel);
}

/**
 * The one method a declaration means, or `null`.
 *
 * With a selection the fact id must match exactly; without one the channel must hold exactly one method. Anything else is
 * silence, which the renderer already renders as its inert fallback.
 */
function selectMethod(
  projection: PublicContactProjection,
  channel: PublicContactChannel,
  selector: UnoApplicationLinkSelector,
): PublicContactMethod | null {
  const methods = methodsOf(projection, channel);
  if (selector.fact !== undefined) {
    return methods.find((method) => method.factId === selector.fact) ?? null;
  }
  // `projection.ambiguous` is the same statement at the channel level, but the count is what matters here: exactly one
  // method means no choice has to be made.
  return methods.length === 1 ? (methods[0] ?? null) : null;
}

/**
 * Build the resolver list for one rendered Page.
 *
 * The projection is already scoped to this Site, this Page, this locale and this publication, so a resolver cannot answer
 * for another branch: there is nothing else in it to answer with. An absent, unavailable or withdrawn projection produces
 * resolvers that answer nothing, which is exactly what the renderer's inert fallback already expects.
 *
 * `actions` (`F1`) are resolvers the **composition root** built and handed over. This module assembles the list and knows no action
 * policy, no provider and no place: that keeps the layer honest in both directions — composition never imports an application rule, and
 * an action resolver never learns which declaration id asked it.
 */
export function createUnoApplicationLinkResolvers(input: {
  readonly publicContact: PublicContactProjection;
  readonly actions?: readonly UnoApplicationLinkResolver[];
}): readonly UnoApplicationLinkResolver[] {
  const resolvers: UnoApplicationLinkResolver[] = [];
  for (const { key, channel } of KEY_CHANNELS) {
    resolvers.push((asked: string, selector: UnoApplicationLinkSelector): UnoApplicationLinkResolution | null => {
      if (asked !== key) return null;
      const method = selectMethod(input.publicContact, channel, selector);
      return method === null ? null : { key, href: method.href };
    });
  }
  if (input.actions !== undefined) resolvers.push(...input.actions);
  return Object.freeze(resolvers);
}
