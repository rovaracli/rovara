import { type PageMeasurePolicy } from "./page-measure-policy.js";
import type { PageMeasureCheck, PageMeasureExpectation, PageMeasureLocator, PageViewportRef } from "./page-measures.js";
/** A locator in words: `button "Export CSV"` or `"SHIPPED"`, with how its text is matched when the check is strict about it. */
export declare function pageMeasureLocatorWords(locator: PageMeasureLocator): string;
/**
 * The screen size in words: "phone screen, 375 px wide" for a size the policy names, "a 414 px wide screen" for a width a requirement names, and the policy's default for none. A name the policy does not define says so (the check
 * reads "couldn't check" at run time, never a pass).
 */
export declare function pageMeasureViewportWords(reference: PageViewportRef | undefined, policy?: PageMeasurePolicy): string;
/** One expectation in words: what it reads and the comparator, never a verdict. */
export declare function pageMeasureExpectationWords(expectation: PageMeasureExpectation): string;
/** A short sentence for the plan card when the planner wrote none: the first positive thing the check measures (the card's prefix already names the page and the screen size). */
export declare function pageMeasureCheckSentence(check: PageMeasureCheck): string;
/** A measure check in one line, for the coder: its id, page, screen size, the requirements it proves, its steps and every expectation. */
export declare function pageMeasureCheckLine(check: PageMeasureCheck, policy?: PageMeasurePolicy): string;
