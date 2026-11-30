/**
 * Foundation Uno — the words of a refusal (`F4`, completed by `F5`).
 *
 * WHAT THIS IS. The dictionary a not-found document renders, **and the language that dictionary is actually written in**: the declared default locale of
 * the Site that owns this request authority, when the authority names exactly one Site and that locale has a dictionary; the product's English reference
 * set otherwise.
 *
 * WHY THE LANGUAGE TRAVELS WITH THE COPY. A refusal names no Page, so it has no representation and no locale of its own — and the document it lands in can
 * still only tell the truth about the language of the words it contains. Returning the two together is what lets that document state `lang` accurately
 * even when the copy is not English, instead of inheriting a label from a layout that knew nothing about this response.
 *
 * WHY THAT IS THE HONEST ANSWER. What a refused address does have is the authority it arrived on. When one Site is bound to that authority, that Site's
 * **declared** default locale is a fact about the publication, and a refusal can speak it. When several Sites share the authority, or none does, choosing
 * any one of them would be speaking for a Site that did not answer — so the neutral reference set is used instead, which is the same language the
 * byte-stable static refusal in `src/proxy.ts` uses.
 *
 * WHAT IT IS NOT. It cannot redirect, cannot name a Site in the document, and cannot pick a language from the request: no `Accept-Language`, cookie or path
 * participates.
 */
import { planUnoServingDiscovery } from "./uno-serving";
import { readUnoServingDictionary } from "./uno-dictionaries";
import { UNO_DICTIONARY_REFERENCE, type UnoDictionary } from "../core/i18n/uno-dictionary";

/** One refusal presentation: the words, and the language they are written in. */
export interface UnoNotFoundPresentation {
  readonly copy: UnoDictionary;
  /** The tag the copy is written in. `"en"` for the reference set, which is English by construction. */
  readonly lang: string;
}

/** The refusal presentation for one request authority. Never throws; the reference set is the fallback. */
export async function readUnoNotFoundPresentation(host: string): Promise<UnoNotFoundPresentation> {
  const neutral: UnoNotFoundPresentation = Object.freeze({ copy: UNO_DICTIONARY_REFERENCE, lang: "en" });
  try {
    const discovery = await planUnoServingDiscovery(host);
    if (discovery.status !== "planned") return neutral;
    const site = discovery.plan.site;
    const defaultLocale = discovery.plan.defaultLocale;
    if (site === undefined || defaultLocale === undefined) return neutral;
    const resolved = readUnoServingDictionary({
      facetId: site.facetId,
      siteId: site.siteId,
      localeTag: defaultLocale,
      defaultLocale,
    });
    // A refusal names no Page, so it also names no authored locale: when the Site's declared default has no dictionary, the neutral reference set
    // answers — the same language, and the same label, as the byte-stable responder document.
    if (!resolved.ok) return neutral;
    if (resolved.source === "reference") return neutral;
    return Object.freeze({ copy: resolved.dictionary, lang: resolved.localeTag });
  } catch {
    return neutral;
  }
}
