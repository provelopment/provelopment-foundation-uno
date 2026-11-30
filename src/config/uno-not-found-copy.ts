/**
 * Foundation Uno — the words of a refusal (`F4`).
 *
 * WHAT THIS IS. The dictionary a not-found document renders: the declared default locale of the Site that owns this request authority, when the
 * authority names exactly one Site, and the product's English reference set otherwise.
 *
 * WHY THAT IS THE HONEST ANSWER. A refused address has no Page, so it has no representation and no locale of its own. What it does have is the
 * authority it arrived on. When one Site is bound to that authority, that Site's **declared** default locale is a fact about the publication, and
 * a refusal can speak it. When several Sites share the authority, or none does, choosing any one of them would be speaking for a Site that did not
 * answer — so the neutral reference set is used instead, which is the same language the byte-stable static refusal in `src/proxy.ts` uses.
 *
 * WHAT IT IS NOT. It cannot redirect, cannot name a Site in the document, and cannot pick a language from the request: no `Accept-Language`, cookie
 * or path participates.
 */
import { planUnoServingDiscovery } from "./uno-serving";
import { readUnoServingDictionary } from "./uno-dictionaries";
import { UNO_DICTIONARY_REFERENCE, type UnoDictionary } from "../core/i18n/uno-dictionary";

/** The refusal copy for one request authority. Never throws; the reference set is the fallback. */
export async function readUnoNotFoundCopy(host: string): Promise<UnoDictionary> {
  try {
    const discovery = await planUnoServingDiscovery(host);
    if (discovery.status !== "planned") return UNO_DICTIONARY_REFERENCE;
    const site = discovery.plan.site;
    const defaultLocale = discovery.plan.defaultLocale;
    if (site === undefined || defaultLocale === undefined) return UNO_DICTIONARY_REFERENCE;
    const resolved = readUnoServingDictionary({
      facetId: site.facetId,
      siteId: site.siteId,
      localeTag: defaultLocale,
      defaultLocale,
    });
    // A refusal names no Page, so it also names no authored locale: when the Site's declared default has no dictionary, the neutral reference set
    // answers — the same language the byte-stable responder document uses.
    if (!resolved.ok) return UNO_DICTIONARY_REFERENCE;
    return resolved.source === "reference" ? UNO_DICTIONARY_REFERENCE : resolved.dictionary;
  } catch {
    return UNO_DICTIONARY_REFERENCE;
  }
}
