import type { EvidenceDependency } from "./evidence.js";
import { EVIDENCE_TIERS } from "./evidence.js";
import { type TestingReason, type TestingResult, type TestingRowStatus } from "./verification-result.js";
export interface VerdictCheckRow {
    /** Raw text: made inert here. */
    label: string;
    status: TestingRowStatus;
    reason?: TestingReason | undefined;
    passedTests?: number | undefined;
    /** A Rovara-made mock answered this check: it is never counted as a plain pass. */
    madeByRovara?: true | undefined;
}
export type VerdictRequirementResult = "proven" | "passed" | "failed" | "partly_tested" | "not_tested";
export interface VerdictRequirement {
    id: string;
    /** Raw text: made inert here. */
    text: string;
    result: VerdictRequirementResult;
    notProvenReason?: "made_by_rovara" | "agent_replies_unconfirmed" | "agent_replies_disagreed" | undefined;
}
export interface VerdictSecondReviewFinding {
    text: string;
    file?: string | undefined;
    line?: number | undefined;
}
/** Only for a second review in mode `on`. A shadow second review is never passed (rule V7). */
export type VerdictSecondReview = {
    state: "agreed";
} | {
    state: "blocking";
    count: number;
    model?: string | undefined;
    findings: readonly VerdictSecondReviewFinding[];
} | {
    state: "did_not_run"; /** Fixed words from the second-review module (already inert). */
    reasonLine: string;
};
export interface VerdictAcceptedFinding {
    role: "CRITIC" | "SECURITY";
    text: string;
    reason: string;
    by?: string | undefined;
}
export interface VerdictEval {
    label: "Improved on eval" | "No regression measured" | "Worse on eval" | "Not run";
    /** The change touched a prompt. */
    promptChanged: boolean;
}
/**
 * L4-EVP: the change touches likely-AI code (a prompt location the project confirmed, or code that names a model SDK) and no eval ran. Never silent, and advisory: it is a thing to check, never a held draft or a red Check.
 * `reason`: `no_eval_configured` (the project has no eval), `not_a_prompt_change` (the AI code changed but no confirmed prompt location did, or no eval call used the changed prompt), `not_connected` (the eval cannot run on this install:
 * spend not approved or no model meter), `other` (the eval was asked for and said why it did not run, in `detail`: a fixed sentence of the eval's own).
 */
export declare const NO_EVAL_REASONS: readonly ["no_eval_configured", "not_a_prompt_change", "not_connected", "other"];
export type NoEvalReason = (typeof NO_EVAL_REASONS)[number];
export declare const NO_EVAL_TITLE = "No eval ran for this change.";
export declare const NO_EVAL_WORDS: Readonly<Record<Exclude<NoEvalReason, "other">, string>>;
export interface VerdictNoEval {
    reason: NoEvalReason; /** `other` only: the eval's own fixed sentence (made inert here). */
    detail?: string | undefined;
}
export interface PrVerdictInput {
    /** The date of the pull request (ISO), for the age of a recorded fake. */
    asOf: string;
    /** The Testing view's result, when the task has one. Absent: the fixed words of a task with no classified result (rule V1). */
    testing?: {
        result: TestingResult;
        reasons?: readonly TestingReason[] | undefined;
    } | undefined;
    checks: readonly VerdictCheckRow[];
    /** TEST-RESULT-HONESTY: what the passing checks' own output said about skipped tests. Read only when the task has no Testing view (a Testing view says it in its own words). */
    testResult?: {
        skipped: number;
        allSkipped: boolean;
    } | undefined;
    /** No automated check applied, and why (raw text). The task was reviewed only. */
    reviewOnly?: {
        why?: string | undefined;
    } | undefined;
    /** Review only, but Rovara reran the tests the builder found and ran: the sentence that says what the rerun showed (its commands are the check rows). The Proven line starts with it. */
    rerun?: string | undefined;
    /** Absent: the task has no approved plan with requirements. */
    requirements?: readonly VerdictRequirement[] | undefined;
    /** The task has an approved plan, but its requirements are not linked to checks (no requirement table): the Proven line then says that, never "no requirements". */
    planRecorded?: true | undefined;
    /** The requirement table could not be rebuilt in time for this code: its results are not known yet (never read as "no requirements"). */
    requirementsPending?: true | undefined;
    /** What the plan or the evidence says was not tested beyond the requirements' own rows: a planned browser or API scenario that did not run, a check that could not run, a mocked service no dependency row explains. Raw text, made inert here. */
    notTested?: readonly {
        kind: "scenario" | "check" | "mocked_service";
        text: string;
    }[] | undefined;
    /** What the checks ran against; absent: nothing was recorded. */
    dependencies?: readonly EvidenceDependency[] | undefined;
    /** Where the checks ran: one of the pack's fixed tiers. Any other value is ignored (a drawer summary holds fixed words only). */
    testedIn?: (typeof EVIDENCE_TIERS)[number] | undefined;
    changed?: {
        source: "host" | "worker";
        files: number;
        added?: number | undefined;
        removed?: number | undefined;
        uncounted?: number | undefined;
        complete: boolean;
        testsAdded?: number | undefined;
        codeChanged: boolean;
    } | undefined;
    risk: {
        level: "low" | "medium" | "high"; /** Already-inert, fixed-vocabulary reasons from the risk module. */
        reasons: readonly string[]; /** Judged from the host's list of changed files. */
        judged: boolean;
    };
    /** Lines already made inert by their modules (weakening and flags words, from contracts `weakeningLines` and `notComparedLines`). */
    weakening?: {
        weaker: readonly string[];
        flags: readonly string[];
        notCompared: readonly string[];
    } | undefined;
    reviews: {
        code: "passed" | "passed_after_accepted";
        security: "passed" | "passed_after_accepted";
        accepted: readonly VerdictAcceptedFinding[];
        partialDiff: boolean;
        sameModel: boolean;
    };
    secondReview?: VerdictSecondReview | undefined;
    evalCheck?: VerdictEval | undefined;
    /** L4-EVP: AI code was touched and no eval ran (see `NO_EVAL_REASONS`). Absent: today's verdict, byte for byte. */
    noEval?: VerdictNoEval | undefined;
    /** Lines already inert from the merge-order module. */
    mergeOrder?: readonly string[] | undefined;
    /** Tests that failed once and passed on the round's rerun: a failure that was set aside is never only in a fold. */
    flakyReruns?: number | undefined;
    /** How many pages the browser evidence covered, and the lines (already inert) about a page or the run that did not run, was not shown, kept no video or had console errors. Absent: no browser evidence ran. */
    browser?: {
        pages: number;
        problems: readonly string[];
    } | undefined;
    used?: {
        lessons: number;
        wikiPages: number;
    } | undefined;
}
export declare const PR_EXCEPTION_KINDS: readonly ["review_only", "check_failed", "check_blocked", "check_not_run", "check_already_failing", "check_made_by_rovara", "testing_reason", "requirements_pending", "other_not_tested", "requirement_failed", "requirement_partly_tested", "requirement_not_tested", "requirement_not_proven", "code_without_tests", "service_not_available", "service_made_by_rovara", "service_hand_written", "service_made_up_answers", "service_fell_back", "service_emulated", "service_old_fake", "service_spec_check", "tests_weaker", "weakening_not_compared", "flagged_files", "finding_accepted", "second_review_blocking", "second_review_not_run", "reviews_partial", "review_same_model", "flaky_rerun", "browser_problem", "eval_worse", "eval_prompt_without_run", "eval_no_run", "files_incomplete", "files_not_read", "merge_order"];
export type PrExceptionKind = (typeof PR_EXCEPTION_KINDS)[number];
export interface PrVerdictItem {
    kind: PrExceptionKind;
    /** Fixed words, bold in the page. */
    title: string;
    /** One inert line after the title; may be empty. */
    detail: string;
    /** Further inert lines (at most 10), shown as a sub-list. */
    lines: string[];
}
export declare const VERDICT_RESULT_WORDS: {
    readonly checks_passed: "Checks passed";
    readonly checks_not_tested: "Not tested: every test was skipped";
    readonly checks_failed: "Checks failed";
    readonly checks_could_not_run: "Checks could not run";
    readonly checks_incomplete: "Some checks did not run";
    readonly no_checks: "No checks recorded";
    readonly review_only: "Not verified: no tests ran";
};
export type VerdictResultKind = TestingResult | keyof typeof VERDICT_RESULT_WORDS;
export interface PrVerdict {
    /** Which result the heading says; the one an automatic reader (the Check) switches on. */
    resultKind: VerdictResultKind;
    result: string;
    /** The level printed: `high` whenever it was not judged from the host. */
    riskLevel: "low" | "medium" | "high";
    riskJudged: boolean;
    riskPhrase: string;
    count: number;
    /** The heading's text without the markdown: `Verified · Low risk · nothing extra to check`. */
    heading: string;
    /** The six lines, each inert, without their bold labels. `risk` has the reasons after the first line. */
    lines: {
        changed: string;
        proven: string;
        testedAgainst: string;
        reviews: string;
        risk: string[];
        needsYou: string;
    };
    items: PrVerdictItem[];
    /** One-line summaries of the folded sections: fixed words and counts only. A section with nothing to say is absent. */
    drawers: {
        requirements?: string;
        checks: string;
        setup: string;
        reviews: string;
        screenshots?: string;
        used?: string;
    };
}
/** The "Tested against" words for checks that used no outside service (a recorded empty list, or checks that all passed with nothing recorded): a clean run, not a missing record. */
export declare const NO_SERVICES_WORDS = "No outside services needed.";
export declare function prVerdictOf(rawInput: PrVerdictInput): PrVerdict;
/** At most this many things to check are listed; the rest are counted in a last line. */
export declare const VERDICT_ITEMS_LISTED = 10;
/**
 * The verdict's six lines and its numbered list of things to check, as markdown lines (the heading and the drawers are the caller's). The six lines carry their bold labels; the list is empty when nothing needs a person; beyond
 * `listed` items the rest are one counted line. Every line is one inert line with no tag, so it can go in the description and, unchanged, in the "Rovara" Check's text (design rule 2.1.7: the same words everywhere).
 */
export declare function prVerdictMarkdown(verdict: PrVerdict, listed?: number): {
    six: string[];
    list: string[];
};
/** What the "Rovara" Check is given of a verdict (`RovaraCheckInput.verdict`): the result kind, the heading, and the six lines and the list as body lines. */
export declare function prVerdictForCheck(verdict: PrVerdict): {
    resultKind: string;
    heading: string;
    body: string[];
};
