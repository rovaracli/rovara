import { z } from "zod";
import { type HostComment } from "./code-host.js";
import { type HostScope } from "./common.js";
/** What a comment is on: a code host's change request, or a tracker's item. (Not the task page's comment target, `CommentTarget` in `task-comments.ts`.) */
export declare const CommentSubjectSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"change-request">;
    ref: z.ZodObject<{
        repository: z.ZodObject<{
            url: z.ZodString;
        }, z.core.$strict>;
        id: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"item">;
    ref: z.ZodObject<{
        tracker: z.ZodString;
        id: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>], "kind">;
export type CommentSubject = z.infer<typeof CommentSubjectSchema>;
/** A comment on a subject, as the adapter reports it. Nothing in it is a decision. `updatedAt` differs from `createdAt` once the adapter records an edit. */
export declare const SubjectCommentSchema: z.ZodObject<{
    id: z.ZodString;
    subject: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"change-request">;
        ref: z.ZodObject<{
            repository: z.ZodObject<{
                url: z.ZodString;
            }, z.core.$strict>;
            id: z.ZodString;
            url: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"item">;
        ref: z.ZodObject<{
            tracker: z.ZodString;
            id: z.ZodString;
            url: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>], "kind">;
    author: z.ZodObject<{
        login: z.ZodString;
        hostUserId: z.ZodOptional<z.ZodString>;
        isBot: z.ZodBoolean;
    }, z.core.$strict>;
    body: z.ZodString;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strict>;
export type SubjectComment = z.infer<typeof SubjectCommentSchema>;
export declare const SubjectCommentsPageSchema: z.ZodObject<{
    comments: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        subject: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"change-request">;
            ref: z.ZodObject<{
                repository: z.ZodObject<{
                    url: z.ZodString;
                }, z.core.$strict>;
                id: z.ZodString;
                url: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"item">;
            ref: z.ZodObject<{
                tracker: z.ZodString;
                id: z.ZodString;
                url: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "kind">;
        author: z.ZodObject<{
            login: z.ZodString;
            hostUserId: z.ZodOptional<z.ZodString>;
            isBot: z.ZodBoolean;
        }, z.core.$strict>;
        body: z.ZodString;
        createdAt: z.ZodString;
        updatedAt: z.ZodString;
    }, z.core.$strict>>;
    nextPage: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type SubjectCommentsPage = z.infer<typeof SubjectCommentsPageSchema>;
/**
 * The seam, for an adapter that has comments on a kind of subject. Both methods are optional on the real ports (`CodeHost.comments`, `Tracker.comments`); this is the one shape a caller keyed on a
 * subject programs against.
 */
export interface CommentSource {
    /** Comments on the subject, oldest first, created or edited since `since` (an ISO time; absent: from the start), 100 a page. FETCH ONLY. */
    comments(subject: CommentSubject, options: {
        since?: string;
        page?: number;
    }, scope: HostScope): Promise<SubjectCommentsPage>;
    /** ONE comment of Rovara's own fixed text on the subject. `gone` when the subject is. */
    postComment?(subject: CommentSubject, text: string, scope: HostScope): Promise<"posted" | "gone">;
}
/** A stable key for a subject, for claims and de-duplication: `change-request:<repository>#<id>` or `item:<tracker>:<id>`. */
export declare function commentSubjectKey(subject: CommentSubject): string;
/** A change request's comment (the code host's shape) as a comment on a subject, so one handler can take both. */
export declare function subjectCommentFromHost(comment: HostComment): SubjectComment;
