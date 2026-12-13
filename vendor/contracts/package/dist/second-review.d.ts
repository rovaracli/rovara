import { z } from "zod";
/**
 * Owner decision (2026-11-02, replacing the Bedrock-only rule): the second reviewer may run on any model source the company has connected, plus Rovara's own sources (Bedrock, OpenRouter, direct providers).
 * Which models those are is decided where the plan is made, from the same sources chat and dispatch use (`servableModels` / `servingRoutes`); there is no provider list here.
 */
/** The tag a second review's operation record carries (`secondReview: true`) and its receipts' purpose. Every lookup that reads reviews of a task must leave such an operation out. */
export declare const SECOND_REVIEW_OPERATION_TAG = "second-review";
/** Whether an operation item is a second review's. */
export declare const isSecondReviewOperation: (item: {
    secondReview?: unknown;
}) => boolean;
/** Ordered from the least careful to the most careful: the order a company lock compares in. */
export declare const SECOND_REVIEW_MODES: readonly ["off", "shadow", "on"];
export declare const SecondReviewModeSchema: z.ZodEnum<{
    off: "off";
    on: "on";
    shadow: "shadow";
}>;
export type SecondReviewMode = z.infer<typeof SecondReviewModeSchema>;
/** The project setting `review.otherCompany`: a mode, or absent (the company's default stands). */
export declare const SecondReviewProjectSettingSchema: z.ZodObject<{
    otherCompany: z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>;
}, z.core.$strict>;
/** The company's side: a default for projects that did not choose, and a lock (a floor) projects cannot go below. */
export declare const SecondReviewCompanySettingSchema: z.ZodObject<{
    default: z.ZodOptional<z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>>;
    lock: z.ZodOptional<z.ZodEnum<{
        off: "off";
        on: "on";
        shadow: "shadow";
    }>>;
}, z.core.$strict>;
export type SecondReviewProjectSetting = z.infer<typeof SecondReviewProjectSettingSchema>;
export type SecondReviewCompanySetting = z.infer<typeof SecondReviewCompanySettingSchema>;
/**
 * What a driving test or a verdict is about: the exact model REVISION, not the family. `canonicalModelName` drops a Bedrock revision on purpose (so a forbidden `nova-pro` covers every version), but a test or a
 * verdict on `amazon.nova-pro-v1:0` says nothing about `amazon.nova-pro-v2:0`. The key is the provider and the model id with a Bedrock geography dropped (`us.amazon.nova-pro-v1:0` and `eu.amazon.nova-pro-v1:0` are
 * the same model, v1 and v2 are not); any other provider's id is lower-cased as it is.
 */
export declare function secondReviewModelKey(model: {
    provider: string;
    modelId: string;
}): string;
/** The more careful of two modes (a company lock is a floor: M8, stricter only). */
export declare const stricterSecondReviewMode: (left: SecondReviewMode, right: SecondReviewMode) => SecondReviewMode;
/**
 * Lowering needs a second person, like loosening a company lock (SH29): a project's `review.otherCompany` going from `on` to `shadow` or `off`, and a company lock going to any lower mode (or being removed).
 * Raising, and a project going from `off` to `shadow`, from `shadow` to `off`, or between the same modes, applies at once (it only observes, or only makes work more careful). The route that applies a change
 * asks this and, when true, takes it through `decideSecondPersonApproval` (and its sole-owner exception) before it writes.
 */
export declare const projectSecondReviewLoweringNeedsSecondPerson: (from: SecondReviewMode, to: SecondReviewMode) => boolean;
export declare const lockSecondReviewLoweringNeedsSecondPerson: (from: SecondReviewMode | undefined, to: SecondReviewMode | undefined) => boolean;
/**
 * The mode writer's rule (owner decision 2026-11-02, lane cr-settings): ANY lowering of `review.otherCompany`, for the company or for a project, needs a second admin (the one-admin rule): `on` to `shadow` or `off`, and
 * `shadow` to `off`. Raising, and setting the same mode again, applies at once. A project override can only be as strict as the company's mode or stricter, so a project's lowering is judged on the mode it
 * effectively has before and after (clearing an override can lower it to the company's mode).
 */
export declare const secondReviewModeLoweringNeedsSecondPerson: (from: SecondReviewMode, to: SecondReviewMode) => boolean;
/**
 * The mode a project is configured for: its own choice, else the company's default, else `off`; never below the company's lock. A lock never loosens a project, and a project's own choice never
 * goes under the lock. This is the CONFIGURED mode: `on` still needs a model that earned it (`SecondReviewVerdict`), and the install switch `cr` still has to be on.
 */
export declare function configuredSecondReviewMode(input: {
    project?: SecondReviewMode | undefined;
    companyDefault?: SecondReviewMode | undefined;
    companyLock?: SecondReviewMode | undefined;
}): SecondReviewMode;
/** Why a second review did not run (fixed words, shown as such). */
export declare const SECOND_REVIEW_SKIP_REASONS: readonly ["switch-off", "mode-off", "no-reference-model", "no-candidate", "choice-not-qualifying"];
export type SecondReviewSkipReason = (typeof SECOND_REVIEW_SKIP_REASONS)[number];
/**
 * The second opinion on one candidate of a task. `report` is the ordinary review report the worker wrote for the second reviewer's model; `mode` is the mode it RAN in (never the configured one:
 * a configured `on` that had no verified model ran in `shadow`, and says `downgraded`). `blocked` is whether it blocked; in `shadow` it is always false, and `wouldHaveBlocked` says what `on` would have done.
 * `unavailable` is set when the reviewer gave no answer (the report is FAILED, INTERRUPTED or UNKNOWN): the first review stands alone, and the task page says the second opinion did not run.
 */
/** Why a second opinion is unavailable (fixed words): the reviewer gave no answer, or its answer was not accepted. */
export declare const SECOND_OPINION_UNAVAILABLE_REASONS: readonly ["no-answer", "wrong-role", "wrong-candidate", "wrong-model", "same-company", "budget", "not-run", "no-candidate", "choice-not-qualifying", "older-worker"];
export type SecondOpinionUnavailableReason = (typeof SECOND_OPINION_UNAVAILABLE_REASONS)[number];
/** Why a second reviewer's model was chosen. */
export declare const SECOND_REVIEW_CHOICES: readonly ["company", "default"];
export type SecondReviewChoice = (typeof SECOND_REVIEW_CHOICES)[number];
export declare const SecondOpinionSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        on: "on";
        shadow: "shadow";
    }>;
    downgraded: z.ZodOptional<z.ZodLiteral<"replay-not-passed">>;
    company: z.ZodOptional<z.ZodEnum<{
        [x: string]: string;
    }>>;
    report: z.ZodOptional<z.ZodObject<{
        operationId: z.ZodString;
        candidateDigest: z.ZodString;
        role: z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
            INTERRUPTED: "INTERRUPTED";
            FINDINGS: "FINDINGS";
        }>;
        failureReason: z.ZodOptional<z.ZodEnum<{
            TIMEOUT: "TIMEOUT";
            RESPONSE_MISSING: "RESPONSE_MISSING";
            RESPONSE_TOO_LARGE: "RESPONSE_TOO_LARGE";
            INVALID_JSON: "INVALID_JSON";
            INVALID_SHAPE: "INVALID_SHAPE";
            INTERRUPTED: "INTERRUPTED";
            CANDIDATE_CHANGED: "CANDIDATE_CHANGED";
            SESSION_FAILED: "SESSION_FAILED";
            USAGE_UNAVAILABLE: "USAGE_UNAVAILABLE";
            BASE_UNAVAILABLE: "BASE_UNAVAILABLE";
            DIFF_UNAVAILABLE: "DIFF_UNAVAILABLE";
        }>>;
        findings: z.ZodPreprocess<z.ZodArray<z.ZodPreprocess<z.ZodObject<{
            text: z.ZodString;
            origin: z.ZodEnum<{
                INTRODUCED: "INTRODUCED";
                PRE_EXISTING: "PRE_EXISTING";
            }>;
            severity: z.ZodOptional<z.ZodEnum<{
                HIGH: "HIGH";
                MEDIUM: "MEDIUM";
                LOW: "LOW";
            }>>;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            advisory: z.ZodOptional<z.ZodBoolean>;
            blocking: z.ZodOptional<z.ZodBoolean>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
            kind: z.ZodOptional<z.ZodEnum<{
                security: "security";
                secret: "secret";
                dangerous_file: "dangerous_file";
                robustness: "robustness";
                quality: "quality";
                outside_tier: "outside_tier";
            }>>;
        }, z.core.$strict>, unknown>>, unknown>;
        readOnly: z.ZodLiteral<true>;
        recordedAt: z.ZodString;
        usageUnrecorded: z.ZodOptional<z.ZodLiteral<true>>;
        partialDiff: z.ZodOptional<z.ZodLiteral<true>>;
        risk: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        earlier: z.ZodOptional<z.ZodArray<z.ZodObject<{
            n: z.ZodNumber;
            status: z.ZodEnum<{
                fixed: "fixed";
                not_fixed: "not_fixed";
            }>;
            evidence: z.ZodString;
        }, z.core.$strict>>>;
        modelFailure: z.ZodOptional<z.ZodString>;
        reviewGate: z.ZodOptional<z.ZodLiteral<"v1">>;
    }, z.core.$strict>>;
    unavailableReason: z.ZodOptional<z.ZodEnum<{
        budget: "budget";
        "no-candidate": "no-candidate";
        "choice-not-qualifying": "choice-not-qualifying";
        "no-answer": "no-answer";
        "wrong-role": "wrong-role";
        "wrong-candidate": "wrong-candidate";
        "wrong-model": "wrong-model";
        "same-company": "same-company";
        "not-run": "not-run";
        "older-worker": "older-worker";
    }>>;
    choice: z.ZodOptional<z.ZodEnum<{
        default: "default";
        company: "company";
    }>>;
    defaultChanged: z.ZodOptional<z.ZodLiteral<true>>;
    blockingCount: z.ZodNumber;
    blocked: z.ZodBoolean;
    wouldHaveBlocked: z.ZodBoolean;
    unavailable: z.ZodBoolean;
}, z.core.$strict>;
export type SecondOpinion = z.infer<typeof SecondOpinionSchema>;
/**
 * The words after "Second review did not run: " for each reason (owner decision, 2026-11-02, "Retry, then flag"). Fixed text, never a model's: it goes on the task page and, for `on`, on the pull request.
 */
export declare const SECOND_OPINION_UNAVAILABLE_TEXT: Readonly<Record<SecondOpinionUnavailableReason, string>>;
export declare const secondReviewDidNotRunLine: (reason: SecondOpinionUnavailableReason) => string;
/**
 * The starting numbers of section 9.2, for the owner to adjust (change them here, in one place): 30+ past tasks with a known defect and 20+ planted-bug diffs; the candidate catches at least 80% of what
 * the current reviewer catches; it adds a real catch on at least 1 task in 10; its blocking findings that humans would dismiss stay under 1 per 5 tasks; then 2 weeks of shadow with more than 30% of
 * its findings accepted.
 */
export declare const SECOND_REVIEW_BAR: {
    readonly minKnownDefects: 30;
    readonly minPlantedBugs: 20;
    /** As a share out of 10: 8 is 80%. */
    readonly catchShareTenths: 8;
    /** One real extra catch per this many tasks. */
    readonly extraCatchEveryTasks: 10;
    /** Dismissed blocking findings must stay UNDER one per this many tasks. */
    readonly dismissedUnderOnePerTasks: 5;
    readonly shadowDays: 14;
    /** The shadow phase needs at least this many answered second opinions counted (a few findings over two weeks is not a track record). */
    readonly shadowMinReviews: 10;
    /** Agreed findings must be MORE than this many in 10 (3 is 30%). */
    readonly shadowAgreedOverTenths: 3;
};
export declare const SECOND_REVIEW_REPLAY_CASES_MAX = 400;
/** One past task or planted diff, run through the current reviewer (the baseline) and through the candidate. Counts and flags only: no model text. */
export declare const SecondReviewReplayCaseSchema: z.ZodObject<{
    caseId: z.ZodString;
    kind: z.ZodEnum<{
        known_defect: "known_defect";
        planted_bug: "planted_bug";
    }>;
    baselineCaught: z.ZodBoolean;
    candidateCaught: z.ZodBoolean;
    candidateBlockingFindings: z.ZodNumber;
    candidateDismissedBlocking: z.ZodNumber;
}, z.core.$strict>;
export type SecondReviewReplayCase = z.infer<typeof SecondReviewReplayCaseSchema>;
/** One replay run: the candidate and baseline models, when it ran and its cases. Fields for the quality suite to write; the broker only reads the verdict. */
export declare const SecondReviewReplayRunSchema: z.ZodObject<{
    runId: z.ZodString;
    ranAt: z.ZodString;
    candidate: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    baseline: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    cases: z.ZodArray<z.ZodObject<{
        caseId: z.ZodString;
        kind: z.ZodEnum<{
            known_defect: "known_defect";
            planted_bug: "planted_bug";
        }>;
        baselineCaught: z.ZodBoolean;
        candidateCaught: z.ZodBoolean;
        candidateBlockingFindings: z.ZodNumber;
        candidateDismissedBlocking: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SecondReviewReplayRun = z.infer<typeof SecondReviewReplayRunSchema>;
export declare const SECOND_REVIEW_REPLAY_FAILURES: readonly ["too-few-known-defects", "too-few-planted-bugs", "baseline-caught-nothing", "catch-share-low", "few-extra-catches", "too-many-dismissed"];
export type SecondReviewReplayFailure = (typeof SECOND_REVIEW_REPLAY_FAILURES)[number];
export interface SecondReviewReplaySummary {
    tasks: number;
    knownDefects: number;
    plantedBugs: number;
    baselineCaught: number;
    /** Cases the baseline caught and the candidate caught too. */
    bothCaught: number;
    /** Cases the candidate caught and the baseline missed: real adds. */
    extraCatches: number;
    dismissedBlocking: number;
    passed: boolean;
    failures: SecondReviewReplayFailure[];
}
/** Scores a replay run against the bar. Integer arithmetic only (no rounding to argue about); a run that does not meet every part of the bar does not pass, and says which parts. */
export declare function summarizeSecondReviewReplay(cases: readonly SecondReviewReplayCase[]): SecondReviewReplaySummary;
/**
 * The shadow phase: at least 2 weeks of live tasks, with more than 30% of the second opinion's findings AGREED WITH or FIXED by people. `agreed` is its own count (a person marked the finding right, or the next
 * round fixed what it named); it is NOT the owner's accepted-risk list (`AcceptedFindingRef`), which means "ship it anyway" and is the opposite signal.
 */
export declare const SecondReviewShadowResultSchema: z.ZodObject<{
    days: z.ZodNumber;
    findings: z.ZodNumber;
    agreed: z.ZodNumber;
    reviews: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type SecondReviewShadowResult = z.infer<typeof SecondReviewShadowResultSchema>;
export declare function secondReviewShadowPassed(result: SecondReviewShadowResult): boolean;
/**
 * The evidence that lets a model run in `on`. It holds NO verdict flag: whether the replay check passed and whether the shadow phase passed are recomputed by the broker every time, from the stored replay run
 * (`summarizeSecondReviewReplay`) and the shadow window's timestamps and counts (`secondReviewVerdictHolds`). No route writes a pass; a record is created only by Rovara staff on the hosted service or by the install
 * itself (never by a project), and an admin can only WITHDRAW it (`withdrawnAt`).
 */
export declare const SecondReviewVerdictSchema: z.ZodObject<{
    model: z.ZodString;
    replayRunId: z.ZodString;
    baseline: z.ZodObject<{
        provider: z.ZodString;
        modelId: z.ZodString;
    }, z.core.$strict>;
    shadow: z.ZodObject<{
        startedAt: z.ZodString;
        endedAt: z.ZodString;
        findings: z.ZodNumber;
        agreed: z.ZodNumber;
        reviews: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    createdAt: z.ZodString;
    createdBy: z.ZodString;
    withdrawnAt: z.ZodOptional<z.ZodString>;
    withdrawnBy: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type SecondReviewVerdict = z.infer<typeof SecondReviewVerdictSchema>;
/**
 * Whether a verdict lets its model run in `on` NOW: not withdrawn; the replay run it names is the one given, ran this model against this baseline, and PASSES the bar when scored afresh; the shadow window
 * starts after that run, lasts the bar's days, and its counts clear the bar's share. Anything unreadable or missing is false.
 */
export declare function secondReviewVerdictHolds(verdict: SecondReviewVerdict, run: SecondReviewReplayRun | undefined): boolean;
/** What became of one finding the second reviewer raised: nobody has acted yet (`open`), the next round no longer had it (`fixed`: agreed with), or the owner accepted it as a risk / the task merged with it standing (`wrong`). */
export declare const SECOND_REVIEW_FINDING_OUTCOMES: readonly ["open", "fixed", "wrong"];
export type SecondReviewFindingOutcome = (typeof SECOND_REVIEW_FINDING_OUTCOMES)[number];
/** One answered second opinion of a task, for one candidate, as the track record keeps it. The findings are fingerprints only (`workflowFindingFingerprint`), never text. */
export declare const SecondReviewTrackRowSchema: z.ZodObject<{
    model: z.ZodString;
    mode: z.ZodEnum<{
        on: "on";
        shadow: "shadow";
    }>;
    taskId: z.ZodString;
    project: z.ZodString;
    candidateDigest: z.ZodString;
    recordedAt: z.ZodString;
    firstCleared: z.ZodBoolean;
    findings: z.ZodArray<z.ZodObject<{
        fp: z.ZodString;
        outcome: z.ZodEnum<{
            fixed: "fixed";
            open: "open";
            wrong: "wrong";
        }>;
        key: z.ZodOptional<z.ZodString>;
        file: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    rev: z.ZodNumber;
}, z.core.$strict>;
export type SecondReviewTrackRow = z.infer<typeof SecondReviewTrackRowSchema>;
/** The numbers the settings page shows for a model on a company. All counts, no text. */
export interface SecondReviewTrackRecord {
    model: string;
    /** Whole days from the first to the last answered opinion on record (0 with none). */
    days: number;
    firstAt?: string;
    lastAt?: string;
    /** Answered second opinions (a review that gave no answer is not counted). */
    reviews: number;
    /** Blocking findings raised. */
    findings: number;
    /** Agreed with or fixed: the next round no longer had the finding. */
    agreed: number;
    /** Wrong: the owner accepted it as a risk, or the task merged with it still standing. */
    wrong: number;
    /** Nobody has acted yet. */
    open: number;
    /** Agreed findings on code the first review had already cleared: what the second opinion caught and the first missed. */
    caughtMissedByFirst: number;
}
/** Counts a model's rows. The same function feeds the settings page and the verdict's shadow window, so the page and the evidence cannot disagree. */
export declare function summarizeSecondReviewTrack(model: string, rows: readonly SecondReviewTrackRow[], window?: {
    from: string;
    to: string;
}): SecondReviewTrackRecord;
/** The reason a workflow blocks with when the second review (in `on`) found problems the change introduced. One fixed sentence: the findings are on the task, never in the reason. */
export declare const SECOND_REVIEW_BLOCK_REASON = "the second review did not pass";
/** The result key the worker writes the second reviewer's outcome under, beside `workflowReviews` (never inside it, so an older broker that ignores the key can never take it for the first review's). */
export declare const SECOND_REVIEW_RESULT_KEY = "workflowSecondReview";
/** The most tries one second review makes in all (owner decision, 2026-11-02): the first, one retry on the same model, then the next allowed candidate. */
export declare const SECOND_REVIEW_TRIES_MAX = 3;
/** The most models the broker names for one second review. With 3 tries, a third name could never be reached after the first model's retry. */
export declare const SECOND_REVIEW_CANDIDATES_MAX = 2;
/**
 * What the second reviewer is shown besides the code change and the task description (owner decision, 2026-11-02, option C): by default NOTHING from connected sources (no Slack, Jira or other source tools, no
 * learned lessons, no step instructions or skills). A company can choose `same_as_first`, which gives it what the first reviewer has. Widening what is shared is an admin's browser-session change, audited.
 */
export declare const SECOND_REVIEW_CONTEXTS: readonly ["change_only", "same_as_first"];
export declare const SecondReviewContextSchema: z.ZodEnum<{
    change_only: "change_only";
    same_as_first: "same_as_first";
}>;
export type SecondReviewContext = z.infer<typeof SecondReviewContextSchema>;
/** A model a company may name for its second reviewer (`review.otherCompanyModels`): provider and model id, nothing else. */
export declare const SecondReviewModelRefSchema: z.ZodObject<{
    provider: z.ZodString;
    modelId: z.ZodString;
}, z.core.$strict>;
export type SecondReviewModelRef = z.infer<typeof SecondReviewModelRefSchema>;
/** The company's choice (owner decision, 2026-11-02): a primary model and an optional backup, in that order, no model twice (by exact revision). When set it replaces the default. */
export declare const SECOND_REVIEW_COMPANY_MODELS_MAX = 2;
export declare const SecondReviewModelListSchema: z.ZodArray<z.ZodObject<{
    provider: z.ZodString;
    modelId: z.ZodString;
}, z.core.$strict>>;
/**
 * The list a task's second reviewer is chosen from, in order, and why. The company's list (when it set one) replaces the default order. A project may NARROW it to a subset, never widen it: an entry the
 * company's list does not hold is dropped, and a project that names only models the company did not name ends with an empty list (no second reviewer), never the company's whole list. With no company
 * list the project's list is a subset of the default pool: `undefined` means "no list, use the default order", an array means "only these, in this order".
 */
export declare function narrowedSecondReviewModels(input: {
    company?: readonly SecondReviewModelRef[] | undefined;
    project?: readonly SecondReviewModelRef[] | undefined;
}): {
    models: SecondReviewModelRef[] | undefined;
    choice: SecondReviewChoice;
};
/**
 * Whether a second reviewer's report says its model could not serve this account, so the next try leaves that model out: a refused key (this includes a model the account has not enabled, `key-rejected ModelNotEnabled`),
 * a model not found or not in the catalog, a failure the worker could not classify (`unknown`: the model proxy's 403 for a model the account cannot use read as this before 2026-11-03, and moving to the next model costs
 * nothing), a 402, `MODEL_NOT_ALLOWED`, a model the install does not serve. NOT `request-rejected`: a request the provider refused includes a prompt over the model's context length (a long diff on a model with a small
 * window), which says nothing about whether the account can use the model.
 */
export declare function secondReviewModelUnusable(report: {
    modelFailure?: string | undefined;
}): boolean;
/** One try of a second review: the model, and how it ended. A context-length rejection is `no-answer`, never `unusable`. */
export interface SecondReviewTry {
    model: SecondReviewModelRef;
    outcome: "answered" | "no-answer" | "unusable";
}
/**
 * The next model to try, or none. At most `SECOND_REVIEW_TRIES_MAX` tries in all; a model that gave no answer is tried once more; a model that gave no answer twice, or that the account cannot use, is left out and
 * the next candidate is tried. The one place this order lives: the worker runs it, the tests check it.
 */
export declare function nextSecondReviewModel(candidates: readonly SecondReviewModelRef[], tries: readonly SecondReviewTry[]): SecondReviewModelRef | undefined;
/** How a finished try ended, from the report the reviewer wrote (`undefined`: no report at all). */
export declare function secondReviewTryOutcome(report: {
    status: string;
    modelFailure?: string | undefined;
} | undefined): SecondReviewTry["outcome"];
/** The worker's whole answer for the second reviewer: the report of the last try (an answer, or the last failure), and how many tries it made. Strict, bounded, no free text beyond the report's own fixed shape. */
export declare const SecondReviewResultSchema: z.ZodObject<{
    report: z.ZodOptional<z.ZodObject<{
        operationId: z.ZodString;
        candidateDigest: z.ZodString;
        role: z.ZodEnum<{
            CRITIC: "CRITIC";
            SECURITY: "SECURITY";
        }>;
        provider: z.ZodString;
        version: z.ZodString;
        status: z.ZodEnum<{
            FAILED: "FAILED";
            UNKNOWN: "UNKNOWN";
            PASS: "PASS";
            INTERRUPTED: "INTERRUPTED";
            FINDINGS: "FINDINGS";
        }>;
        failureReason: z.ZodOptional<z.ZodEnum<{
            TIMEOUT: "TIMEOUT";
            RESPONSE_MISSING: "RESPONSE_MISSING";
            RESPONSE_TOO_LARGE: "RESPONSE_TOO_LARGE";
            INVALID_JSON: "INVALID_JSON";
            INVALID_SHAPE: "INVALID_SHAPE";
            INTERRUPTED: "INTERRUPTED";
            CANDIDATE_CHANGED: "CANDIDATE_CHANGED";
            SESSION_FAILED: "SESSION_FAILED";
            USAGE_UNAVAILABLE: "USAGE_UNAVAILABLE";
            BASE_UNAVAILABLE: "BASE_UNAVAILABLE";
            DIFF_UNAVAILABLE: "DIFF_UNAVAILABLE";
        }>>;
        findings: z.ZodPreprocess<z.ZodArray<z.ZodPreprocess<z.ZodObject<{
            text: z.ZodString;
            origin: z.ZodEnum<{
                INTRODUCED: "INTRODUCED";
                PRE_EXISTING: "PRE_EXISTING";
            }>;
            severity: z.ZodOptional<z.ZodEnum<{
                HIGH: "HIGH";
                MEDIUM: "MEDIUM";
                LOW: "LOW";
            }>>;
            file: z.ZodOptional<z.ZodString>;
            line: z.ZodOptional<z.ZodNumber>;
            advisory: z.ZodOptional<z.ZodBoolean>;
            blocking: z.ZodOptional<z.ZodBoolean>;
            scale: z.ZodOptional<z.ZodEnum<{
                must_fix: "must_fix";
                should_fix: "should_fix";
                note: "note";
            }>>;
            kind: z.ZodOptional<z.ZodEnum<{
                security: "security";
                secret: "secret";
                dangerous_file: "dangerous_file";
                robustness: "robustness";
                quality: "quality";
                outside_tier: "outside_tier";
            }>>;
        }, z.core.$strict>, unknown>>, unknown>;
        readOnly: z.ZodLiteral<true>;
        recordedAt: z.ZodString;
        usageUnrecorded: z.ZodOptional<z.ZodLiteral<true>>;
        partialDiff: z.ZodOptional<z.ZodLiteral<true>>;
        risk: z.ZodOptional<z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>>;
        earlier: z.ZodOptional<z.ZodArray<z.ZodObject<{
            n: z.ZodNumber;
            status: z.ZodEnum<{
                fixed: "fixed";
                not_fixed: "not_fixed";
            }>;
            evidence: z.ZodString;
        }, z.core.$strict>>>;
        modelFailure: z.ZodOptional<z.ZodString>;
        reviewGate: z.ZodOptional<z.ZodLiteral<"v1">>;
    }, z.core.$strict>>;
    tries: z.ZodNumber;
}, z.core.$strict>;
export type SecondReviewResult = z.infer<typeof SecondReviewResultSchema>;
/**
 * The line that says which model reviewed and why ("Reviewed by gpt-5.5 on openrouter (company choice)", or "Using default: gpt-5.5 (change)" while nobody has chosen). The model's name is a report string: the caller makes it inert/plain before showing it. The provider is
 * named as it is recorded (a Bedrock model reads "amazon-bedrock").
 */
export declare function secondReviewedByLine(input: {
    provider: string;
    modelId: string;
    choice: SecondReviewChoice | undefined;
    defaultChanged?: boolean | undefined;
}): string;
