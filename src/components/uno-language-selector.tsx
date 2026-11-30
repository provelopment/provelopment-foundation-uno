/**
 * Foundation Uno — the language selector (`F4`).
 *
 * WHAT THIS IS. One navigation landmark listing the **published** locales of the Page being served: the current representation marked with
 * `aria-current`, and one ordinary link per other representation, each labelled with that language's own name and carrying `hreflang` and `lang`
 * so a screen reader announces the destination's language rather than reading a German label in an English voice.
 *
 * WHERE THE LIST COMES FROM. The authority-scoped discovery plan, which is the same plan the metadata's `hreflang` alternates come from. Every
 * entry is a public Page of this Site in another locale; an unlisted representation contributes nothing, a sibling Site contributes nothing, and
 * a locale the Site does not publish cannot appear because nobody offered it.
 *
 * WHAT IT IS NOT. It is not a locale negotiation: it never redirects, never guesses a language, and never turns a saved preference into a document.
 * The served representation is whatever the address names; the mark beside another destination is the visitor's stated preference, never a choice
 * made for them.
 *
 * NO SCRIPT, AND ONE NARROW FIRST-PARTY MECHANISM. The links are real anchors in the server-rendered document, so the selector works with JavaScript
 * disabled. Each destination points at `/uno-language/<locale-key>/<route-path>` — one same-origin address that records the explicit choice and answers
 * `303` to that representation's canonical path (`F5`). No script, no client island, no storage on the Page: the Page still reads no cookie, so what it
 * serves cannot vary by one, and the only cookie in the product is written by that one address.
 */
import type { UnoSiteLanguageEntry } from "../application/plan-uno-language-options";
import { UNO_DICTIONARY_REFERENCE, type UnoDictionary } from "../core/i18n/uno-dictionary";

/** One rendered destination: the planned entry plus the endonym its own dictionary supplies. */
export interface UnoLanguageSelectorProps {
  /** The locale tag of the representation being served. */
  readonly currentLocaleTag: string;
  readonly entries: readonly UnoSiteLanguageEntry[];
  /** The dictionary of the served locale, which names the landmark and the current marker. */
  readonly copy: UnoDictionary;
  /** The locale this visitor appears to prefer, when the resolver found one. Marked, never followed. */
  readonly preferredLocaleTag: string | null;
  /**
   * The one address that records an explicit choice of one destination (`F5`). A function rather than a fixed shape, because only the caller knows the
   * Page's own route path: the selector never assembles an address from publication identifiers it happens to hold.
   */
  readonly choiceHrefOf: (localeTag: string) => string;
}

/** Render the selector, or nothing at all when this Page has only one representation. */
export function UnoLanguageSelector({
  currentLocaleTag,
  entries,
  copy,
  preferredLocaleTag,
  choiceHrefOf,
}: UnoLanguageSelectorProps) {
  // A single destination is not a choice: an installed base with one locale renders no language control at all.
  if (entries.length < 2) return null;

  return (
    <nav aria-label={copy["language.label"]} className="uno-language">
      <ul className="uno-language__list">
        {entries.map((entry) => {
          const current = entry.localeTag === currentLocaleTag;
          const preferred = !current && entry.localeTag === preferredLocaleTag;
          return (
            <li className="uno-language__item" key={entry.localeTag}>
              {current ? (
                // The representation being read is a statement, not a choice: it marks itself and offers nothing to submit.
                <a aria-current="true" className="uno-language__link" href={entry.href} hrefLang={entry.localeTag} lang={entry.localeTag}>
                  {entry.name}
                </a>
              ) : (
                // Every other representation is one POST away. Reading the address with GET changes nothing.
                <form action={choiceHrefOf(entry.localeTag)} className="uno-language__form" method="post" rel="nofollow">
                  <button
                    className="uno-language__link"
                    data-uno-language-choice={entry.localeTag}
                    data-uno-preferred={preferred ? "true" : undefined}
                    lang={entry.localeTag}
                    type="submit"
                  >
                    {entry.name}
                  </button>
                </form>
              )}
              {current ? <span className="uno-language__current">{copy["language.current"]}</span> : null}
              {preferred ? <span className="uno-language__preferred">{copy["language.preferred"]}</span> : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The fallback words, exported so a caller without a dictionary still renders labels rather than raw keys. */
export const UNO_LANGUAGE_SELECTOR_FALLBACK_COPY = UNO_DICTIONARY_REFERENCE;
