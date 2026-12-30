/**
 * Foundation Uno — the one interface-copy dictionary (`F4`).
 *
 * WHAT THIS IS. Uno's complete, closed vocabulary of **platform interface strings**: the words the product itself says — navigation and
 * accessibility labels, language selection, contact fields and transactional outcomes, video consent and unload, carousel controls, the
 * not-found and recovery presentations. One catalogue, one validator, one formatting rule, so a deployment can author a translation and a
 * component can ask for a key without either side inventing a second vocabulary.
 *
 * WHAT IT IS NOT. It is not authored content. Page titles, section copy, action labels and place descriptions are the adopter's words, live in
 * the adopter's documents and are localized by the adopter authoring a representation — they are never dictionary keys. Mixing the two is how
 * a product ends up "translating" a customer's prose.
 *
 * WHY A CLOSED CATALOGUE AND NOT A FLAT MAP. A dictionary is only useful if it is *complete*: one missing key is a visible English sentence in
 * the middle of a Spanish page. So every key is declared here with the placeholders it may carry, a dictionary must supply **every** key, an
 * unknown key is refused rather than ignored, and a translation that drops or renames a `{token}` is refused because formatting it would
 * either throw or silently print braces.
 *
 * NO INFERENCE. Nothing here derives one locale from another: a dictionary describes exactly one locale, named by the file it came from, and
 * this module never looks at a language subtag to decide what a translation means.
 *
 * PURITY. Framework-free, dependency-free, no file, environment, clock, network or request. Importing it executes nothing.
 */

/**
 * The catalogue: every key, and the placeholder names that key's text may carry, in the order they read.
 *
 * A key with no placeholders is a complete sentence or label; a key with placeholders is formatted by `formatUnoDictionaryText`, which is the
 * only place a brace is interpreted.
 */
export const UNO_DICTIONARY_CATALOGUE = Object.freeze({
  "a11y.skipToContent": Object.freeze([]),
  "nav.primary": Object.freeze([]),
  /** The rail's own disclosure and the composition choice (`UX-01`, `UX-05`): interface words, never authored labels. */
  "nav.rail.label": Object.freeze([]),
  "nav.composition.label": Object.freeze([]),
  "nav.composition.sidebar": Object.freeze([]),
  "nav.composition.bar": Object.freeze([]),
  /** `OWNER-LIVE-03`: the menu-location chooser's own name, its three options and the collapsed-bar disclosure. Optional (see the list below). */
  "nav.menu.label": Object.freeze([]),
  "nav.menu.sidebar": Object.freeze([]),
  "nav.menu.top": Object.freeze([]),
  "nav.menu.bottom": Object.freeze([]),
  /** The name of the control that moves a visitor between the published Sites of this one Entity: interface words, never an authored label. */
  "site.label": Object.freeze([]),
  /** `WO-STD-008`: the four selector names. Optional, so a dictionary authored before the selectors still renders; each falls back to the
   * nearest generic entry, and finally to the authored value the control is showing. */
  "context.facet": Object.freeze([]),
  "context.site": Object.freeze([]),
  "context.page": Object.freeze([]),
  /** `OWNER-LIVE-05` AC5: the Page selector's two group names. Optional, with existing generic fallbacks (see the list below). */
  "context.page.content": Object.freeze([]),
  "context.page.legal": Object.freeze([]),
  "context.language": Object.freeze([]),
  "language.label": Object.freeze([]),
  "language.name": Object.freeze([]),
  "language.current": Object.freeze([]),
  /** The annotation beside a destination the visitor appears to prefer; a statement, not a second link label. */
  "language.preferred": Object.freeze([]),
  "carousel.label": Object.freeze([]),
  /** `F6.13`: the role description a screen reader announces for the slide group — a noun, so it is translated. */
  "carousel.role": Object.freeze([]),
  "carousel.previous": Object.freeze([]),
  "carousel.next": Object.freeze([]),
  "carousel.position": Object.freeze(["index", "count"]),
  "video.activate": Object.freeze(["provider"]),
  "video.openOn": Object.freeze(["provider"]),
  "video.unload": Object.freeze([]),
  "video.restricted": Object.freeze(["provider"]),
  "video.consent": Object.freeze(["provider"]),
  "contact.formHeading": Object.freeze([]),
  "contact.labelName": Object.freeze([]),
  "contact.labelEmail": Object.freeze([]),
  "contact.labelSubject": Object.freeze([]),
  "contact.labelMessage": Object.freeze([]),
  "contact.requiredHint": Object.freeze([]),
  "contact.lengthHint": Object.freeze(["count"]),
  "contact.submit": Object.freeze([]),
  "contact.sending": Object.freeze([]),
  "contact.statusInvalid": Object.freeze([]),
  "contact.summaryHeading": Object.freeze([]),
  "contact.statusOff": Object.freeze([]),
  "contact.statusUnavailable": Object.freeze([]),
  "contact.statusNotSent": Object.freeze([]),
  "contact.statusOfflineAccepted": Object.freeze([]),
  "contact.statusProviderAccepted": Object.freeze([]),
  "contact.statusRefused": Object.freeze([]),
  "contact.statusAmbiguous": Object.freeze([]),
  "contact.fieldRequired": Object.freeze([]),
  "contact.fieldEmailInvalid": Object.freeze([]),
  "contact.fieldTooLong": Object.freeze([]),
  "contact.honeypot": Object.freeze([]),
  /** `F6.8`: the footer's telephone label, used only when the owner authored no label of their own. */
  "contact.labelPhone": Object.freeze([]),
  "notFound.title": Object.freeze([]),
  "notFound.body": Object.freeze([]),
  "notFound.home": Object.freeze([]),
  "error.title": Object.freeze([]),
  "error.body": Object.freeze([]),
  "error.retry": Object.freeze([]),
  "footer.nav": Object.freeze([]),
  "footer.legal": Object.freeze([]),
  "footer.contact": Object.freeze([]),
  "theme.label": Object.freeze([]),
  "theme.light": Object.freeze([]),
  "theme.dark": Object.freeze([]),
  "theme.auto": Object.freeze([]),
  "business.heading": Object.freeze([]),
  "business.hours": Object.freeze([]),
  "business.timeZone": Object.freeze([]),
  "business.exceptional": Object.freeze([]),
  "business.social": Object.freeze([]),
  "business.locations": Object.freeze([]),
  "business.directions": Object.freeze([]),
  "layout.label": Object.freeze([]),
  "layout.narrow": Object.freeze([]),
  "layout.wide": Object.freeze([]),
  "business.closed": Object.freeze([]),
  "error.home": Object.freeze([]),
} as const);

/** Every key of the catalogue. */
export type UnoDictionaryKey = keyof typeof UNO_DICTIONARY_CATALOGUE;

/**
 * The keys a dictionary **may** omit without being refused (`R1`).
 *
 * WHY ANY KEY IS OPTIONAL. A key that arrived after a dictionary was authored must not turn an otherwise complete translation into a refused
 * Page: the product would stop serving a website whose only fault is that it predates one word. So a key may be declared **optional**, and the
 * omission has a defined effect — the capability that would say that word is simply not rendered, exactly as if the Site had not offered it.
 * Nothing is invented and no other language stands in: the dictionary stays the adopter's words, and the audit in `OPERATIONS.md` still names
 * the missing key so it can be added deliberately.
 *
 * A key that is **not** listed here stays required, so the original guarantee is intact: one missing required key is still a refusal.
 */
export const UNO_DICTIONARY_OPTIONAL_KEYS = Object.freeze([
  "site.label",
  // `WO-STD-008`: the four selector names arrived after every shipped dictionary was written, so each is optional. An installation that has not
  // authored them still renders — the selector falls back — instead of refusing every Page over one missing word.
  "context.facet",
  "context.site",
  "context.page",
  // `OWNER-LIVE-05` AC5: the Page selector's two group names arrived after every shipped dictionary was written, so each is optional.
  // An older catalogue still renders a grouped selector through the required `nav.primary` and `footer.legal` words, exactly as it renders
  // the selector's own name through `context.page`; no English word is ever invented for a non-English catalogue.
  "context.page.content",
  "context.page.legal",
  "context.language",
  // `OWNER-LIVE-03`: the menu-location and menu-toggle words arrived after every shipped dictionary was written, so each is optional. An older
  // catalogue keeps rendering the same controls through the original composition words (`nav.composition.*` / `nav.rail.label`) instead of refusing
  // a Page over one missing label.
  "nav.menu.label",
  "nav.menu.sidebar",
  "nav.menu.top",
  "nav.menu.bottom",
] as const);

/** One key a dictionary may omit. */
export type UnoDictionaryOptionalKey = (typeof UNO_DICTIONARY_OPTIONAL_KEYS)[number];

/** One key a dictionary must supply. */
export type UnoDictionaryRequiredKey = Exclude<UnoDictionaryKey, UnoDictionaryOptionalKey>;

/** Whether a catalogue key may be omitted. */
function isOptionalKey(key: UnoDictionaryKey): key is UnoDictionaryOptionalKey {
  return (UNO_DICTIONARY_OPTIONAL_KEYS as readonly string[]).includes(key);
}

/** The required keys, in declaration order: what the upgrade audit asks an authored dictionary to supply. */
export const UNO_DICTIONARY_REQUIRED_KEYS: readonly UnoDictionaryRequiredKey[] = Object.freeze(
  (Object.keys(UNO_DICTIONARY_CATALOGUE) as UnoDictionaryKey[]).filter(
    (key): key is UnoDictionaryRequiredKey => !isOptionalKey(key),
  ),
);

/** The declared bounds. Each refuses rather than truncating. */
export const UNO_DICTIONARY_LIMITS = Object.freeze({
  textLength: 300,
  keys: Object.keys(UNO_DICTIONARY_CATALOGUE).length,
});

/** The closed refusal vocabulary: one literal per failure family, plus the key that failed. */
export type UnoDictionaryRefusal =
  | "i18n:not-object"
  | "i18n:unknown-key"
  | "i18n:missing-key"
  | "i18n:invalid-text"
  | "i18n:placeholder-mismatch"
  | "i18n:invalid-override";

/** One refusal with the key it concerns, when a key is what failed. Never carries a value. */
export interface UnoDictionaryIssue {
  readonly reason: UnoDictionaryRefusal;
  readonly key?: string;
}

/**
 * One complete dictionary: every **required** catalogue key is present, so a component can never meet a hole where it needs a word, and an
 * optional key is present only when the dictionary's author wrote it.
 */
export type UnoDictionary = Readonly<Record<UnoDictionaryRequiredKey, string>> &
  Readonly<Partial<Record<UnoDictionaryOptionalKey, string>>>;

/** A partial translation: only keys the catalogue already defines may appear. */
export type UnoDictionaryOverride = Readonly<Partial<Record<UnoDictionaryKey, string>>>;

/** The tagged results. */
export type UnoDictionaryResult =
  | { readonly ok: true; readonly dictionary: UnoDictionary }
  | { readonly ok: false; readonly issue: UnoDictionaryIssue };


/** A plain own-data record, or `null`. */
function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** One authored interface string: bounded, trimmed, no control character and no line break. */
function isCopy(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= UNO_DICTIONARY_LIMITS.textLength &&
    value.trim() === value &&
    !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)
  );
}

/** Every `{token}` a string names, deduplicated and sorted, so two spellings of the same set compare equal. */
export function unoDictionaryPlaceholders(value: string): readonly string[] {
  const found = new Set<string>();
  for (const [, token] of value.matchAll(/\{([a-z][a-z0-9]*)\}/gu)) {
    if (token !== undefined) found.add(token);
  }
  return Object.freeze([...found].sort());
}

/** Whether one value carries exactly the placeholders its key declares. */
function placeholdersMatch(key: UnoDictionaryKey, value: string): boolean {
  const expected = [...UNO_DICTIONARY_CATALOGUE[key]].sort();
  const actual = unoDictionaryPlaceholders(value);
  return expected.length === actual.length && expected.every((token, index) => token === actual[index]);
}

/** A key is one the catalogue declares; anything else is refused rather than ignored. */
function isDictionaryKey(value: unknown): value is UnoDictionaryKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(UNO_DICTIONARY_CATALOGUE, value);
}

/** The catalogue keys, in declaration order, so diagnostics and formatting are deterministic. */
const CATALOGUE_KEYS = Object.freeze(Object.keys(UNO_DICTIONARY_CATALOGUE) as readonly UnoDictionaryKey[]);

/** Refuse one candidate with one closed reason. */
function refuse(issue: UnoDictionaryIssue): { readonly ok: false; readonly issue: UnoDictionaryIssue } {
  return { ok: false, issue: Object.freeze({ ...issue }) };
}

/**
 * Validate one **complete** dictionary.
 *
 * Order of refusal is fixed: not-an-object, then the first unknown key, then the first missing key, then the first malformed text, then the
 * first placeholder mismatch — so a caller can say exactly which of the five mistakes was made, and a repair never has to guess.
 */
export function readUnoDictionary(value: unknown): UnoDictionaryResult {
  if (!value || isRecord(value) !== true) return refuse({ reason: "i18n:not-object" });
  for (const key of Object.keys(value)) {
    if (!isDictionaryKey(key)) return refuse({ reason: "i18n:unknown-key", key });
  }
  for (const key of CATALOGUE_KEYS) {
    // An optional key may be absent; a required one may not. This is the whole of the migration compatibility: a dictionary authored before
    // the key existed is complete without it, and the one capability that would have said that word stays silent instead of the Page vanishing.
    if (isOptionalKey(key)) continue;
    if (!Object.prototype.hasOwnProperty.call(value, key)) return refuse({ reason: "i18n:missing-key", key });
  }
  // A plain object, not a null-prototype record: this value crosses the client boundary, and React can only serialise an ordinary object.
  const dictionary: Record<string, string> = {};
  for (const key of CATALOGUE_KEYS) {
    // A key that is present is judged exactly as a required one: an optional key that is supplied badly is still a refusal, not a silent drop.
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
    const text = value[key];
    if (!isCopy(text)) return refuse({ reason: "i18n:invalid-text", key });
    if (!placeholdersMatch(key, text)) return refuse({ reason: "i18n:placeholder-mismatch", key });
    dictionary[key] = text;
  }
  return { ok: true, dictionary: Object.freeze(dictionary) as UnoDictionary };
}

/**
 * Validate one Site **override**: a partial dictionary that may only name catalogue keys.
 *
 * An override is not a dictionary and is never treated as one; it is the Site's own wording for some of the keys, layered over the shared
 * dictionary for the same locale.
 */
export function readUnoDictionaryOverride(value: unknown): UnoDictionaryOverrideResult {
  if (!value || isRecord(value) !== true) return refuse({ reason: "i18n:invalid-override" });
  const override: Record<string, string> = {};
  for (const key of CATALOGUE_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(value, key)) continue;
    const text = value[key];
    if (!isCopy(text)) return refuse({ reason: "i18n:invalid-text", key });
    if (!placeholdersMatch(key, text)) return refuse({ reason: "i18n:placeholder-mismatch", key });
    override[key] = text;
  }
  for (const key of Object.keys(value)) {
    if (!isDictionaryKey(key)) return refuse({ reason: "i18n:unknown-key", key });
  }
  return { ok: true, override: Object.freeze(override) as UnoDictionaryOverride };
}

/** The Site's effective dictionary: the shared set with this Site's wording applied over it. */
export function applyUnoDictionaryOverride(
  dictionary: UnoDictionary,
  override: UnoDictionaryOverride,
): UnoDictionary {
  return Object.freeze({ ...dictionary, ...override });
}

export type UnoDictionaryOverrideResult =
  | { readonly ok: true; readonly override: UnoDictionaryOverride }
  | { readonly ok: false; readonly issue: UnoDictionaryIssue };


/**
 * Format one keyed template for display: every `{token}` replaced, in one pass, wherever it appears.
 *
 * `F6.13`: this is the product's *only* formatting rule, and it replaces **every** occurrence rather than the first. A translation that
 * repeats a placeholder — `"{index} von {count} — Bild {index}"` — is a legitimate sentence, and the earlier first-occurrence substitution
 * printed the second one as a literal brace. A placeholder's value is inserted as text and never re-scanned, so a substitution cannot
 * introduce a second placeholder. An absent value renders the token's own name in braces, which is visibly wrong in a way a visitor can
 * report — the alternative, an empty string, reads as a finished sentence that quietly lost its subject.
 */
export function formatUnoDictionaryTemplate(
  template: string,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{([a-z][a-z0-9]*)\}/gu, (_match, token: string) => {
    const value = values[token];
    if (value === undefined) return `{${token}}`;
    return typeof value === "number" ? String(Number.isFinite(value) ? Math.floor(value) : 0) : value;
  });
}

/**
 * Format one keyed string for display, using the dictionary's own text.
 *
 * Kept as the dictionary-shaped entry point so a caller that holds the whole set does not have to know the template rule, and so the island
 * and the server cannot drift into two implementations.
 */
export function formatUnoDictionaryText(
  dictionary: UnoDictionary,
  key: UnoDictionaryKey,
  values: Readonly<Record<string, string | number>> = {},
): string {
  // An optional key this dictionary omits has no text to format. The empty string is the honest answer — no fallback wording, no other
  // language standing in — and a caller that reads an optional key already treats "no text" as "render nothing".
  const template = dictionary[key];
  if (template === undefined) return "";
  return formatUnoDictionaryTemplate(template, values);
}

/**
 * The English reference set.
 *
 * It is the catalogue made real: the reviewed wording Uno ships, the set every authored dictionary is measured against for completeness, and
 * the last resort for an installation that has not authored a dictionary at all. A deployment that relies on it is reported as doing so —
 * it is a migration baseline, not a translation strategy.
 */
/**
 * The locale the compiled reference set is written in.
 *
 * The reference is the product's own English vocabulary. It is a legitimate answer for a Page written in **that** language, and it is never a
 * legitimate answer for a Page written in another one: English chrome on a German Page is not a translation a visitor can tell from an authored one.
 * Stating the reference's locale here lets every caller compare languages instead of assuming them.
 */
export const UNO_DICTIONARY_REFERENCE_LOCALE = "en-001";

/**
 * The complete set of product words, in the reference locale.
 *
 * Typed as **every** catalogue key rather than as a dictionary, because this object is complete by construction — the catalogue and this object
 * are checked together — and because it is the baseline an incomplete authored dictionary is measured against. A dictionary may omit an optional
 * key; the reference never does.
 */
export const UNO_DICTIONARY_REFERENCE: Readonly<Record<UnoDictionaryKey, string>> = Object.freeze({
  "a11y.skipToContent": "Skip to main content",
  "nav.primary": "Primary",
  "nav.rail.label": "Navigation",
  "nav.composition.label": "Navigation style",
  "nav.composition.sidebar": "Sidebar",
  "nav.composition.bar": "Menu bar",
  "nav.menu.label": "Menu",
  "nav.menu.sidebar": "Sidebar",
  "nav.menu.top": "Menu Bar Top",
  "nav.menu.bottom": "Menu Bar Bottom",
  "site.label": "Website",
  "context.facet": "Facet",
  "context.site": "Site",
  "context.page": "Page",
  "context.page.content": "Content",
  "context.page.legal": "Legal",
  "context.language": "Language",
  "language.label": "Language",
  // `OWNER-LIVE-06` AC2: the reference locale names itself as what it is — the international English edition — so a Site that
  // offers several English editions shows a distinguishable human label rather than a technical tag beside one shared word.
  "language.name": "English (International)",
  "language.current": "Current language",
  "language.preferred": "Your earlier choice",
  "carousel.label": "Image carousel",
  "carousel.role": "carousel",
  "carousel.previous": "Previous image",
  "carousel.next": "Next image",
  "carousel.position": "Image {index} of {count}",
  "video.activate": "Load video from {provider}",
  "video.openOn": "Open on {provider}",
  "video.unload": "Unload video",
  "video.restricted":
    "If the player does not start, {provider} may have restricted playback, required a sign-in, or the network may be unavailable. Uno cannot confirm whether the video actually played.",
  "video.consent":
    "This video is hosted by {provider}. Loading it connects your browser to {provider}, which may receive your address and device details.",
  "contact.formHeading": "Send a message",
  "contact.labelName": "Name",
  "contact.labelEmail": "Email",
  "contact.labelSubject": "Subject",
  "contact.labelMessage": "Message",
  "contact.requiredHint": "Required.",
  "contact.lengthHint": "Up to {count} characters.",
  "contact.submit": "Send message",
  "contact.sending": "Sending this message now.",
  "contact.statusInvalid": "Some fields need attention before this can be sent.",
  "contact.summaryHeading": "Check these fields",
  "contact.statusOff": "Delivery is switched off. Nothing entered here is sent or stored.",
  "contact.statusUnavailable": "Messaging is not available right now. Nothing was sent.",
  "contact.statusNotSent": "This message was not sent. Nothing has been stored.",
  "contact.statusOfflineAccepted": "This demonstration accepted the form but did not send a message.",
  "contact.statusProviderAccepted": "This message was handed to the mail service. Receipt is not confirmed.",
  "contact.statusRefused": "The mail service refused this message. Nothing was sent.",
  "contact.statusAmbiguous": "The result is unknown. The message may not have been sent, so please try again later.",
  "contact.fieldRequired": "needs a value",
  "contact.fieldEmailInvalid": "needs an address in the form name@example.com",
  "contact.fieldTooLong": "is too long",
  "contact.honeypot": "Website",
  "contact.labelPhone": "Telephone",
  "notFound.title": "Page not found",
  "notFound.body": "This address is not part of the published site. Nothing is authored, selected or served at it.",
  "notFound.home": "Go to the homepage",
  "error.title": "This page could not be shown",
  "error.body": "Something failed while this page was being prepared. Nothing was changed.",
  "error.retry": "Try again",
  "footer.nav": "Footer",
  "footer.legal": "Legal",
  "footer.contact": "Contact",
  "theme.label": "Colour scheme",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "theme.auto": "System",
  "business.heading": "Business information",
  "business.hours": "Opening hours",
  "business.timeZone": "Time zone",
  "business.exceptional": "Exceptional hours",
  "business.social": "Elsewhere",
  "business.locations": "Locations",
  "business.directions": "Directions",
  "layout.label": "Layout",
  "layout.narrow": "Narrow",
  "layout.wide": "Wide",
  "business.closed": "Closed",
  "error.home": "Go to the homepage",
});

/*
 * `OWNER-LIVE-06` AC2 — the visible label of an offered language.
 *
 * WHY THIS IS HERE. A language selector has to answer one question in words: which language is this? The authored
 * `language.name` answers it, but three things can go wrong around that answer, and all three are this module's business:
 * a Site can offer several editions of one language and author the same word for each; an adopter's older catalogue can do
 * the same; and a locale with no exact dictionary must not borrow another edition's variant name. The fix must not be a
 * hardcoded table of languages or regions — that would be a translation the platform invented — so the only outside
 * knowledge used is the platform's own locale data (`Intl.DisplayNames`, ECMA-402), wrapped so a host without it still
 * renders.
 *
 * WHAT IT NEVER DOES. It never changes an identity: the caller keeps the locale tag, the href and every attribute. It never
 * appends a technical tag to a name that is already unique. And it never invents a name for a locale: the caller decides
 * what the base name is (authored, endonym or tag), and this module only disambiguates a collision.
 */

/** One offered locale's base name, as its caller resolved it. */
export interface UnoLanguageLabelCandidate {
  readonly localeTag: string;
  /** The name to show when nothing collides: an authored `language.name`, a readable endonym, or the tag itself. */
  readonly name: string;
}

/** The tag shape this resolver will qualify. A tag it cannot read is shown exactly as the caller passed it. */
const LANGUAGE_TAG_PATTERN = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/u;

/** One shown name's bound: a dictionary value is already bounded, and a generated one must be bounded too. */
const LANGUAGE_LABEL_CHARS = 64;

/**
 * The human-readable endonym of one locale (`English`, `Deutsch`, `français`), or the tag when the platform has no name.
 *
 * This is the answer for a locale with **no exact dictionary**. It deliberately names the language, not the edition: a
 * variant name belongs to a dictionary that authored one, and printing another edition's variant here is exactly the
 * mislabelling this contract exists to prevent. `Intl.DisplayNames` is ECMAScript, not Node or React, so this stays a pure
 * core function; a host that lacks it gets the tag, which is honest and visible.
 */
export function unoLanguageEndonym(localeTag: string): string {
  if (!LANGUAGE_TAG_PATTERN.test(localeTag)) return localeTag;
  try {
    const primary = localeTag.split("-")[0] ?? localeTag;
    const names = new Intl.DisplayNames([localeTag], { type: "language" });
    const name = names.of(primary);
    return typeof name === "string" && name.length > 0 && name.length <= LANGUAGE_LABEL_CHARS ? name : localeTag;
  } catch {
    return localeTag;
  }
}

/** The localized name of one tag's region (`United Kingdom`, `Schweiz`), or `null` when the tag names no region. */
function unoLanguageRegionName(localeTag: string): string | null {
  const region = localeTag
    .split("-")
    .slice(1)
    .find((part) => /^[A-Za-z]{2}$/u.test(part) || /^\d{3}$/u.test(part));
  if (region === undefined) return null;
  try {
    const names = new Intl.DisplayNames([localeTag], { type: "region" });
    const name = names.of(region.toUpperCase());
    return typeof name === "string" && name.length > 0 && name.length <= LANGUAGE_LABEL_CHARS ? name : null;
  } catch {
    return null;
  }
}

/**
 * Resolve the visible label of every locale one Site offers.
 *
 * A unique base name is used verbatim: `English (International)` stays exactly that, with no tag appended. Only when two or
 * more offered locales would show the **same** word — an adopter's legacy catalogue authoring `English` for both `en-GB`
 * and `en-US`, or `Deutsch` for both `de-DE` and `de-CH` — is each colliding entry qualified with the localized name of its
 * own region. That keeps every option distinguishable and human-readable, and it touches only the entries that actually
 * collide, so a correctly authored catalogue is unchanged. If the platform cannot name a region (or the tag names none), the
 * entry falls back to the tag in parentheses — the previous behaviour, now only where nothing better is available.
 */
export function resolveUnoLanguageLabels(
  candidates: readonly UnoLanguageLabelCandidate[],
): ReadonlyMap<string, string> {
  const bases = candidates.map((candidate) => (candidate.name.length === 0 ? candidate.localeTag : candidate.name));
  const counts = new Map<string, number>();
  for (const base of bases) counts.set(base, (counts.get(base) ?? 0) + 1);

  const proposed = candidates.map((candidate, index) => {
    const base = bases[index] ?? candidate.localeTag;
    if ((counts.get(base) ?? 0) <= 1) return base;
    const region = unoLanguageRegionName(candidate.localeTag);
    return region === null ? `${base} (${candidate.localeTag})` : `${base} (${region})`;
  });

  // A region qualifier can still collide — two tags can name one region — so a remaining duplicate falls back to the tag
  // itself. One pass over the proposals keeps that decision deterministic and independent of candidate order.
  const proposalCounts = new Map<string, number>();
  for (const label of proposed) proposalCounts.set(label, (proposalCounts.get(label) ?? 0) + 1);

  const labels = new Map<string, string>();
  candidates.forEach((candidate, index) => {
    const label = proposed[index] ?? candidate.localeTag;
    const base = bases[index] ?? candidate.localeTag;
    labels.set(
      candidate.localeTag,
      (proposalCounts.get(label) ?? 0) <= 1 || label === base ? label : `${base} (${candidate.localeTag})`,
    );
  });
  return labels;
}
