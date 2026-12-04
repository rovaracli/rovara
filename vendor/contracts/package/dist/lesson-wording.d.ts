export declare const LESSON_WORDING_HINTS: {
    readonly title: "Say what to do, in one sentence that starts with a verb. Example: \"Build the client with makeFakeBilling() in tests.\" or \"Do not call the billing API from tests; use FakeBilling.\"";
    readonly description: "Say why, in one sentence. The reason lets an agent judge edge cases.";
    readonly body: "Start with when it applies, like \"When writing a test under src/billing/:\", then say what to do. Put the files or folders it applies to in the scope, as globs.";
};
/** The lines the drafter's system prompt carries (fixed words, so a golden test pins them). */
export declare const LESSON_WORDING_PROMPT_LINES: readonly string[];
export declare const LESSON_WORDING_WARNINGS: readonly ["title_not_imperative", "no_reason", "body_no_when"];
export type LessonWordingWarning = (typeof LESSON_WORDING_WARNINGS)[number];
/**
 * The ways a lesson departs from the shape, as fixed codes in a fixed order. Heuristic and soft: it only reads the three texts, never throws, and a lesson with warnings is used and shown as it is. An empty list
 * means "reads as designed". The scope is not judged: an empty scope is a lesson for the whole project.
 */
export declare function lessonWordingWarnings(lesson: {
    title: string;
    description: string;
    body: string;
}): LessonWordingWarning[];
