import { z } from "zod";
export declare const ANSWER_FEEDBACK_LIMITS: {
    /** The most answer records one gap list reads (when a project has more, the list covers part of them and `more` says so). */
    readonly recordsScanned: 1000;
    /** The most topics one list holds. */
    readonly gaps: 50;
    /** The most words of a question that make its topic, and the longest topic shown, in characters. */
    readonly topicWords: 8;
    readonly topicChars: 160;
    /** The most wiki claims one "Not right" press queues. */
    readonly claimsPerPress: 12;
    /** Lines around a cited line that still count as "the claim's place" when matching an answer's source to a claim. */
    readonly lineSlack: 3;
};
export declare const ANSWER_GAP_KINDS: readonly ["not_found", "partly", "wiki_empty", "not_right"];
export type AnswerGapKind = (typeof ANSWER_GAP_KINDS)[number];
export declare const AnswerGapSchema: z.ZodObject<{
    topic: z.ZodString;
    kind: z.ZodEnum<{
        not_found: "not_found";
        partly: "partly";
        wiki_empty: "wiki_empty";
        not_right: "not_right";
    }>;
    people: z.ZodNumber;
    questions: z.ZodNumber;
    lastAskedAt: z.ZodString;
}, z.core.$strict>;
export type AnswerGap = z.infer<typeof AnswerGapSchema>;
export declare const AnswerGapsResponseSchema: z.ZodObject<{
    project: z.ZodString;
    items: z.ZodArray<z.ZodObject<{
        topic: z.ZodString;
        kind: z.ZodEnum<{
            not_found: "not_found";
            partly: "partly";
            wiki_empty: "wiki_empty";
            not_right: "not_right";
        }>;
        people: z.ZodNumber;
        questions: z.ZodNumber;
        lastAskedAt: z.ZodString;
    }, z.core.$strict>>;
    more: z.ZodBoolean;
}, z.core.$strict>;
export type AnswerGapsResponse = z.infer<typeof AnswerGapsResponseSchema>;
export declare const NotRightBodySchema: z.ZodObject<{}, z.core.$strict>;
/** `queued`: claims were marked for the next refresh. `noted`: the answer rested on no wiki claim, so only the gap list changes. `already`: the same person pressed it before. */
export declare const NotRightResponseSchema: z.ZodObject<{
    answerId: z.ZodString;
    state: z.ZodEnum<{
        queued: "queued";
        already: "already";
        noted: "noted";
    }>;
    claims: z.ZodNumber;
}, z.core.$strict>;
export type NotRightResponse = z.infer<typeof NotRightResponseSchema>;
export declare const ANSWER_FEEDBACK_WORDS: {
    readonly notYours: "That answer is not there.";
    readonly unavailable: "That could not be saved. Try again.";
};
