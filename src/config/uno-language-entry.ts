/**
 * Foundation Uno — the entry and choice surfaces of language selection (`F5`).
 *
 * WHAT THIS IS. The composition-root half of two application planners: which representation a **locale-less** address may be entered at, and which
 * representation one **explicit choice** names. Both read the same host-scoped discovery plan every other public surface reads, so neither can offer a
 * Page, a locale or a Site the publication did not produce.
 *
 * WHAT IT IS NOT. It reads no cookie and no header: a preference is given to it, never discovered by it. It redirects nothing, and it names no
 * destination the plan does not already contain.
 */
import { planUnoLanguageChoice, type UnoServingLanguageChoiceOutcome } from "../application/plan-uno-language-choice";
import { planUnoSiteEntry, type UnoServingEntryOutcome } from "../application/plan-uno-site-entry";
import { planUnoServingDiscovery } from "./uno-serving";

/** The published entry of one locale-less route path for this authority, or a closed refusal. */
export async function planUnoServingLanguageEntry(
  hostInput: unknown,
  routePathInput: unknown,
): Promise<UnoServingEntryOutcome> {
  if (typeof routePathInput !== "string") return { status: "none", reason: "entry:input-invalid" };
  const discovery = await planUnoServingDiscovery(hostInput);
  if (discovery.status !== "planned") return { status: "none", reason: discovery.reason };
  const entry = planUnoSiteEntry({ entries: discovery.plan.entries, routePath: routePathInput });
  return entry.status === "planned" ? { status: "planned", entry } : { status: "none", reason: entry.reason };
}

/** The published representation one explicit choice names, or a closed refusal. */
export async function planUnoServingLanguageChoice(
  hostInput: unknown,
  localeKeyInput: unknown,
  routePathInput: unknown,
  siteInput?: unknown,
): Promise<UnoServingLanguageChoiceOutcome> {
  if (typeof localeKeyInput !== "string" || typeof routePathInput !== "string") {
    return { status: "refused", reason: "choice:input-invalid" };
  }
  const discovery = await planUnoServingDiscovery(hostInput);
  if (discovery.status !== "planned") return { status: "refused", reason: discovery.reason };
  // The Site is optional so a single-Site installation keeps its route-path form exactly; when supplied it must be a well-formed
  // pair, because a malformed one would silently widen the match back to every Site.
  let site;
  if (siteInput !== undefined) {
    const candidate = siteInput as { facetId?: unknown; siteId?: unknown };
    if (typeof candidate?.facetId !== "string" || typeof candidate?.siteId !== "string") {
      return { status: "refused", reason: "choice:input-invalid" };
    }
    site = { facetId: candidate.facetId, siteId: candidate.siteId };
  }
  const choice = planUnoLanguageChoice({
    entries: discovery.plan.entries,
    localeKey: localeKeyInput,
    routePath: routePathInput,
    ...(site === undefined ? {} : { site }),
  });
  return choice.status === "planned" ? { status: "planned", choice } : { status: "refused", reason: choice.reason };
}
