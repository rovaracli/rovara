import { z } from "zod";
export declare const ATTRIBUTION_NAME_MAX = 80;
/** The length of the random reference on a commit. It is generated for each attribution; it is never cut from, or computed from, anything about the person. */
export declare const ATTRIBUTION_REF_LENGTH = 16;
export declare const AttributionPersonSchema: z.ZodUnion<readonly [z.ZodObject<{
    state: z.ZodLiteral<"named">;
    name: z.ZodString;
    ref: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    state: z.ZodLiteral<"former">;
}, z.core.$strict>]>;
export type AttributionPerson = z.infer<typeof AttributionPersonSchema>;
export declare const ActingAttributionSchema: z.ZodObject<{
    requester: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        state: z.ZodLiteral<"named">;
        name: z.ZodString;
        ref: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"former">;
    }, z.core.$strict>]>>;
    approver: z.ZodOptional<z.ZodUnion<readonly [z.ZodObject<{
        state: z.ZodLiteral<"named">;
        name: z.ZodString;
        ref: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        state: z.ZodLiteral<"former">;
    }, z.core.$strict>]>>;
    auditUrl: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ActingAttribution = z.infer<typeof ActingAttributionSchema>;
/** The reserved trailer tokens. A message never keeps one of these from anywhere but Rovara. */
export declare const ATTRIBUTION_TRAILER_TOKENS: readonly ["Requested-by", "Approved-by"];
/** The trailer lines, `Requested-by` first. Empty when the attribution names no one. The value is checked again here, so a hand-built object cannot carry a forged line. */
export declare function attributionTrailers(attribution: ActingAttribution): string[];
/**
 * The commit message with the attribution trailers at its end, in the message's own trailer block when it ends with one (git's rule: the last paragraph, every line a trailer).
 * Any line that already claims a reserved trailer is removed first, so a title or a model's text cannot pose as the requester. Idempotent. No attribution: the message as it was.
 */
export declare function withAttributionTrailers(message: string, attribution: ActingAttribution | undefined): string;
/** The lines for the change request's description: who asked, who approved the plan, where the audit record is. Empty when the attribution names no one. */
export declare function attributionBodyLines(attribution: ActingAttribution | undefined): string[];
/**
 * A subject line from a title: one line, no control or format characters, bounded. A title can come from a person or a model, and a newline in it would start a new paragraph of the
 * commit message, where a forged trailer could sit beside Rovara's own.
 */
export declare function commitSubject(title: string, max?: number): string;
/** The prefix of every commit and pull request title Rovara writes. */
export declare const ROVARA_TITLE_PREFIX = "Rovara: ";
/**
 * The title with Rovara's prefix once: a title that already starts with it (a pull request title is the task's title behind the prefix, and the commit takes that title) keeps it and gets no second one. Idempotent. The text is made
 * one line first (`commitSubject`), and the whole subject stays within `max` characters.
 */
export declare function withRovaraTitlePrefix(title: string, max?: number): string;
/**
 * A change request's description with the lines that name a person rewritten to "a former member": the line for `role` is replaced whatever name it holds, because the
 * erasure that calls this knows from its link row which task the person was requester or approver of, and a description names nobody else on those lines. Idempotent.
 */
export declare function rewriteAttributionBody(body: string, role: "requester" | "approver"): string;
