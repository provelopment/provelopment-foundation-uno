/**
 * Foundation Uno — read the Site's action and place declaration through the confined reader (`F1`).
 *
 * WHAT THIS IS. The only code that opens `deployment/actions.config.json`. It asks the confined source reader for the declaration by its
 * closed **kind**, so the path is literal, bounded and traceable, and it distinguishes the three outcomes a caller must be able to tell
 * apart: the file is absent, the file was refused, or the file was read.
 *
 * WHY IT IS AN ADAPTER, NOT CONFIGURATION. One rule of this architecture is that only the confined reader touches the filesystem. A
 * composition-root module that called `readFileSync` itself would pass a type check and fail the ownership inventory, which is exactly
 * what happened the first time this file was written — the gate caught it, and the fix is this seam rather than an exception.
 *
 * WHAT IT IS NOT. It does not validate the document, decide a capability, or know that maps or booking exist; it returns what the file
 * said, and the pure contract does the rest.
 */
import { readUnoDeclarationJson } from "../efs/uno-confined-source-reader";

/** The declared cap for one action declaration. A site, two capability blocks and a few places fit many times over. */
export const UNO_ACTIONS_DECLARATION_BYTES = 64 * 1024;

/** The three outcomes of one read. */
export type UnoActionsDeclarationRead =
  | { readonly status: "absent" }
  | { readonly status: "refused"; readonly code: string }
  | { readonly status: "present"; readonly value: unknown };

/**
 * Read the declaration.
 *
 * `absent` and `refused` are deliberately different: an installation that never configured maps or booking must serve exactly as it did
 * before, while a declaration that exists and cannot be read is an operator error to report rather than a capability to switch off
 * silently.
 */
export function readUnoActionsDeclaration(root: string): UnoActionsDeclarationRead {
  const read = readUnoDeclarationJson(root, "actions", UNO_ACTIONS_DECLARATION_BYTES);
  if (read.ok) return { status: "present", value: read.data };
  // `path:absent` is the ordinary state of an installation that never configured these capabilities; every other code is a declaration
  // that exists and cannot be read, which the operator has to fix.
  return read.code === "path:absent" ? { status: "absent" } : { status: "refused", code: read.code };
}
