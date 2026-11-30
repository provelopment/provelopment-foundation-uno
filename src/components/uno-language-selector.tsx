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
 * WHAT IT IS NOT. It is not a locale negotiation: it never redirects, never guesses a language, and never turns a saved preference into a
 * destination. Selecting a link is a plain navigation to an address the publication already authorized; the one client behaviour is remembering
 *
 * NO SCRIPT, NO STORAGE. The links are real anchors in the server-rendered document, so the selector works with JavaScript disabled, and the
 * product stores no preference at all — no cookie, no storage, no identifier. The mark beside a destination comes from the request's own language
 * header, mapped through the Site's declared short-locale keys, and from nothing the visitor cannot see in the address bar.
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
}

/** Render the selector, or nothing at all when this Page has only one representation. */
export function UnoLanguageSelector({
  currentLocaleTag,
  entries,
  copy,
  preferredLocaleTag,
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
              <a
                aria-current={current ? "true" : undefined}
                className="uno-language__link"
                data-uno-preferred={preferred ? "true" : undefined}
                href={entry.href}
                hrefLang={entry.localeTag}
                lang={entry.localeTag}
                {...(current ? {} : { "data-uno-language-choice": entry.localeTag })}
              >
                {entry.name}
              </a>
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
