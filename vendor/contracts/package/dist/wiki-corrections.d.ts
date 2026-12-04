import { z } from "zod";
export declare const WikiAddNoteRequestSchema: z.ZodObject<{
    text: z.ZodString;
    file: z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        path: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiAddNoteRequest = z.infer<typeof WikiAddNoteRequestSchema>;
export declare const WikiMarkWrongRequestSchema: z.ZodObject<{
    claimId: z.ZodOptional<z.ZodString>;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type WikiMarkWrongRequest = z.infer<typeof WikiMarkWrongRequestSchema>;
/** The body of approve, delete, suggest-lesson and resolve: nothing (who acts comes from the sign-in). */
export declare const WikiNoBodySchema: z.ZodObject<{}, z.core.$strict>;
export declare const WIKI_CORRECTION_ROLES: readonly ["maintainer", "contributor", "viewer"];
/** What the caller may do on a page: Cloud shows only these controls. */
export declare const WikiYouCanSchema: z.ZodObject<{
    role: z.ZodEnum<{
        maintainer: "maintainer";
        contributor: "contributor";
        viewer: "viewer";
    }>;
    addNote: z.ZodBoolean;
    markWrong: z.ZodBoolean;
    approveNotes: z.ZodBoolean;
    resolveMarks: z.ZodBoolean;
    seeDisputed: z.ZodBoolean;
}, z.core.$strict>;
export type WikiYouCan = z.infer<typeof WikiYouCanSchema>;
export declare const WikiNoteStateSchema: z.ZodObject<{
    noteId: z.ZodString;
    mine: z.ZodBoolean;
    canDelete: z.ZodBoolean;
    canApprove: z.ZodBoolean;
    canSuggestLesson: z.ZodBoolean;
    mayBeOutOfDate: z.ZodBoolean;
}, z.core.$strict>;
export type WikiNoteState = z.infer<typeof WikiNoteStateSchema>;
export declare const WikiCorrectionsResponseSchema: z.ZodObject<{
    project: z.ZodString;
    pageId: z.ZodString;
    you: z.ZodObject<{
        role: z.ZodEnum<{
            maintainer: "maintainer";
            contributor: "contributor";
            viewer: "viewer";
        }>;
        addNote: z.ZodBoolean;
        markWrong: z.ZodBoolean;
        approveNotes: z.ZodBoolean;
        resolveMarks: z.ZodBoolean;
        seeDisputed: z.ZodBoolean;
    }, z.core.$strict>;
    notes: z.ZodArray<z.ZodObject<{
        noteId: z.ZodString;
        mine: z.ZodBoolean;
        canDelete: z.ZodBoolean;
        canApprove: z.ZodBoolean;
        canSuggestLesson: z.ZodBoolean;
        mayBeOutOfDate: z.ZodBoolean;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WikiCorrectionsResponse = z.infer<typeof WikiCorrectionsResponseSchema>;
export declare const WikiNoteAddedResponseSchema: z.ZodObject<{
    note: z.ZodObject<{
        noteId: z.ZodString;
        text: z.ZodString;
        author: z.ZodString;
        createdAt: z.ZodString;
        file: z.ZodOptional<z.ZodObject<{
            repo: z.ZodString;
            path: z.ZodString;
        }, z.core.$strict>>;
        approval: z.ZodEnum<{
            approved: "approved";
            pending: "pending";
        }>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiNoteAddedResponse = z.infer<typeof WikiNoteAddedResponseSchema>;
export declare const WikiNoteApprovedResponseSchema: z.ZodObject<{
    noteId: z.ZodString;
    approval: z.ZodLiteral<"approved">;
}, z.core.$strict>;
export declare const WikiNoteDeletedResponseSchema: z.ZodObject<{
    deleted: z.ZodLiteral<true>;
}, z.core.$strict>;
export declare const WikiNoteAcknowledgedResponseSchema: z.ZodObject<{
    noteId: z.ZodString;
    acknowledged: z.ZodLiteral<true>;
}, z.core.$strict>;
export declare const WikiMarkedResponseSchema: z.ZodObject<{
    flagId: z.ZodString;
    pageId: z.ZodString;
    claimId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type WikiMarkedResponse = z.infer<typeof WikiMarkedResponseSchema>;
export declare const WikiResolvedResponseSchema: z.ZodObject<{
    resolved: z.ZodNumber;
}, z.core.$strict>;
/** `proposed`: a pending lesson an admin approves in the lessons inbox; `already_proposed`: this note was suggested before (the same lesson). */
export declare const WikiSuggestedResponseSchema: z.ZodObject<{
    state: z.ZodEnum<{
        proposed: "proposed";
        already_proposed: "already_proposed";
    }>;
    lessonId: z.ZodString;
}, z.core.$strict>;
export type WikiSuggestedResponse = z.infer<typeof WikiSuggestedResponseSchema>;
export declare const WikiDisputedItemSchema: z.ZodObject<{
    flagId: z.ZodString;
    pageId: z.ZodString;
    pageTitle: z.ZodString;
    claimId: z.ZodOptional<z.ZodString>;
    claimText: z.ZodOptional<z.ZodString>;
    markedBy: z.ZodString;
    markedAt: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** The most disputed marks one answer holds. */
export declare const WIKI_DISPUTED_MAX = 100;
/** `more`: the list was cut at `WIKI_DISPUTED_MAX` (close some marks and read again). */
export declare const WikiDisputedResponseSchema: z.ZodObject<{
    project: z.ZodString;
    items: z.ZodArray<z.ZodObject<{
        flagId: z.ZodString;
        pageId: z.ZodString;
        pageTitle: z.ZodString;
        claimId: z.ZodOptional<z.ZodString>;
        claimText: z.ZodOptional<z.ZodString>;
        markedBy: z.ZodString;
        markedAt: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    more: z.ZodBoolean;
}, z.core.$strict>;
export type WikiDisputedResponse = z.infer<typeof WikiDisputedResponseSchema>;
export declare const WIKI_NEEDS_WORKING_ROLE = "Only people with a working role on this project can do that.";
export declare const WIKI_NEEDS_MAINTAINER = "Only a project maintainer, or an owner or admin of the company, can do that.";
export declare const WIKI_NOTE_NOT_YOURS = "Only the person who wrote a note, or a project maintainer, can do that.";
export declare const WIKI_NOTE_NOT_FOUND = "That note is not there.";
export declare const WIKI_NOT_A_RULE = "That note is too long to be a lesson. Shorten it to a rule of a few lines first.";
export declare const WIKI_LESSON_REFUSED = "That note cannot be suggested as a lesson. Reword it as advice about the code.";
export declare const WIKI_LESSONS_OFF = "Lessons are off for this project, so a note cannot be suggested as one.";
export declare const WIKI_BAD_REQUEST = "That request is not valid.";
export declare const WIKI_TOO_MANY = "This page has as many notes or marks as it can hold.";
export declare const WIKI_NO_SUCH_CLAIM = "That claim is not on the page.";
export declare const WIKI_ACTION_FAILED = "That could not be saved. Try again.";
/** A note that reads like a rule: the page then offers "Suggest it as a lesson". */
export declare function wikiNoteLooksLikeRule(text: string): boolean;
/** The longest note that can become a lesson (a lesson's body is at most 600 characters). */
export declare const WIKI_LESSON_BODY_MAX = 600;
