import { z } from "zod";
import type { RequestRouteKind } from "./slack-routing.js";
/** The route the web door calls (hosted core and `rovara up`): POST, body `StartSuggestRequest`, answer `StartSuggestResponse`. `{project}` is the project's name. */
export declare const START_SUGGEST_ROUTE_PATH = "/v1/app/projects/{project}/code/suggest";
/** The longest text the start box sends (the same limit as starting work). */
export declare const START_SUGGEST_TEXT_MAX = 4000;
/** Suggestions allowed per person per project per hour (the counter is stored for each project and person; each may cost one small classifier call). PLACEHOLDER: named so the owner can tune it. */
export declare const START_SUGGESTS_PER_PERSON_PER_HOUR = 60;
/** Typing hints (a request that says `hint: true`) are asked for as a person types, so they do not take places from the 60 above (G1206-278: they used them up and the press of Start then found none). They have an allowance of their own, also per person per project per hour, because each hint is a paid model call (the box already waits for a pause and skips small edits); a hint over it is answered "unavailable", never refused. */
export declare const START_HINTS_PER_PERSON_PER_HOUR = 60;
/** The classifier is waited for at most this long; then the suggestion says the classifier failed. A reasoning model thinks before it answers, so this is longer than the Slack router's own 4 seconds (G1206-278). */
export declare const START_SUGGEST_TIMEOUT_MS = 8000;
export declare const StartSuggestRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    text: z.ZodString;
    hint: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type StartSuggestRequest = z.infer<typeof StartSuggestRequestSchema>;
/** What the first look found: small talk (no model), one of the classifier's four kinds, or `unknown` (no usable classification). */
export declare const START_SUGGEST_KINDS: readonly ["small_talk", "unknown", "question", "small_change", "large_change", "unclear"];
export type StartSuggestKind = (typeof START_SUGGEST_KINDS)[number];
/** How the classification went: `ok` (or small talk, which needs none), `unavailable` (no classifier is set up here: nothing was asked), `failed` (it was asked and timed out or answered something unusable). */
export declare const START_SUGGEST_CLASSIFIERS: readonly ["ok", "unavailable", "failed"];
export type StartSuggestClassifier = (typeof START_SUGGEST_CLASSIFIERS)[number];
/** The path the box preselects: answer the question, start Quick, or start Full. */
export declare const START_SUGGEST_PICKS: readonly ["answer", "quick", "full"];
export type StartSuggestPick = (typeof START_SUGGEST_PICKS)[number];
export declare const START_SMALL_TALK_KINDS: readonly ["greeting", "thanks", "help", "ack"];
export declare const StartSuggestResponseSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        unknown: "unknown";
        question: "question";
        small_change: "small_change";
        unclear: "unclear";
        large_change: "large_change";
        small_talk: "small_talk";
    }>;
    classifier: z.ZodEnum<{
        ok: "ok";
        unavailable: "unavailable";
        failed: "failed";
    }>;
    pick: z.ZodEnum<{
        full: "full";
        answer: "answer";
        quick: "quick";
    }>;
    smallTalk: z.ZodOptional<z.ZodEnum<{
        help: "help";
        ack: "ack";
        greeting: "greeting";
        thanks: "thanks";
    }>>;
}, z.core.$strict>;
export type StartSuggestResponse = z.infer<typeof StartSuggestResponseSchema>;
/** The words the route says, fixed in code. */
export declare const START_SUGGEST_WORDS: {
    readonly projectNotFound: "project not found";
    readonly rate: "You've asked for a lot of suggestions lately. Try again a little later.";
    readonly unavailable: "Couldn't suggest a path just now.";
    readonly badRequest: "A suggestion needs a request ID and 1 to 4,000 characters of text.";
};
/**
 * Whether the words ask for a change: they name a file (a path, or a name with an extension) or begin with an action. A question is never one. The web start box uses this reading itself when a classification failed, so that a clear
 * change request is never offered "Just answer" (G1206-278); Code's own first look at a plain edit is `obviousSmallChange`.
 */
export declare function namesAChange(text: string): boolean;
/**
 * A rule-based first look for the plainest requests (no model): short, begins with a small edit verb, names one or two files, asks no question and says nothing broad ("Add one line to the end of README.md").
 * It is the same kind of free first look as small talk: it costs nothing, works when the classifier cannot be reached, and only SUGGESTS Quick (the person's press still starts the task). Anything less plain
 * goes to the classifier as before.
 */
export declare function obviousSmallChange(text: string): boolean;
/**
 * The path a classification suggests (the same sorting Slack's card uses): a question is answered; a small change suggests Quick; a large change suggests Full; unclear is answered first (the answer ends in one "Start a
 * Quick task" button). When the classifier is not usable the suggestion is `unknown` with the stand-in pick `answer`, and the page (which reads `classifier`, not `pick`, then) leaves the choice to the person; words that name a change (`namesAChange`) are offered as the change there.
 */
export declare function pickOfKind(kind: RequestRouteKind): StartSuggestPick;
