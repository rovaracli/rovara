type Json = Record<string, unknown>;
/**
 * A plan block's JSON, read as `JSON.parse` reads it, and noting which numbers in a list were written as plain whole numbers. Only those become text in a check's arguments (`normalizeCheck`): a number's value alone does not say how it was
 * written (1.0 and 1 are the same value), and an argument must be the text that was typed. An object not read here has nothing noted, so no number in it becomes text.
 */
export declare function parsePlanJson(block: string): unknown;
/**
 * The plan object the strict reader should read: the planner's object with the harmless shapes above put right. A member that is empty (null, `{}`, `[]`) in `e2e`, `checks`, `scenarioProves` or `workBreakdown` is a member
 * that is not there. Every other member, and every value inside a check or a scenario step that is not named above, is exactly as the planner wrote it.
 */
export declare function tolerantPlanObject(document: Json): Json;
export {};
