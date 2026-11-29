/**
 * Foundation Uno — the composition-time extension registry.
 *
 * WHAT THIS IS. The one place that decides whether this build carries a *verification* capability beside the approved
 * twenty-two. It reads one explicit environment variable, resolves each requested name against a frozen table of known
 * extensions, and registers it through the core catalog. With nothing requested — the default, and the shipped state —
 * no extension exists, no id is admitted, and the production vocabulary is exactly the approved twenty-two.
 *
 * WHY ENVIRONMENT-DRIVEN. The synthetic capability has to be *served* to prove that the framework is extensible, and
 * serving it must not make it a permanent part of the product. A composition that is asked for it composes it; a
 * composition that is not asked behaves identically to a build that never had it.
 *
 * WHAT IT MAY NOT DO. It cannot register a name it does not know, cannot register an approved capability id, and cannot
 * widen what a Page may author beyond the ids it registered. It performs no I/O and holds no authority of its own.
 */
import { VERIFICATION_NOTICE_CAPABILITY } from "../core/modules/builtin/verification-notice";
import { disablePageExtension, pageExtensionIds, registerPageExtension } from "../core/modules/page-capabilities";

/** The environment variable a composition reads to request verification extensions, comma-separated. */
export const UNO_PAGE_EXTENSIONS_ENV = "UNO_PAGE_EXTENSIONS" as const;

/** The environment variable naming registered extensions that must be disabled, comma-separated. */
export const UNO_PAGE_EXTENSIONS_DISABLED_ENV = "UNO_PAGE_EXTENSIONS_DISABLED" as const;

/**
 * The extensions this build can compose, keyed by the name a composition may request.
 *
 * A name is a key in this table, never a module specifier: nothing here can load code the build did not already carry.
 */
const COMPOSABLE_EXTENSIONS = Object.freeze({
  "extension.notice": VERIFICATION_NOTICE_CAPABILITY,
});

/** The extension names this build can compose. */
export const UNO_PAGE_EXTENSION_NAMES: readonly string[] = Object.freeze(Object.keys(COMPOSABLE_EXTENSIONS));

/** What one composition asked for, and what it got. */
export interface UnoPageExtensionOutcome {
  readonly registered: readonly string[];
  readonly disabled: readonly string[];
}

/** Read one comma-separated environment variable as trimmed, non-empty names. */
function names(value: string | undefined): readonly string[] {
  return Object.freeze(
    (value ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name.length > 0),
  );
}

/**
 * Compose the requested extensions into the live catalog.
 *
 * Idempotent: a name already registered is skipped rather than refused, so repeated composition calls in one process are
 * harmless. An unknown name, or an approved capability id, is refused by the catalog and never widens the vocabulary.
 */
export function composeUnoPageExtensions(
  environment: Readonly<Record<string, string | undefined>> = process.env,
): UnoPageExtensionOutcome {
  const registered: string[] = [];
  for (const name of names(environment[UNO_PAGE_EXTENSIONS_ENV])) {
    if (!Object.prototype.hasOwnProperty.call(COMPOSABLE_EXTENSIONS, name)) continue;
    if (pageExtensionIds().includes(name)) continue;
    const contract = COMPOSABLE_EXTENSIONS[name as keyof typeof COMPOSABLE_EXTENSIONS];
    const outcome = registerPageExtension(contract);
    if (outcome.ok) registered.push(outcome.value.id);
  }
  const disabled: string[] = [];
  for (const name of names(environment[UNO_PAGE_EXTENSIONS_DISABLED_ENV])) {
    if (!pageExtensionIds().includes(name)) continue;
    if (disablePageExtension(name)) disabled.push(name);
  }
  return Object.freeze({ registered: Object.freeze(registered), disabled: Object.freeze(disabled) });
}
