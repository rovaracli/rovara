import type { EvidenceDependency } from "./evidence.js";
import { EVIDENCE_TIERS } from "./evidence.js";
import type { ProofSummary, ProvenBy } from "./proof-record.js";
import { onlyDetailsUnproven } from "./proof-words.js";
import { type TestingReason, type TestingResult, type TestingRowStatus } from "./verification-result.js";
export interface VerdictCheckRow {
    /** Raw text: made inert here. */
    label: string;
    status: TestingRowStatus;
    reason?: TestingReason | undefined;
    passedTests?: number | undefined;
    /** A Rovara-made mock answered this check: it is never counted as a plain pass. */
    madeByRovara?: true | undefined;
    /** With `madeByRovara`: the fake was an APPROVED one drafted from this service's public API docs (owner decision 12-13). It is added evidence, never an item to check, and never lowers the verdict. */
    docsFake?: string | undefined;
    /** Why a check could not run, in Rovara's own plain words; shown as "couldn't run: <detail>". */
    detail?: string | undefined;
}
export type VerdictRequirementResult = "proven" | "passed" | "failed" | "partly_tested" | "not_tested";
export interface VerdictRequirement {
    id: string;
    /** Raw text: made inert here. */
    text: string;
    result: VerdictRequirementResult;
    /** `proven` only: how it was proven (owner 2026-12-10). Absent: a plain test, the only way the requirement table itself proves a row. */
    provenBy?: ProvenBy | undefined;
    notProvenReason?: "made_by_rovara" | "agent_replies_unconfirmed" | "agent_replies_disagreed" | "doubted_by_plan_check" | undefined;
    /** Every check that names it only READS files: nothing was run for it. The headline says "Checks ran: 2 of 2 passed (they read files)" ("No tests ran" only when no check ran), or "proven by reading the changed file", never "checks passed" beside "0 proven". */
    readOnly?: true | undefined;
    /** `not_tested` only: every check that names it could not run, so it reads "Not proven (its check couldn't run)", never "not tested". */
    checkCouldNotRun?: true | undefined;
    /** `not_tested` only: every check that names it was already failing before this change, so it gives no verdict on the change: "Not proven (already failing before this change)", never failed and never "not tested". */
    checkAlreadyFailing?: true | undefined;
    /** What the proof record says of a requirement it does not count as proven: its state and reason, the same the task page reads. The count words use them, so the pull request and the task page never give two reasons. */
    shown?: {
        state: "not_proven" | "could_not_check" | "failed";
        reason?: string | undefined;
    } | undefined;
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
    /**
     * ONE-PLAN 1210 (PLAN.md 5.5): the task's proof record. The Proven line then ends with the record's own checks sentence ("Checks: 3 passed, 1 already failing before this change."), the words the task page, Slack and Linear
     * say, so a check that failed before the change reads the same in the description as everywhere else. Absent: the line is what it was.
     */
    proof?: ProofSummary | undefined;
    /** The Testing view's result, when the task has one. Absent: the fixed words of a task with no classified result (rule V1). */
    testing?: {
        result: TestingResult;
        reasons?: readonly TestingReason[] | undefined;
    } | undefined;
    checks: readonly VerdictCheckRow[];
    /** A selected check ran the project's code (not only read a file) and gave a result: the headline never says the checks only read files then (2.9). */
    checksRanCode?: true | undefined;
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
    /** The plan's "Not changing" items, counted beside the requirements (the plan card lists them too): how many a passing check covers, and how many a failing check covers. Said on the Proven line only when a check covers at least one. */
    notChanging?: {
        total: number;
        checked: number;
        failed: number;
    } | undefined;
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
        /** No silent weak gate: the reviews whose model is not rated "full" for its job, each with its plain sentence (already inert). Their findings were notes and nothing blocked; absent when every review's model may block. */
        notesOnly?: readonly {
            role: "code" | "security";
            line: string;
        }[] | undefined;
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
export declare const PR_EXCEPTION_KINDS: readonly ["review_only", "check_failed", "check_blocked", "check_not_run", "check_already_failing", "check_made_by_rovara", "testing_reason", "requirements_pending", "other_not_tested", "requirement_failed", "requirement_partly_tested", "requirement_not_tested", "requirement_not_proven", "code_without_tests", "service_not_available", "service_made_by_rovara", "service_hand_written", "service_made_up_answers", "service_fell_back", "service_emulated", "service_old_fake", "service_spec_check", "tests_weaker", "weakening_not_compared", "flagged_files", "finding_accepted", "second_review_blocking", "second_review_not_run", "reviews_partial", "review_same_model", "review_notes_only", "flaky_rerun", "browser_problem", "eval_worse", "eval_prompt_without_run", "eval_no_run", "files_incomplete", "files_not_read", "merge_order"];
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
    readonly checks_passed: "Rovara's checks passed";
    readonly checks_not_tested: "Not tested: every test was skipped";
    readonly checks_failed: "Checks failed";
    readonly checks_could_not_run: "Checks couldn't run";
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
/**
 * G1204-100: the one count of "requirements proven": the Proven line's number and the task page's "criteria proven" are both this (the evidence index sends it, so the page never counts again with a looser rule). A requirement is
 * proven when its result says so and no Rovara-made mock or unconfirmed scripted reply stands behind it (rule V2).
 */
export declare function provenRequirementCount(requirements: readonly Pick<VerdictRequirement, "result" | "notProvenReason">[]): {
    total: number;
    proven: number;
};
/** What `onlyDetailsUnproven` says of the proof record: every behaviour proven, and only implementation details (which do not decide the merge) are not. */
type OnlyDetails = NonNullable<ReturnType<typeof onlyDetailsUnproven>>;
/** The table row of a requirement that is counted as not proven (the words of the task page): the reason is the mock or scripted reply behind the pass, or, when none, that this kind of check cannot prove it. */
export declare const CHECKED_NOT_PROVEN_WORDS = "Not proven";
export declare const CHECK_CANNOT_PROVE_WORDS = "this kind of check can't prove it";
/**
 * Why a check that passed does not prove its requirement, in plain words (owner 2026-12-08: a "not proven" row says WHY, never only "this kind of check can't prove it"). `no_failing_run` is the one said when nothing more
 * specific is known: the check passed, but nothing shows it would fail without the change.
 */
export declare const NOT_PROVEN_WHY_WORDS: {
    readonly always_passes: "this check always passes";
    readonly passes_without_change: "this check also passes without the change";
    readonly runs_code_text: "this check runs code, so it can't show the text is there";
    readonly other_file: "this check doesn't read the changed file";
    readonly no_failing_run: "it passed, but nothing shows it would fail without the change";
    readonly text_not_confirmed: "an independent read of the added text has not confirmed it says this";
    /** BV9: a row the measurements proved that the picture check says looks wrong (`visionLoweredResult`). Never set from a check; only the picture check lowers a row to it. */
    readonly picture_check_disagrees: "the picture check disagrees";
};
export type NotProvenWhy = keyof typeof NOT_PROVEN_WHY_WORDS;
/** The order a row with several unproven checks names one reason in: the first that applies to any of them. */
export declare const NOT_PROVEN_WHY_ORDER: readonly NotProvenWhy[];
export declare function checkedNotProvenRowWords(reason?: keyof typeof NOT_PROVEN_WORDS, why?: NotProvenWhy): string;
/** The heading's words before G1204-173. No longer said; kept so the contract only grows (an older reader may still import it). */
export declare const CHECKS_RAN_NOT_PROVEN_WORDS = "Rovara's checks ran, but not every requirement is proven";
/**
 * G1204-173: the heading's words when the checks passed but not every requirement is proven. The proof is in the headline, with the same count the "Proven" line gives (`provenRequirementCount`), so a reader never sees
 * "checks passed" above "Proven 0 of 14" with nothing to tell the two apart: "Rovara's checks passed · 0 of 2 requirements proven".
 */
export declare function checksPassedProofWords(counts: {
    proven: number;
    total: number;
}, only?: OnlyDetails): string;
/** 2.9: the headline when no check ran at all and not every requirement is proven. "No tests ran" is said only then. */
export declare function noTestsRanProofWords(counts: {
    proven: number;
    total: number;
}, only?: OnlyDetails): string;
/**
 * 2.9 (owner 2026-12-08): the headline when every check that ran only read files (no code ran) and not every requirement is proven. It says what happened, with the real counts: "Checks ran: 2 of 2 passed (they read files). 0 of 1 requirements proven."
 * "No tests ran" is kept for the case that no check ran at all (a check that was not run, or could not run, is not one that ran).
 */
export declare function readOnlyChecksProofWords(counts: {
    proven: number;
    total: number;
}, checks: readonly Pick<VerdictCheckRow, "status">[], only?: OnlyDetails): string;
declare const NOT_PROVEN_WORDS: {
    readonly doubted_by_plan_check: "the plan check doubted the check that passed";
    readonly made_by_rovara: "it was tested only against a Rovara-made mock";
    readonly agent_replies_unconfirmed: "it was tested only with scripted AI replies the real model did not confirm";
    readonly agent_replies_disagreed: "the real model did not agree with the scripted AI replies it was tested with";
};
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
export {};
