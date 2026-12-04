// The tolerant reader itself is the Code API package's (`@preplabsai/rovara-code-api`, `TaskStandingSchema`): the package is what a client builds against, and Code reads with the same one. The old names stay for the callers here.
export { LooseActionOfferSchema, TaskStandingSchema as TaskStandingReaderSchema, readLooseOffers } from "./code-api/index.js";
/**
 * M1 STATUS: the part of a standing a WORK-LIST ROW carries (`GET /v1/dev/tasks?detail=1` and `?involved=1`): the pill, phase, step and who it waits on for this reader, cut from the ONE standing (never worked out again). The offers (`actions`)
 * and the strip (`steps`) stay the task read's: a list of rows must not carry each task's moves, and the strip is drawn on the task's own page. Its reader is the package's `TaskRowStandingSchema`.
 */
export function rowStandingOf(standing) {
    return {
        pill: standing.pill,
        ...(standing.phase === undefined ? {} : { phase: standing.phase }),
        ...(standing.step === undefined ? {} : { step: standing.step }),
        ...(standing.waitingOn === undefined ? {} : { waitingOn: standing.waitingOn }),
    };
}
