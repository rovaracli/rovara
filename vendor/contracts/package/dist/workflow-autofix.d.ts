import { type WorkflowAutoSpend, type WorkflowSnapshot } from "./task-workflow-node.js";
/**
 * AUTOFIX policy (next milestone, T3): what Rovara does by itself when checks or reviews block, and when it asks a person.
 *
 * The owner's rule (2026-10-23): Rovara handles code-caused failures (automatic send back to the coding agent, at most 2 per approved plan, then ask) and one-off infrastructure hiccups
 * (one automatic retry); it asks when the fault is unclear after looking at the original code, when a person must act, and when a limit is reached. Approvals, choosing optional checks,
 * publishing, closing and Request changes always stay with a person: this module can only ever answer "send back", "retry", "request/wait for the original-code check", "ask" or "nothing".
 *
 * `autoFixDecision` is pure. It reads only fields the workflow already stores, plus the facts and the budget the caller passes in, and it never reads or returns text a worker, a model or a
 * check printed: everything it returns is a member of a fixed list (`AUTO_FIX_CODES`, `AUTO_FIX_ASK_REASONS`). Anything it cannot read is a person's decision (fail closed).
 */
/** What kind of fault a signal is, from the point of view of who can fix it. */
export type AutoFixClass = "code" | "transient" | "person" | "unclear";
/**
 * The fixed codes of what failed, in the order found. The ask card (T8) words each one; none of them is built from output. The E2E group codes are the ones RUN-2 words
 * (`E2E_OWNER_SENTENCES.groupSentence`); the others name a check, a review or a block.
 */
export declare const AUTO_FIX_CODES: readonly ["build-failed", "app-exited", "app-unhealthy", "seed-failed", "e2e-assertion-failed", "check-failed", "new-failing-test", "review-findings", "regression-found", "unplanned-test-change", "login-bypass-added", "round-refused", "deadline-exceeded", "executor-failed", "executor-result-mismatch", "image-missing", "mock-unavailable", "model-channel-unavailable", "cancelled", "evidence too large", "check-runner-failed", "check-not-started", "review-not-run", "review-run-failed", "provider-outage", "runner-busy", "setup-failed-in-task", "host-blocked", "build-host-offline", "runtime-renewed", "runtime-expired", "runtime-environment-drifted", "model-environment-unsafe", "login-failed", "model-route-changed-reapprove", "agent-route-not-approved", "model-route-not-tested", "runtime-unusable", "selection-changed", "accounts-changed", "plan-not-approvable", "history-rewritten", "cancelled-by-owner", "check-broken", "fails-on-original-code", "review-unusable", "login-bypass-stopped", "login-bypass-unchecked", "rule-files-unverified", "leftover-processes", "setup-changed-files", "snapshot-failed", "pull-request-open", "unknown-group-code", "unreadable", "dispatch-exhausted", "run-lost", "owner-stopped", "base-merged", "e2e-evidence-unknown", "check-result-unknown", "check-failed-cause-unknown"];
export type AutoFixCode = (typeof AUTO_FIX_CODES)[number];
/** Group codes that are Rovara's or the environment's, and that a retry may fix. `cancelled` is only transient when the owner did not cancel (facts). */
export declare const AUTO_FIX_TRANSIENT_GROUP_CODES: readonly ["deadline-exceeded", "executor-failed", "executor-result-mismatch", "image-missing", "mock-unavailable", "model-channel-unavailable", "cancelled", "evidence too large", "runtime-environment-drifted"];
/** Group codes only a person (an administrator, the project's setup) can fix. */
export declare const AUTO_FIX_PERSON_GROUP_CODES: readonly ["runtime-expired", "model-environment-unsafe", "login-failed", "model-route-changed-reapprove", "agent-route-not-approved", "model-route-not-tested"];
/** Why Rovara asks instead of acting. The limit reasons name the limit the ask card tells the person about. */
export declare const AUTO_FIX_ASK_REASONS: readonly ["needs-a-person", "original-code-also-fails", "unclear-fault", "owner-stopped", "autonomy-suggest", "autonomy-unreadable", "autonomy-no-company", "head-moved", "base-merged-limit", "send-back-limit", "retry-limit", "total-limit", "spend-cap", "day-budget", "history-full", "inputs-missing", "no-progress", "check-disputed", "check-written-by-rovara"];
export type AutoFixAskReason = (typeof AUTO_FIX_ASK_REASONS)[number];
/** How a check or the E2E checks behaved on the original code (the code the task started from). */
export type OriginalCodeResult = "passed" | "failed" | "cannot-run";
/** One UNKNOWN group's own result on the original code (see `AutoFixFacts.e2eUnknownGroups`). */
export type GroupOriginalResult = OriginalCodeResult | "skipped" | "pending" | "not-run";
/**
 * DISPATCHEXHAUST: how a block that no finished run wrote came about, recorded on the block's AUTOFIX row in the same write as the block (the block text alone cannot tell a lost run from a failed one).
 * `dispatch-exhausted` and `run-lost` are infrastructure faults (one automatic retry, then an ask, never a send back to coding); `owner-stopped` is the owner's choice (never retried).
 */
export declare const AUTO_FIX_BLOCK_CAUSES: readonly ["dispatch-exhausted", "run-lost", "owner-stopped", "base-merged"];
export type AutoFixBlockCause = (typeof AUTO_FIX_BLOCK_CAUSES)[number];
/** What the caller knows that the workflow does not store. Every member is optional: what is missing is unknown, and unknown never counts as a pass. */
export interface AutoFixFacts {
    /** The original-code result of a check, by check ID (a proposed check's dry-run class, or a project check's baseline). */
    checkOriginal?: Readonly<Record<string, OriginalCodeResult>> | undefined;
    /**
     * The groups of the blocked round that ended UNKNOWN (their plan-derived group IDs), each with that group's OWN result on the original code: `passed`/`failed`/`cannot-run` from the
     * original-code round, `skipped` when the original-code round did not run that group (an AI-navigated group is skipped there), `pending` while the round is requested and not
     * recorded, `not-run` when it was not requested. One overall baseline result must never be mapped onto these: a group is sent back only when it itself passed on the original code.
     * The caller always lists every UNKNOWN group of the round (from the stored round); an empty or absent list means the groups are not known yet.
     */
    e2eUnknownGroups?: Readonly<Record<string, GroupOriginalResult>> | undefined;
    /**
     * Setup and test health (owner decision, Opus re-check M2): the checks (by ID) that failed on the original code too but ALSO have a failing test the already-failing list does not show, one the change added, or failing
     * tests nobody named. The broker sets it from its own evidence pack, and only while the four results (`vx`) are on; absent, every mapping is today's. Such a check is the CODE's fault: it is sent back like any code
     * fault (within the same limits: two send backs, then a person is asked), and is never "fails on the original code" (which asks a person straight away).
     */
    newFailingChecks?: readonly string[] | undefined;
    /**
     * The proposed checks (by ID) the plan said should FAIL on the unchanged code (`expectOnBase: "fail"`: they test the new behaviour). Such a check that fails after the change is the code's: the change does not do what the plan said,
     * so it is sent back like any code fault, and what the dry run saw on the unchanged code (it failed there too, as predicted) is never read as "the original code also fails". Absent: nothing was predicted.
     */
    mustFailBefore?: readonly string[] | undefined;
    /** The blocked run ended RUNTIME_UNAVAILABLE with a provider-outage class. */
    providerOutage?: boolean | undefined;
    /** The runner was busy. */
    runnerBusy?: boolean | undefined;
    /** Setup and test health (SH16): the environment's setup failed inside this task (the saved environment fell back to a fresh setup and that failed too). */
    setupFailedInTask?: boolean | undefined;
    /** Setup and test health (SH16): a command was stopped by a website the project's setup needs that is not allowed. */
    hostBlocked?: boolean | undefined;
    /** Setup and test health (SH16): the build host the environment names (a team build runner) is offline. */
    buildHostOffline?: boolean | undefined;
    /** The owner stopped the checks (a `cancelled` group is then the owner's doing, not an infrastructure fault). */
    ownerCancelled?: boolean | undefined;
    /** DISPATCHEXHAUST: how this block came about when no finished run wrote it. When present it is the whole classification of the block: it can never be read as a fault of the code. */
    blockCause?: AutoFixBlockCause | undefined;
}
/**
 * The money and quota room for one more automatic round. Every member is required, and the policy asks (`inputs-missing`) when one is absent or unreadable: nothing is assumed.
 * The caller (T8) reads them from records, never from the plan version or round: `spend.spentUsd` is the WHOLE task's recorded model spend (`wholeTaskSpendUsd`, planning included),
 * and `baselineRequests` is the number of original-code rounds already requested for the approved plan, counted from the stored baseline record.
 */
export interface AutoFixBudget {
    /** The installation kill switch (`AUTOFIX_ENABLED`, default on). Off: nothing is automatic and the answer is `NONE`. */
    enabled: boolean;
    /** Whole-task spend, the estimate of one more round and the per-task cap (default 15). */
    spend: WorkflowAutoSpend;
    /** Whether the project's day budgets (the E2E model day budget, the per-day call caps) have room for one more round. */
    dayBudgetHasRoom: boolean;
    /** How many original-code (baseline) rounds were already requested for the approved plan. At most one is. */
    baselineRequests: number;
    /** The time now, in ms: the re-runs after a merge of the base are counted per day. Absent: the clock. */
    nowMs?: number;
}
/** At most this many original-code rounds are requested per approved plan. */
export declare const AUTO_FIX_BASELINE_REQUEST_LIMIT = 1;
export type AutoFixDecision = 
/** Not a blocked VERIFY or REVIEW, or automatic fixing is off: nothing for this module to do. */
{
    action: "NONE";
}
/** Send back to coding by the AGENTX actor (`returnWorkflowToImplementationAutomatically`). */
 | {
    action: "SEND_BACK";
    codes: AutoFixCode[];
}
/** Retry the blocked stage once. */
 | {
    action: "RETRY";
    stage: "VERIFY" | "REVIEW";
    codes: AutoFixCode[];
}
/** The fault is unclear and the original-code round was not requested yet: request it (existing route, attempt 1), then decide when its record is in. */
 | {
    action: "REQUEST_BASELINE";
    codes: AutoFixCode[];
}
/** The original-code round was requested and has no record yet: wait for it (its existing deadline). */
 | {
    action: "WAIT_FOR_BASELINE";
    codes: AutoFixCode[];
}
/** Show the ask card: `reason` says why; `codes` are what failed. */
 | {
    action: "ASK";
    reason: AutoFixAskReason;
    codes: AutoFixCode[];
};
/** The checks of the current code that failed against the change (not one that could not run, not one already failing before it). */
export declare function failedCheckIdsOf(workflow: Pick<WorkflowSnapshot, "candidate" | "verification">): string[];
/** The fixed codes and classes of what blocked this workflow, in the order found, from the fields it stores and the caller's facts. The ask card words the same codes. */
export declare function classifyBlockedWorkflow(workflow: WorkflowSnapshot, facts?: AutoFixFacts): ReadonlyArray<{
    class: AutoFixClass;
    code: AutoFixCode;
}>;
/** The class of every code (the signal constructors above are the source; a test drives each code through the real classifier and keeps this table equal to them). A new code is a compile error here until it is placed. */
export declare const AUTO_FIX_CODE_CLASS: Readonly<Record<AutoFixCode, AutoFixClass>>;
/**
 * Setup and test health (SH16, design 4.2): the codes that mean the test ENVIRONMENT, not the code, kept the checks from giving a verdict. When Rovara asks about only these (and nothing a code caused), the ask card
 * is the Fix setup card (`autoFixAskCard`). `fails-on-original-code` is here because its card offers Fix setup and Mark as known failing. Not here: reviews, the pull request, the AI navigation settings, the
 * owner's own stops and the unclear faults, which stay today's ask. Replaces: the generic ask card for environment faults. The decision itself, its limits and its order do not change.
 */
export declare const AUTO_FIX_ENVIRONMENT_CODES: readonly ["deadline-exceeded", "executor-failed", "executor-result-mismatch", "image-missing", "mock-unavailable", "check-runner-failed", "check-not-started", "provider-outage", "runner-busy", "setup-failed-in-task", "host-blocked", "build-host-offline", "runtime-renewed", "runtime-environment-drifted", "runtime-expired", "runtime-unusable", "login-failed", "setup-changed-files", "leftover-processes", "check-broken", "fails-on-original-code"];
export type AutoFixAskCard = "ask" | "fix_setup";
/**
 * Which card an ASK is shown as. Fix setup only when every code is an environment code (a pull request being open does not change that), at least one is, and the ask is for a person's fault, the used retry or a failure on the original code (`SETUP_ASK_REASONS`). A code a person's change caused (class `code`) or anything else keeps the generic ask: "Code failed" wins, and a mixed ask is not renamed.
 */
export declare function autoFixAskCard(ask: {
    reason: AutoFixAskReason;
    codes: readonly AutoFixCode[];
}, stage: "VERIFY" | "REVIEW"): AutoFixAskCard;
/**
 * How many different problems these findings are. A finding that restates another (the same review role, the same words once its lead is taken off, or the same words followed by the reviewer's evidence) is the same
 * problem and counts once: a reviewer that lists "X" and "Not fixed from the last review round: X (evidence)" in one report has found one thing, not two.
 */
export declare function distinctMustFixCount(findings: ReadonlyArray<{
    role: string;
    text: string;
}>): number;
/**
 * The must-fix counts of the review round that just blocked and of the round before it, or undefined when there is no earlier round to compare with (the first review of a task). The earlier round's open blocking
 * findings are what `earlierReview` keeps when new code replaces the reviewed code; the findings of this round are the blocking ones of the reviews of the code the workflow holds now (the owner's accepted ones are not open),
 * with an `on` second review's open findings. Both are counted by `distinctMustFixCount`.
 */
export declare function reviewRoundProgress(workflow: Pick<WorkflowSnapshot, "candidate" | "reviews" | "acceptedFindings" | "earlierReview" | "secondReviewBlock">): {
    previous: number;
    current: number;
} | undefined;
/** Whether the fix round that was just reviewed left the reviews with no fewer must-fix problems than the round before: another round would not help. A first review has no round before it, so never. */
export declare function reviewMadeNoProgress(workflow: Pick<WorkflowSnapshot, "candidate" | "reviews" | "acceptedFindings" | "earlierReview" | "secondReviewBlock">): boolean;
/**
 * What to do about a blocked VERIFY or REVIEW of the current candidate.
 *
 * Order: a fault only a person can fix asks; then code-caused faults send back (alone or mixed with transient ones: the next round re-runs everything); then transient ones retry once;
 * then an unclear E2E fault is settled by each UNKNOWN group's own original-code result (all passed there: the candidate is the cause, send back; any failed, cannot run or was skipped there: ask;
 * not requested: request it; requested: wait), and any other unclear fault asks. Limits (from the workflow's decisions): 2 automatic send backs per approved plan, 1 automatic retry per stage per candidate, 6 automatic
 * actions per task, the decision history, the per-task spend cap and the day budgets; over any of them the answer is an ask that names it.
 */
export declare function autoFixDecision(workflow: WorkflowSnapshot, facts: AutoFixFacts, budget: AutoFixBudget): AutoFixDecision;
