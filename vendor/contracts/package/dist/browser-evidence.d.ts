import { BROWSER_EVIDENCE_ASSERTION_RESULTS, type BrowserEvidenceAssertionResult } from "./browser-evidence-assertion-results.js";
import { z } from "zod";
import { type ArtifactRef, type EvidenceCheckV2, type EvidencePackV2 } from "./evidence.js";
import { type BrowserTracePair } from "./browser-evidence-trace.js";
/** The project setting (a row of the policy registry, `POLICY_FIELDS`): `off` today and in every preset; only an explicit `on` runs anything. */
export declare const BROWSER_EVIDENCE_SETTING = "browser_evidence";
/** Whether a resolved policy turns browser evidence on. Fails closed: anything but a `resolved` policy whose own value for the setting is exactly `on` is off. */
export declare function browserEvidenceOn(policy: unknown): boolean;
/** One screenshot: the e2e capture cap (`CAPTURE_SCREENSHOT_MAX_BYTES`), which is the pack's own JPEG cap. */
export declare const BROWSER_EVIDENCE_SCREENSHOT_MAX_BYTES: number;
/** Everything one run keeps, before and after together. */
export declare const BROWSER_EVIDENCE_TOTAL_MAX_BYTES: number;
/**
 * PCV: the pictures a run takes AFTER each measure visit's steps (one page, one screen size, one list of steps), on each side, for the picture check only (never shown as a page's pictures): how many pairs a run keeps and their
 * byte budget, before and after together. A pair past either is left out (the picture check then has no picture for that check, never a wrong one).
 */
export declare const BROWSER_EVIDENCE_STATE_PICTURES_MAX = 6;
export declare const BROWSER_EVIDENCE_STATE_TOTAL_MAX_BYTES: number;
/** Pages one run photographs (each twice: before and after). */
export declare const BROWSER_EVIDENCE_ROUTES_MAX = 5;
/** Changed files read to pick pages; a longer list is refused whole, never cut. */
export declare const BROWSER_EVIDENCE_CHANGED_FILES_MAX = 2000;
/** Glob-matching work one pick may do (the matcher's own step count); more is refused whole. */
export declare const BROWSER_EVIDENCE_MATCH_STEPS_MAX = 10000000;
/** Routes listed as "not shown"; the rest are counted. */
export declare const BROWSER_EVIDENCE_NOT_SHOWN_MAX = 20;
/** One run, the app start included, and one page. */
export declare const BROWSER_EVIDENCE_RUN_MS = 120000;
export declare const BROWSER_EVIDENCE_PAGE_MS = 15000;
/** Text longer than this is masked whole rather than scanned. */
export declare const BROWSER_EVIDENCE_TEXT_SCAN_MAX = 200000;
/** Video on failure (slice 4): one video, how many a run keeps, and all of them together. A video is of one page's own load, so it is also bounded by the page's time (`BROWSER_EVIDENCE_PAGE_MS`). */
export declare const BROWSER_EVIDENCE_VIDEO_MAX_BYTES: number;
export declare const BROWSER_EVIDENCE_VIDEOS_MAX = 2;
export declare const BROWSER_EVIDENCE_VIDEO_TOTAL_MAX_BYTES: number;
/** The recording's frame size: small on purpose (it holds the size down; the pictures are the evidence, the video only shows what went wrong). */
export declare const BROWSER_EVIDENCE_VIDEO_SIZE: Readonly<{
    width: 640;
    height: 360;
}>;
export declare const isWebm: (bytes: Uint8Array) => boolean;
export declare const BROWSER_EVIDENCE_ROUTE_MAX = 80;
export declare function isBrowserEvidenceRoute(value: unknown): value is string;
export declare const BROWSER_EVIDENCE_RECIPE_ROUTES_MAX = 50;
export declare const BROWSER_EVIDENCE_MASK_SELECTORS_MAX = 20;
/**
 * The name a project's saved sign-in has in the company's secret store: `be-<project>-signin`. A recipe holds this NAME and nothing else about the sign-in's values; the values (a user name and a password)
 * live only in the secret store, under the company's own path, and are read at the moment a run needs them. The name is derived from the project, so a recipe cannot point at another project's, another kind's
 * (a connection's or a registered server's) or another company's secret.
 */
export declare const BROWSER_EVIDENCE_SIGN_IN_REF_PATTERN: RegExp;
export declare function browserEvidenceSignInRef(project: unknown): string | undefined;
/** Whether `ref` is exactly the reference of `project`'s own sign-in. */
export declare function isBrowserEvidenceSignInRefOf(project: unknown, ref: unknown): boolean;
/** The sign-in values' own limits (a test account's user name and password are short plain strings). */
export declare const BROWSER_EVIDENCE_SIGN_IN_VALUE_MIN = 4;
export declare const BROWSER_EVIDENCE_SIGN_IN_VALUE_MAX = 200;
export declare const BrowserEvidenceSignInValuesSchema: z.ZodObject<{
    username: z.ZodString;
    password: z.ZodString;
}, z.core.$strict>;
export type BrowserEvidenceSignInValues = z.infer<typeof BrowserEvidenceSignInValuesSchema>;
/**
 * How Rovara signs in to an app that sits behind a login: open the login page, fill the user name and the password fields, press the submit button, and wait until the page the app sends you to
 * (`successPath`) or an element only a signed-in page has (`successSelector`) is there. Selectors are CSS selectors the project names (a sign-in form is the project's own); the VALUES are never here:
 * `credentialRef` names the saved sign-in (`browserEvidenceSignInRef`). The two fields are painted over in every picture, like any password field.
 */
export declare const BrowserEvidenceSignInSchema: z.ZodObject<{
    path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
    usernameSelector: z.ZodString;
    passwordSelector: z.ZodString;
    submitSelector: z.ZodString;
    successPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
    successSelector: z.ZodOptional<z.ZodString>;
    credentialRef: z.ZodString;
}, z.core.$strict>;
export type BrowserEvidenceSignIn = z.infer<typeof BrowserEvidenceSignInSchema>;
/**
 * How Rovara shows a project's pages: the project's own start command and port (run in the sandbox), the page that says the app is up, an optional framework whose page files map to
 * routes by convention, the routes with the repository files that make each one, and extra elements to paint over. Kept in Rovara's settings, never in the repository.
 */
/** The part of a recipe the setup agent may suggest from the app's own files: how the app starts, on which port, and which pages which files make. Never a mask, a sign-in or anything secret. */
export declare const BrowserEvidenceSuggestionSchema: z.ZodObject<{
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
export type BrowserEvidenceSuggestion = z.infer<typeof BrowserEvidenceSuggestionSchema>;
/**
 * Slice 4, the admin's choice to keep a video of a page that failed. A screenshot is masked by reading and rewriting the page's text before the one picture is taken; a video records the live page from the first frame,
 * where nothing has been scrubbed, so it cannot be masked the same way. It is therefore allowed only when the recipe says, in so many words, that the app shows fixture data only (`fixtureDataOnly: true`). The setup agent
 * never proposes it (it is not part of `BrowserEvidenceSuggestionSchema`): it is the owner's own act on the recipe page.
 */
export declare const BrowserEvidenceVideoSchema: z.ZodObject<{
    fixtureDataOnly: z.ZodLiteral<true>;
}, z.core.$strict>;
export type BrowserEvidenceVideo = z.infer<typeof BrowserEvidenceVideoSchema>;
export declare const BrowserEvidenceRecipeSchema: z.ZodObject<{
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
export type BrowserEvidenceRecipe = z.infer<typeof BrowserEvidenceRecipeSchema>;
/** Whether a recipe asks for video on failure. Fails closed: only a recipe that parses whole, with `video: { fixtureDataOnly: true }` and no sign-in, wants one. */
export declare function browserEvidenceVideoWanted(recipe: unknown): boolean;
/** Why a run, or one page of it, has no before and after pictures. Fixed words, never an error's own text. */
export declare const BROWSER_EVIDENCE_NOT_RUN_REASONS: readonly ["no_recipe", "no_changed_page", "changes_unreadable", "too_many_changed_files", "app_did_not_start", "page_did_not_load", "capture_failed", "over_size_cap", "masked_content", "time_limit", "not_stored", "sign_in_not_set", "sign_in_failed", "app_not_started", "no_page_to_open"];
export type BrowserEvidenceNotRunReason = (typeof BROWSER_EVIDENCE_NOT_RUN_REASONS)[number];
export declare const BROWSER_EVIDENCE_NOT_RUN_WORDS: Record<BrowserEvidenceNotRunReason, string>;
/** The reasons a run says as "Couldn't check" and not "Not run": nothing was tried, because Rovara has no proven way to start the app. */
export declare const BROWSER_EVIDENCE_COULDNT_CHECK_REASONS: readonly BrowserEvidenceNotRunReason[];
export declare const BROWSER_EVIDENCE_COULDNT_CHECK_PREFIX = "Couldn't check: ";
export declare const BROWSER_EVIDENCE_NOT_RUN_PREFIX = "Not run: ";
/** One reason as the fixed line every surface writes ("Not run: the page did not load", "Couldn't check: Rovara could not start the app"). */
export declare const browserEvidenceNotRunLine: (reason: BrowserEvidenceNotRunReason) => string;
/** Whether a pack row's reason is written as a not-run line (either prefix); the words after it are then read by `browserEvidenceNotRunReasonOfLine`. */
export declare const isBrowserEvidenceNotRunLine: (line: string) => boolean;
/** The reason a fixed line (`browserEvidenceNotRunLine`) says, or undefined for words that are none of the fixed ones. */
export declare function browserEvidenceNotRunReasonOfLine(line: string): BrowserEvidenceNotRunReason | undefined;
/** Why a video of a failed page is not kept. Fixed words, never an error's own text. */
export declare const BROWSER_EVIDENCE_VIDEO_NOT_KEPT_REASONS: readonly ["over_size_cap", "withheld", "not_recorded", "not_stored"];
export type BrowserEvidenceVideoNotKeptReason = (typeof BROWSER_EVIDENCE_VIDEO_NOT_KEPT_REASONS)[number];
export declare const BROWSER_EVIDENCE_VIDEO_NOT_KEPT_WORDS: Record<BrowserEvidenceVideoNotKeptReason, string>;
export declare const BROWSER_EVIDENCE_VIDEO_CHECK_ID = "browser_evidence_video";
/** Whether a page's result is one a video may be kept for: a page that failed, or that showed console errors after the change. Nothing else is. */
export declare function browserEvidenceVideoEligible(result: {
    status: "not_run";
    reason: BrowserEvidenceNotRunReason;
} | {
    status: "shown";
    consoleErrors: {
        after: number;
    };
}): boolean;
/** Why a changed page was not opened at all. */
export declare const BROWSER_EVIDENCE_NOT_SHOWN_REASONS: readonly ["over_route_cap", "dynamic_route"];
export type BrowserEvidenceNotShownReason = (typeof BROWSER_EVIDENCE_NOT_SHOWN_REASONS)[number];
export declare const BROWSER_EVIDENCE_NOT_SHOWN_WORDS: Record<BrowserEvidenceNotShownReason, string>;
/** Who ran it, from the pack's `producer.isolation` (O26: a laptop says so). */
export declare const BROWSER_EVIDENCE_ISOLATIONS: readonly ["sandbox", "developer_machine"];
export type BrowserEvidenceIsolation = (typeof BROWSER_EVIDENCE_ISOLATIONS)[number];
export declare const BROWSER_EVIDENCE_RUN_BY_WORDS: Record<BrowserEvidenceIsolation, string>;
export declare const BROWSER_EVIDENCE_NOT_PROOF_WORDS = "Visual evidence only: it does not count as change proof.";
export declare const BROWSER_EVIDENCE_CHECK_ID = "browser_evidence";
/** The unit of the console error count a browser-evidence page carries in the check's `measures` (base: before, head: after). */
export declare const BROWSER_EVIDENCE_CONSOLE_ERRORS_UNIT = "console errors";
export type BrowserEvidenceNotShown = {
    route: string;
    reason: BrowserEvidenceNotShownReason;
};
export type BrowserEvidencePick = {
    status: "picked";
    routes: string[];
    notShown: BrowserEvidenceNotShown[];
    moreNotShown: number;
} | {
    status: "not_run";
    reason: Extract<BrowserEvidenceNotRunReason, "no_recipe" | "no_changed_page" | "changes_unreadable" | "too_many_changed_files">;
};
/**
 * The pages a change touches, from the recipe's routes (a changed file matches one of a route's globs) and, when the recipe names it, the framework's page files. Bounded: a list over
 * `BROWSER_EVIDENCE_CHANGED_FILES_MAX` files, or more matching work than `BROWSER_EVIDENCE_MATCH_STEPS_MAX`, is refused whole (never picked from part of the list). At most
 * `BROWSER_EVIDENCE_ROUTES_MAX` routes are taken, recipe routes first, then the framework's in the order their files changed; the rest, and dynamic routes (never guessed), are "not shown".
 */
export declare function pickChangedRoutes(input: {
    changedFiles: unknown;
    recipe: unknown;
}): BrowserEvidencePick;
/** Painted over before every screenshot (Playwright's `mask`): secrets and personal data in form fields, and anything the app marks private. */
export declare const BROWSER_EVIDENCE_DEFAULT_MASK_SELECTORS: readonly string[];
/** The defaults, then the given extra selectors that are valid, each once. Masking never shrinks below the defaults, whatever is passed. */
export declare function withDefaultMasks(extra: unknown): string[];
/** The selectors a recipe asks to mask, after the defaults. A recipe that does not parse keeps the defaults: a bad recipe never turns masking off. The sign-in's own two fields are always among them. */
export declare function browserEvidenceMaskSelectors(recipe: unknown): string[];
/** What a valid recipe asks to paint over beyond the defaults: its own selectors, then its sign-in's user name and password fields (a profile page shows them too). */
export declare function recipeMaskSelectors(recipe: Pick<BrowserEvidenceRecipe, "mask" | "signIn">): string[];
/**
 * The saved sign-in's two values as text masks for the page: each value literally (case-insensitively), and the encodings an app may write it in (percent-encoded, base64, base64url, hex, JSON-escaped,
 * HTML-escaped), so a page that echoes the account it is signed in as never shows it. Nothing here is a pattern the value could be recovered from: the sources are the values themselves and are used only in the
 * capture container that already holds them. A value that is not a valid sign-in value yields no mask (the sign-in is refused before this is used).
 */
export declare function browserEvidenceSecretMasks(values: unknown): Array<{
    source: string;
    flags: string;
}>;
/**
 * Text masks, applied to the page's visible text and form values before every screenshot (and by `scrubVisibleText`). Each is a bounded pattern: emails, JWTs, prefixed API keys,
 * long hex or base64 runs, card-like digit runs and phone numbers. Kept as sources so the page and Node apply the same list.
 */
type TextMask = {
    source: string;
    flags: string;
    label?: true;
};
export declare const BROWSER_EVIDENCE_TEXT_MASKS: ReadonlyArray<Readonly<TextMask>>;
export declare const BROWSER_EVIDENCE_TEXT_MASK = "\u2022\u2022\u2022";
/** `text` with every text mask applied. Text longer than `BROWSER_EVIDENCE_TEXT_SCAN_MAX` is masked whole. */
export declare function scrubVisibleText(text: string): string;
type Count = number;
/** The runner's result, with the screenshots' bytes (the verifier writes it, the broker stores the bytes and turns it into an outcome). */
export type BrowserEvidenceShot = {
    sha256: string;
    bytes: Uint8Array;
};
/** Slice 4: a page that failed (or showed errors after the change) may carry the video of its load, or the fixed reason there is none. Never both; never on any other page. */
type VideoOf<Video> = {
    video?: Video;
    videoNotKept?: BrowserEvidenceVideoNotKeptReason;
};
export type BrowserEvidenceRouteResult<Shot, Video = Shot> = ({
    route: string;
    status: "shown";
    before: Shot;
    after: Shot;
    consoleErrors: {
        before: Count;
        after: Count;
    };
    trace?: BrowserTracePair;
} & VideoOf<Video>) | ({
    route: string;
    status: "not_run";
    reason: BrowserEvidenceNotRunReason;
} & VideoOf<Video>);
/**
 * PCV: one measure visit's pictures, before and after, taken after the visit's steps at its own screen size: the page, the plan's measure check ids the visit read (`pm1`), the screen size, and the two pictures. For the picture
 * check only: never a page's pictures, never proof.
 */
export type BrowserEvidenceStatePair<Shot> = {
    route: string;
    checks: string[];
    viewport: {
        width: number;
        height: number;
    };
    before: Shot;
    after: Shot;
};
/** Rung 2: what the executor says of one page assertion on one side (`browser-evidence-assertion-results.ts`). */
export { BROWSER_EVIDENCE_ASSERTION_RESULTS, type BrowserEvidenceAssertionResult };
/** One assertion of the plan's page checks, with its verdict on the base code and on the change, from the same run. The assertion's own words are the plan's, never repeated here. */
export type BrowserEvidenceAssertionRow = {
    id: string;
    before: BrowserEvidenceAssertionResult;
    after: BrowserEvidenceAssertionResult;
};
/** The most assertion rows a run holds (`PAGE_ASSERTIONS_MAX`, page-checks.ts). */
export declare const BROWSER_EVIDENCE_ASSERTIONS_MAX = 20;
type RunResult<Shot, Video = Shot> = {
    isolation: BrowserEvidenceIsolation;
    durationMs: number;
    routes: Array<BrowserEvidenceRouteResult<Shot, Video>>;
    notShown: BrowserEvidenceNotShown[];
    moreNotShown: number;
    /** The whole run did not happen (no page was opened). */
    notRun?: BrowserEvidenceNotRunReason;
    /** Rung 2: the verdicts of the plan's page assertions on both sides. Present only for a run that was sent assertions. Visual evidence only: nothing here says a requirement is proven (`pageCheckProofOf` does). */
    assertions?: BrowserEvidenceAssertionRow[];
    /** Rung 2: the digest of the page checks these verdicts answer (the approved plan's `pageChecks`, set by the broker from the dispatch it recorded, never by the worker). Verdicts are read only for a plan with this same digest. */
    assertionsFor?: string;
    /** Rung 3: one row per signed-in unit (a requirement's signed-in check), as the worker's runner kept it (`SignedInUnitRow`, signed-in-plan.ts: verdicts only). Read back only through that schema, and only for the digest in `signedInFor`. */
    signedIn?: BrowserEvidenceSignedInRow[];
    /** Rung 3: the digest of the signed-in checks these rows answer (set by the broker from the dispatch it recorded, never by the worker). */
    signedInFor?: string;
    /** BVW2: one row per signed-in MEASURE unit, as the worker's runner kept it (`SignedInMeasureUnitRow`: typed sides per role, never page text). Read back only through that schema, and only for the digest in `signedInMeasuresFor`. */
    signedInMeasures?: BrowserEvidenceSignedInRow[];
    /** BVW2: the digest of the signed-in measure checks these rows answer (set by the broker from the dispatch it recorded, never by the worker). */
    signedInMeasuresFor?: string;
    /** BV5: the plan's measure checks, read on both sides of this run (BV1's `PageMeasureRun`: typed sides only). The wire holds a bounded value; it is read strictly by `readPageMeasureRun` (page-measure-facts.ts). */
    measureRun?: BrowserEvidenceMeasureRunWire;
    /** BV5: the digest of the measure checks this run answers (set by the broker from the dispatch it recorded, never by the worker). */
    measureRunFor?: string;
    /** PCV: the pictures taken after each measure visit's steps, paired by visit (`BrowserEvidenceStatePair`). Absent: none taken (the run was not asked, or none was paired). */
    states?: Array<BrowserEvidenceStatePair<Shot>>;
};
/** The wire's own bound on a measure run: its version and a size. The strict reading is BV1's schema (`readPageMeasureRun`), applied before anything reads it. */
export type BrowserEvidenceMeasureRunWire = {
    schemaVersion: "page-measure-run/v1";
    [member: string]: unknown;
};
export declare const BROWSER_EVIDENCE_MEASURE_RUN_MAX_CHARS = 40000;
/** The wire's own bound on a signed-in row: a shape (`claimId`, `status`) and a size; the strict reading is `SignedInUnitRowSchema`, applied by the broker before a row is kept and again before it is believed. */
export type BrowserEvidenceSignedInRow = {
    claimId: string;
    status: "ran" | "not_run";
    [member: string]: unknown;
};
export declare const BROWSER_EVIDENCE_SIGNED_IN_ROWS_MAX = 6;
/** BVW2: the wire's bound on one signed-in measure row (typed sides of up to four roles on both sides). */
export declare const BROWSER_EVIDENCE_SIGNED_IN_MEASURE_ROW_MAX_CHARS = 12000;
export declare const BROWSER_EVIDENCE_SIGNED_IN_ROW_MAX_CHARS = 6000;
export type BrowserEvidenceCaptured = RunResult<BrowserEvidenceShot>;
/** What the pack and the pull request are written from: the screenshots (and videos) as stored refs. */
export type BrowserEvidenceOutcome = RunResult<ArtifactRef>;
export declare const browserEvidenceStateKeyOf: (pair: {
    route: string;
    checks: readonly string[];
    viewport: {
        width: number;
        height: number;
    };
}) => string;
/** The runner's result checked whole before anything of it is stored: the shape, every shot within the screenshot cap, and all of them within the run's budget. Throws otherwise. */
export declare function checkedBrowserEvidenceCaptured(captured: unknown): BrowserEvidenceCaptured;
/**
 * The evidence-pack check (v2) and its not-tested rows. Always kind `visual`, run by Rovara in the sandbox stage, so it never counts toward the change proof (check-kinds.ts). One pair per shown
 * route. A run that showed nothing is `not_run` with no pairs. Throws on an outcome it does not understand rather than writing a guess.
 */
export declare function browserEvidenceCheck(outcome: BrowserEvidenceOutcome): {
    check: EvidenceCheckV2;
    videoCheck?: EvidenceCheckV2;
    notTested: EvidencePackV2["notTested"];
};
/**
 * The pack with the browser-evidence check added. No outcome: the very same pack object (absent = today's behaviour, byte for byte). Refuses a pack that already has the check, or whose
 * producer says another place than the outcome, or that would go over the pack's own limits.
 */
export declare function addBrowserEvidenceToPack(pack: EvidencePackV2, outcome: BrowserEvidenceOutcome | undefined): EvidencePackV2;
/**
 * The pull request's lines (O27): text only. Who ran it and that it is not proof, then each route with "before and after screenshots" and a link to the task page behind sign-in, or "Not run"
 * with its fixed reason. No image, no artifact address, no digest is ever written. No outcome: no line (absent = today's behaviour).
 */
export declare function browserEvidenceLines(outcome: BrowserEvidenceOutcome | undefined, options: {
    taskLink?: string | undefined;
}): string[];
