import type { PageMeasurePolicy, PageViewportSize } from "./page-measure-policy.js";
import { type PageMeasureCheck, type PageBox, type PageMeasureExpectation, type PageMeasureOutcome, type PageMeasureRun } from "./page-measures.js";
/** The longest facts line (the PR's own line cap is 300). */
export declare const PAGE_MEASURE_FACTS_LINE_MAX = 280;
/** The most characters a run may take on the wire (the upload's header and a pack's check hold it); a larger one is not kept. */
export declare const PAGE_MEASURE_RUN_WIRE_MAX_CHARS = 40000;
/** A run as the pack or the upload carries it, read strictly; undefined for anything else (never repaired). */
export declare function readPageMeasureRun(value: unknown): PageMeasureRun | undefined;
/** The line of measured facts for one assertion: what it is about, the base's value, the change's value, and the screen size it was read at. */
export declare function pageMeasureFactsLine(expectation: PageMeasureExpectation, outcome: Pick<PageMeasureOutcome, "viewport" | "before" | "after">, policy: PageMeasurePolicy): string;
export interface PageMeasureOutline {
    before?: PageBox;
    after?: PageBox;
}
/** The boxes to outline on the before and after pictures, or undefined when the check was read at another screen size than the pictures' (or measured no box). */
export declare function pageMeasureOutlineOf(outcome: Pick<PageMeasureOutcome, "viewport" | "before" | "after">, picture: PageViewportSize): PageMeasureOutline | undefined;
/** The label a card shows on a measured row, and the one on its pictures (6.6). */
export declare const PAGE_MEASURE_ROW_LABEL = "Proven by browser check";
export declare const PAGE_MEASURE_PICTURES_LABEL = "Pictures for you to look at";
/** The size of the pictures of the run (rung 2's capture: one desktop picture per side). A box is outlined only on a picture of the size it was measured at. */
export declare const BROWSER_EVIDENCE_PICTURE_SIZE: PageViewportSize;
/** One measured row for the card: the assertion, its check and page, its line of measured facts, the screen size it was read at, and the boxes to outline on the page's pictures when they are of that size. */
export interface PageMeasureFactRow {
    id: string;
    checkId: string;
    route: string;
    facts: string;
    viewport: PageViewportSize;
    outline?: PageMeasureOutline;
}
/** The card's measured rows, in the plan's order: one per assertion of the plan's checks that the run has. An assertion the run does not have gets no row (the proof says why it could not be checked). */
export declare function pageMeasureFactRows(input: {
    checks: readonly PageMeasureCheck[];
    run: PageMeasureRun;
    policy: PageMeasurePolicy;
}): PageMeasureFactRow[];
