// Which path of a Start quote prices only planning (owner decision 2026-12-03, price each task from its own plan; Code PR 1832). Kept apart from `start-estimates.ts`, which mirrors Code's file byte for byte (pinned).
import type { PathQuote, PreviewV2, RestrictedPathQuote } from "./start-estimates.js";

/** The reason a member's copy of a planning-only Full path gives for its range: no whole-task range applies, because the rest is priced from the plan (see `memberPreview`). */
export const PLANNED_RANGE_REASON = "not_applicable" as const;

/**
 * Whether a path prices only planning: a Full quote whose build, test and review stages are not included (Code leaves them unmeasured; they are priced from the plan once it exists). A member's copy has no stages, so the
 * route marks it by taking the range away (`memberPreview`); a Full copy with no range and that reason reads the same. A quote from before the change has every stage included: false.
 */
export function plannedOnly(q: PathQuote | RestrictedPathQuote): boolean {
  if (q.path !== "FULL") return false;
  if ("stages" in q) return q.stages.some((s) => (s.stage === "build" || s.stage === "test" || s.stage === "review") && !s.included);
  return q.range.state === "unavailable" && q.range.reason === PLANNED_RANGE_REASON;
}

/**
 * A member's copy of a quote: the restricted one (`restrictPreviewV2`), and a Full path that prices only planning loses its range, so the copy (which has no stages to say so) never reads as a whole-task figure. A member sees the
 * Quick range and the per-task maximum as before; for Full they are told the rest is priced from the plan. Everything else is the restricted copy untouched.
 */
export function memberPreview(restricted: PreviewV2, source: PreviewV2): PreviewV2 {
  const options = restricted.options.map((option, index) => {
    const from = source.options[index];
    return from !== undefined && plannedOnly(from) ? { ...option, range: { state: "unavailable" as const, reason: PLANNED_RANGE_REASON } } : option;
  });
  return { ...restricted, options: options as PreviewV2["options"] };
}
