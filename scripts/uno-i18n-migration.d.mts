/**
 * Types for the dictionary migration audit (`scripts/uno-i18n-migration.mjs`).
 *
 * The audit is deliberately plain Node — an operator must be able to run it without the application graph — so its shape is declared here
 * instead of being inferred. Nothing here changes the runtime module.
 */
export interface UnoDictionaryAuditFile {
  readonly file: string;
  readonly locale: string;
  readonly site: { readonly facetId: string; readonly siteId: string } | null;
  readonly complete: boolean;
  readonly partial: boolean;
  readonly reason?: string;
  readonly missing: readonly string[];
  readonly unknown: readonly string[];
}

export interface UnoDictionaryAudit {
  readonly catalogueSize: number;
  readonly files: readonly UnoDictionaryAuditFile[];
  readonly complete: boolean;
}

export function auditUnoDictionaries(input: {
  readonly root: string;
  readonly keys: readonly string[];
  readonly directory?: string;
}): UnoDictionaryAudit;
