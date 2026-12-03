// Which path of a Start quote prices only planning (owner decision 2026-12-03, price each task from its own plan; Code PR 1832). Kept apart from `start-estimates.ts`, which holds the quote's reader (pinned).
import { quotePlanningOnly, type PathQuote, type PreviewV2, type RestrictedPathQuote } from "./start-estimates.js";

/**
 * Whether a path prices only planning: Code labels it (`scope: "planning"`, sent to a caller that asks with `scopeLabels`), or its stage list shows build, test and review not included (the fallback for a Code that sends no label).
 * A member's copy has no stages: `memberPreview` carries the label onto it. A quote from before the change has every stage included and the whole-task label: false.
 */
export const plannedOnly = (q: PathQuote | RestrictedPathQuote): boolean => quotePlanningOnly(q);

/**
 * A member's copy of a quote: the restricted one (`restrictPreviewV2`), and a path that prices only planning loses its range and is labelled `planning`, so the copy (which has no stages to say so) never reads as a whole-task figure.
 * A member sees the Quick range and the per-task maximum as before; for Full they are told the rest is priced from the plan, with no dollars. Everything else is the restricted copy untouched.
 */
export function memberPreview(restricted: PreviewV2, source: PreviewV2): PreviewV2 {
  const options = restricted.options.map((option, index) => {
    const from = source.options[index];
    return from !== undefined && plannedOnly(from) ? { ...option, scope: "planning" as const, range: { state: "unavailable" as const, reason: "not_applicable" as const } } : option;
  });
  return { ...restricted, options: options as PreviewV2["options"] };
}
