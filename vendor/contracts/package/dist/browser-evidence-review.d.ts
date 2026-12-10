import { z } from "zod";
import { browserEvidenceOutcomeOfPack } from "./browser-evidence-wire.js";
import type { ArtifactRef } from "./evidence.js";
/** The worker feature that reads the `browserEvidence` part of a review's context. The broker sends the part only to a worker whose /ping lists it (an older worker's strict schema refuses the field): an older worker is sent the review without it. */
export declare const REVIEW_BROWSER_EVIDENCE_FEATURE: "task.reviewBrowserEvidence.v1";
/** The most pages listed, the most pages with pictures, and the room the pictures may take together: raw bytes, and so base64 characters. The operation row holds the review's dispatch (prompt and payload) inline in one DynamoDB item (400 KB, see protocol.ts), so the room is small: 150 000 raw bytes are 200 000 base64 characters.
 * The broker also leaves the pictures out when the whole dispatch would pass 300 000 bytes (build-step/review-context.ts). */
export declare const REVIEW_BROWSER_PAGES_MAX = 8;
export declare const REVIEW_BROWSER_IMAGE_PAGES_MAX = 3;
export declare const REVIEW_BROWSER_IMAGES_MAX_BYTES = 150000;
export declare const REVIEW_BROWSER_IMAGES_MAX_BASE64: number;
/** The browser-evidence part of a review's context. Strict, and every word in it is fixed wording from the pack (a not-run reason) or a number. */
export declare const ReviewBrowserEvidenceSchema: z.ZodObject<{
    notRun: z.ZodOptional<z.ZodString>;
    pages: z.ZodArray<z.ZodObject<{
        route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        status: z.ZodEnum<{
            not_run: "not_run";
            shown: "shown";
        }>;
        note: z.ZodOptional<z.ZodString>;
        consoleErrors: z.ZodOptional<z.ZodObject<{
            before: z.ZodNumber;
            after: z.ZodNumber;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    images: z.ZodOptional<z.ZodArray<z.ZodObject<{
        route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        side: z.ZodEnum<{
            before: "before";
            after: "after";
        }>;
        jpegBase64: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type ReviewBrowserEvidence = z.infer<typeof ReviewBrowserEvidenceSchema>;
export type ReviewBrowserPage = NonNullable<ReviewBrowserEvidence["pages"]>[number] & {
    before?: ArtifactRef;
    after?: ArtifactRef;
};
type PackLike = Parameters<typeof browserEvidenceOutcomeOfPack>[0];
/**
 * The pages of the task's CURRENT v2 pack's browser-evidence check, for the review. It reads the pack with the same strict reader the pull request's lines use (`browserEvidenceOutcomeOfPack`: the check of that id and the
 * `visual` kind only, only for exactly this candidate, only Rovara's own producer, only the fixed words), so a pack that does not read gives nothing. A page with a pair is "shown" (its before and after refs, and the console
 * error counts the check's `measures` carry, when it has them: an older pack has none); a page that was not run or not shown has the fixed words of why. Undefined when no browser evidence was taken for this code, so a
 * review of a change with no pages is told nothing about them.
 */
export declare function browserEvidenceReviewPages(pack: PackLike, candidateDigest: string | undefined): {
    notRun?: string;
    pages: ReviewBrowserPage[];
} | undefined;
export {};
