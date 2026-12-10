import { z } from "zod";
import { BrowserEvidenceSignInValuesSchema, type BrowserEvidenceCaptured, type BrowserEvidenceOutcome, type BrowserEvidenceRecipe } from "./browser-evidence.js";
import type { ArtifactRef, EvidencePackV2, EvidencePackV2Read } from "./evidence.js";
/** The worker feature that runs browser evidence in a CHECKS run (it reads `browserEvidence`). The broker sends the field only to a worker whose /ping lists it, and never drops it: an older worker is refused the step. */
export declare const BROWSER_EVIDENCE_FEATURE: "task.browserEvidence.v1";
/** Slice 4: a recipe with `video` is sent only to a worker whose /ping lists this (an older worker's strict parse would refuse the field and the whole step); it is withheld with `task.browserEvidence.v1` when the executor image is not on the host. */
export declare const BROWSER_EVIDENCE_VIDEO_FEATURE: "task.browserEvidenceVideo.v1";
/**
 * A coding (IMPLEMENT) run that carries `browserEvidence` with `evidenceCapture`: the worker takes the pictures at the end of the run and the coding agent may `look_at_page`. A previous-release worker lists
 * `task.browserEvidence.v1` and `task.evidenceCapture.v1` but its strict schema refuses both fields on a coding run, so the broker sends them to a coding run only when /ping lists THIS feature (otherwise the run is
 * sent without them and goes on as it always did). Withheld with the browser evidence feature when the executor image is not ready.
 */
export declare const BROWSER_EVIDENCE_CODING_FEATURE: "task.browserEvidenceCoding.v1";
/** The invocation payload's field: the project's recipe, as the owner set it. Strict, so a worker that reads it reads exactly what was validated. */
export declare const BrowserEvidencePayloadSchema: z.ZodObject<{
    repository: z.ZodOptional<z.ZodString>;
    mask: z.ZodOptional<z.ZodArray<z.ZodString>>;
    signIn: z.ZodOptional<z.ZodObject<{
        path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        usernameSelector: z.ZodString;
        passwordSelector: z.ZodString;
        submitSelector: z.ZodString;
        successPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
        successSelector: z.ZodOptional<z.ZodString>;
        credentialRef: z.ZodString;
    }, z.core.$strict>>;
    video: z.ZodOptional<z.ZodObject<{
        fixtureDataOnly: z.ZodLiteral<true>;
    }, z.core.$strict>>;
    startCommand: z.ZodString;
    port: z.ZodNumber;
    readyPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
    framework: z.ZodOptional<z.ZodEnum<{
        nextjs: "nextjs";
    }>>;
    routes: z.ZodArray<z.ZodObject<{
        path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        files: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type BrowserEvidencePayload = BrowserEvidenceRecipe;
/** The callback action a CHECKS run asks for the project's saved sign-in with, only when its recipe has a sign-in. The broker answers from the company's secret store, never from the request. */
export declare const BROWSER_EVIDENCE_SIGN_IN_ACTION: "browser-evidence-sign-in";
/** The broker's answer: the saved values (read at that moment, never kept by the worker beyond the run), or `not_set` when nothing is saved. Fixed shape: no secret is ever in an error. */
export declare const BrowserEvidenceSignInAnswerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"ready">;
    values: z.ZodObject<{
        username: z.ZodString;
        password: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"not_set">;
}, z.core.$strict>], "status">;
export type BrowserEvidenceSignInAnswer = z.infer<typeof BrowserEvidenceSignInAnswerSchema>;
/** The room the header of an upload may take (the run's rows, never the pictures). */
export declare const BROWSER_EVIDENCE_UPLOAD_HEADER_MAX_BYTES: number;
/** The most one upload holds: the run's picture budget (4 MiB), its video budget (4 MiB) and its header. The broker refuses an `init` over this before it keeps a byte. */
export declare const BROWSER_EVIDENCE_UPLOAD_MAX_BYTES: number;
/** The run as one byte string: `RBE1`, the header's length (4 bytes, big endian), the header (JSON), then the pictures. Throws on a run `checkedBrowserEvidenceCaptured` refuses. */
export declare function encodeBrowserEvidenceUpload(captured: BrowserEvidenceCaptured): Uint8Array;
/**
 * The run an upload holds, checked whole: the magic, the header's size, every picture's size and the byte string's end agreeing, and then `checkedBrowserEvidenceCaptured` (the run's shape, each picture
 * within the screenshot cap, all within the run's budget, each video a WebM within the video caps and only on a page that failed). Throws one fixed sentence otherwise; nothing of a refused upload is returned. A picture's digest is checked where it is stored.
 */
export declare function decodeBrowserEvidenceUpload(bytes: Uint8Array): BrowserEvidenceCaptured;
type PackLike = Pick<EvidencePackV2, "candidate" | "checks"> | Pick<EvidencePackV2Read, "candidate" | "checks">;
/**
 * The pictures the task's CURRENT v2 pack names as before and after pairs of its browser-evidence check, and nothing else (the download rule): only for exactly this candidate (a pack for other code names
 * nothing), only JPEG refs, only the check of that id and kind. A digest the store happens to hold, or one another check of the pack names, is never served by this answer.
 */
export declare function browserEvidenceServableImages(pack: PackLike | undefined, candidateDigest: string | undefined): ArtifactRef[];
/** The ref a request for `sha256` may be served, or undefined (see `browserEvidenceServableImages`). */
export declare function servableBrowserEvidenceImage(pack: PackLike | undefined, candidateDigest: string | undefined, sha256: string): ArtifactRef | undefined;
/**
 * The videos the task's CURRENT v2 pack names as the `after` of its browser-evidence video check, and nothing else (the download rule, as for pictures): only for exactly this candidate, only WebM refs within the video cap,
 * only the check of that id and kind. A video the store happens to hold, or one another check names, is never served by this answer.
 */
export declare function browserEvidenceServableVideos(pack: PackLike | undefined, candidateDigest: string | undefined): ArtifactRef[];
/** The video a request for `sha256` may be served, or undefined (see `browserEvidenceServableVideos`). */
export declare function servableBrowserEvidenceVideo(pack: PackLike | undefined, candidateDigest: string | undefined, sha256: string): ArtifactRef | undefined;
export type BrowserEvidencePanel = {
    runBy: string;
    notProof: string;
    pairs: Array<{
        route: string;
        before: string;
        after: string;
    }>;
    /** Slice 4: the videos of failed pages (the route and the digest the download route takes). Present only when the run kept one. */
    videos?: Array<{
        route: string;
        sha256: string;
    }>;
    /** Rows of "not shown" and "not run", each one fixed line. */
    notes: string[];
};
/**
 * A v2 pack's browser evidence read back as the outcome its pull request lines are written from (`browserEvidenceLines`): the pairs, and the not-run and not-shown rows by their fixed words. Strict: a row
 * whose words are none of the fixed words, a route that is not a route, or a producer that is not Rovara's sandbox or a developer machine reads as NO outcome (the page and the pull request then say nothing),
 * never as a guess. Undefined too for a pack for other code or with no such check. Console error counts are not kept in a pack, so they read as none.
 */
export declare function browserEvidenceOutcomeOfPack(pack: PackLike | undefined, candidateDigest: string | undefined): BrowserEvidenceOutcome | undefined;
/** The task page's panel from the outcome: who ran it, that it is not proof, each shown pair by the digests of its pictures, and one fixed line for everything not shown. */
export declare function browserEvidencePanelOf(outcome: BrowserEvidenceOutcome | undefined): BrowserEvidencePanel | undefined;
/** The capture program in the executor image (`packages/verifier/src/executor/browser-evidence-entry.ts`, built into the image the way `entry.js` is). */
export declare const BROWSER_EVIDENCE_EXECUTOR_ENTRY = "/opt/agentx/packages/verifier/dist/executor/browser-evidence-entry.js";
/** The most the capture program prints for one side: five pictures at the screenshot cap, in base64, and their small rows. A run that prints more is cut and read as not run. */
export declare const BROWSER_EVIDENCE_EXECUTOR_OUTPUT_MAX_BYTES: number;
/** The same for the candidate's side of a recipe with `video` (slice 4): the pictures' bound and the run's video budget in base64. Only that side's plan asks for video, and only that side gets this bound. */
export declare const BROWSER_EVIDENCE_EXECUTOR_VIDEO_OUTPUT_MAX_BYTES: number;
/** How the capture program signs in (never the values: those come in its environment, `BROWSER_EVIDENCE_SIGN_IN_ENV`). */
export declare const BrowserEvidenceExecutorSignInSchema: z.ZodObject<{
    path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    usernameSelector: z.ZodString;
    passwordSelector: z.ZodString;
    submitSelector: z.ZodString;
    successPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
    successSelector: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type BrowserEvidenceExecutorSignIn = z.infer<typeof BrowserEvidenceExecutorSignInSchema>;
/** The one environment variable the capture container may have: base64url of the sign-in's JSON (`{ username, password }`). The program reads it once and removes it. */
export declare const BROWSER_EVIDENCE_SIGN_IN_ENV: "ROVARA_BE_SIGNIN";
export declare const BROWSER_EVIDENCE_SIGN_IN_ENV_MAX = 1536;
/** The sign-in's values as the environment variable carries them. Throws on values that are not a valid sign-in. */
export declare function encodeBrowserEvidenceSignInEnv(values: unknown): string;
/** The values an environment variable holds, or undefined when it is not exactly a valid sign-in. */
export declare function decodeBrowserEvidenceSignInEnv(text: unknown): z.infer<typeof BrowserEvidenceSignInValuesSchema> | undefined;
export declare const BrowserEvidenceExecutorPlanSchema: z.ZodObject<{
    port: z.ZodNumber;
    readyPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
    signIn: z.ZodOptional<z.ZodObject<{
        path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
        usernameSelector: z.ZodString;
        passwordSelector: z.ZodString;
        submitSelector: z.ZodString;
        successPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
        successSelector: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    routes: z.ZodArray<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
    maskSelectors: z.ZodArray<z.ZodString>;
    runMs: z.ZodNumber;
    pageMs: z.ZodNumber;
    video: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type BrowserEvidenceExecutorPlan = z.infer<typeof BrowserEvidenceExecutorPlanSchema>;
export declare const BrowserEvidenceExecutorLineSchema: z.ZodUnion<readonly [z.ZodObject<{
    t: z.ZodLiteral<"app">;
    status: z.ZodEnum<{
        ready: "ready";
        app_did_not_start: "app_did_not_start";
        time_limit: "time_limit";
        sign_in_failed: "sign_in_failed";
    }>;
}, z.core.$strict>, z.ZodObject<{
    videoBase64: z.ZodOptional<z.ZodString>;
    videoNotKept: z.ZodOptional<z.ZodEnum<{
        over_size_cap: "over_size_cap";
        not_stored: "not_stored";
        withheld: "withheld";
        not_recorded: "not_recorded";
    }>>;
    t: z.ZodLiteral<"shot">;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    ok: z.ZodLiteral<true>;
    consoleErrors: z.ZodNumber;
    jpegBase64: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    videoBase64: z.ZodOptional<z.ZodString>;
    videoNotKept: z.ZodOptional<z.ZodEnum<{
        over_size_cap: "over_size_cap";
        not_stored: "not_stored";
        withheld: "withheld";
        not_recorded: "not_recorded";
    }>>;
    t: z.ZodLiteral<"shot">;
    route: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    ok: z.ZodLiteral<false>;
    reason: z.ZodEnum<{
        page_did_not_load: "page_did_not_load";
        capture_failed: "capture_failed";
        masked_content: "masked_content";
        time_limit: "time_limit";
    }>;
}, z.core.$strict>]>;
export type BrowserEvidenceExecutorLine = z.infer<typeof BrowserEvidenceExecutorLineSchema>;
/** The plan as the one argument the capture program is started with (base64url of its JSON). */
export declare function encodeBrowserEvidenceExecutorPlan(plan: BrowserEvidenceExecutorPlan): string;
/** The plan an argument holds, or undefined when it is not exactly a plan (too long, not base64url, not JSON, any key or value outside the schema). */
export declare function decodeBrowserEvidenceExecutorPlan(argument: unknown): BrowserEvidenceExecutorPlan | undefined;
export {};
