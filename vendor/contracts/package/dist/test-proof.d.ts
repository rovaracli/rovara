import { z } from "zod";
export declare const TEST_PROOF_ARTIFACT = "test-proof.json";
/**
 * proves_change: failed with an assertion on the original code and passes now.
 * could_not_run_on_old: failed to load or compile on the original code (a missing file or symbol), or failed in a way AgentX could not tell.
 * does_not_prove: also passes on the original code (a warning).
 * not_checked: a timeout, a stop or an infrastructure fault, so nothing is known.
 * not_applicable: the check is not a test runner (a linter, a type check): it is neither counted nor warned about.
 */
export declare const TestProofVerdictSchema: z.ZodEnum<{
    proves_change: "proves_change";
    could_not_run_on_old: "could_not_run_on_old";
    does_not_prove: "does_not_prove";
    not_checked: "not_checked";
    not_applicable: "not_applicable";
}>;
export type TestProofVerdict = z.infer<typeof TestProofVerdictSchema>;
/** Fixed codes only: no command output or error text is ever stored here. */
export declare const TestProofReasonSchema: z.ZodEnum<{
    budget: "budget";
    timed_out: "timed_out";
    stopped: "stopped";
    assertion_failed_on_old: "assertion_failed_on_old";
    load_failure_on_old: "load_failure_on_old";
    unrecognized_failure_on_old: "unrecognized_failure_on_old";
    passed_on_old: "passed_on_old";
    test_missing_on_old: "test_missing_on_old";
    infrastructure: "infrastructure";
    not_passed_on_new: "not_passed_on_new";
    not_a_test_check: "not_a_test_check";
}>;
export type TestProofReason = z.infer<typeof TestProofReasonSchema>;
export declare const TestProofItemSchema: z.ZodObject<{
    checkId: z.ZodString;
    label: z.ZodString;
    granularity: z.ZodEnum<{
        check: "check";
        test: "test";
    }>;
    test: z.ZodOptional<z.ZodString>;
    verdict: z.ZodEnum<{
        proves_change: "proves_change";
        could_not_run_on_old: "could_not_run_on_old";
        does_not_prove: "does_not_prove";
        not_checked: "not_checked";
        not_applicable: "not_applicable";
    }>;
    reason: z.ZodEnum<{
        budget: "budget";
        timed_out: "timed_out";
        stopped: "stopped";
        assertion_failed_on_old: "assertion_failed_on_old";
        load_failure_on_old: "load_failure_on_old";
        unrecognized_failure_on_old: "unrecognized_failure_on_old";
        passed_on_old: "passed_on_old";
        test_missing_on_old: "test_missing_on_old";
        infrastructure: "infrastructure";
        not_passed_on_new: "not_passed_on_new";
        not_a_test_check: "not_a_test_check";
    }>;
}, z.core.$strict>;
export type TestProofItem = z.infer<typeof TestProofItemSchema>;
/** The most test ids one check names as "ran before, not now" (the count says the rest). */
export declare const ABSENT_ON_NEW_MAX = 100;
/** Why a check's untouched tests could not be compared with the run on the original code. Fixed codes only. `no_report`: one of the two runs left no report of its own that can be read. `original_run_incomplete`: the run on the original code did not end (timed out, stopped). `original_run_truncated`: it looks cut short (collection errors, a stop-at-first-failure option, far fewer untouched tests than this code's run), so a missing test or a skip count would only be the cut. */
export declare const TestProofNotComparedReasonSchema: z.ZodEnum<{
    no_report: "no_report";
    original_run_incomplete: "original_run_incomplete";
    original_run_truncated: "original_run_truncated";
}>;
export type TestProofNotComparedReason = z.infer<typeof TestProofNotComparedReasonSchema>;
export declare const TestProofWeakeningSchema: z.ZodObject<{
    checkId: z.ZodString;
    skippedBefore: z.ZodNumber;
    skippedAfter: z.ZodNumber;
    absentOnNew: z.ZodArray<z.ZodString>;
    absentOnNewCount: z.ZodNumber;
}, z.core.$strict>;
export type TestProofWeakening = z.infer<typeof TestProofWeakeningSchema>;
/**
 * The version of the proof rules a verification was written under (owner 2026-12-10, Rung 1). A proof stamped with it (2 or more) was measured for the rules that need an independent review of a test Rovara wrote: with no review kept,
 * a requirement such a test carries reads "not checked, review pending", never Proven. A proof with no stamp is from before the rules (a task verified earlier) and keeps the reading it always had.
 */
export declare const PROOF_RULES_VERSION = 2;
/** What the WORKER writes (strict). */
export declare const TestProofWriteSchema: z.ZodObject<{
    scriptedReplies: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        taskMade: z.ZodNumber;
        counted: z.ZodNumber;
        independent: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>>>;
    madeByRovara: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        served: z.ZodNumber;
    }, z.core.$strict>>>>;
    weakening: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        skippedBefore: z.ZodNumber;
        skippedAfter: z.ZodNumber;
        absentOnNew: z.ZodArray<z.ZodString>;
        absentOnNewCount: z.ZodNumber;
    }, z.core.$strict>>>;
    weakeningNotCompared: z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        reason: z.ZodEnum<{
            no_report: "no_report";
            original_run_incomplete: "original_run_incomplete";
            original_run_truncated: "original_run_truncated";
        }>;
    }, z.core.$strict>>>;
    schemaVersion: z.ZodLiteral<1>;
    proofRules: z.ZodOptional<z.ZodNumber>;
    candidateDigest: z.ZodString;
    status: z.ZodEnum<{
        not_checked: "not_checked";
        no_changed_tests: "no_changed_tests";
        checked: "checked";
    }>;
    note: z.ZodEnum<{
        budget: "budget";
        timed_out: "timed_out";
        completed: "completed";
        stopped: "stopped";
        no_changed_tests: "no_changed_tests";
        no_project_checks: "no_project_checks";
        no_passing_checks: "no_passing_checks";
        no_test_checks: "no_test_checks";
        original_code_unavailable: "original_code_unavailable";
    }>;
    changedTests: z.ZodObject<{
        added: z.ZodNumber;
        changed: z.ZodNumber;
        deleted: z.ZodNumber;
    }, z.core.$strict>;
    items: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        label: z.ZodString;
        granularity: z.ZodEnum<{
            check: "check";
            test: "test";
        }>;
        test: z.ZodOptional<z.ZodString>;
        verdict: z.ZodEnum<{
            proves_change: "proves_change";
            could_not_run_on_old: "could_not_run_on_old";
            does_not_prove: "does_not_prove";
            not_checked: "not_checked";
            not_applicable: "not_applicable";
        }>;
        reason: z.ZodEnum<{
            budget: "budget";
            timed_out: "timed_out";
            stopped: "stopped";
            assertion_failed_on_old: "assertion_failed_on_old";
            load_failure_on_old: "load_failure_on_old";
            unrecognized_failure_on_old: "unrecognized_failure_on_old";
            passed_on_old: "passed_on_old";
            test_missing_on_old: "test_missing_on_old";
            infrastructure: "infrastructure";
            not_passed_on_new: "not_passed_on_new";
            not_a_test_check: "not_a_test_check";
        }>;
    }, z.core.$strict>>;
    durationMs: z.ZodNumber;
}, z.core.$strict>;
/** What READERS parse: the same, but a key a newer writer added is dropped, and a weakening part that does not read is dropped alone (the rest of the proof still reads). */
export declare const TestProofSchema: z.ZodObject<{
    scriptedReplies: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        taskMade: z.ZodNumber;
        counted: z.ZodNumber;
        independent: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>>>;
    madeByRovara: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        served: z.ZodNumber;
    }, z.core.$strip>>>>;
    weakening: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        skippedBefore: z.ZodNumber;
        skippedAfter: z.ZodNumber;
        absentOnNew: z.ZodArray<z.ZodString>;
        absentOnNewCount: z.ZodNumber;
    }, z.core.$strip>>>>;
    weakeningNotCompared: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        reason: z.ZodEnum<{
            no_report: "no_report";
            original_run_incomplete: "original_run_incomplete";
            original_run_truncated: "original_run_truncated";
        }>;
    }, z.core.$strip>>>>;
    schemaVersion: z.ZodLiteral<1>;
    proofRules: z.ZodOptional<z.ZodNumber>;
    candidateDigest: z.ZodString;
    status: z.ZodEnum<{
        not_checked: "not_checked";
        no_changed_tests: "no_changed_tests";
        checked: "checked";
    }>;
    note: z.ZodEnum<{
        budget: "budget";
        timed_out: "timed_out";
        completed: "completed";
        stopped: "stopped";
        no_changed_tests: "no_changed_tests";
        no_project_checks: "no_project_checks";
        no_passing_checks: "no_passing_checks";
        no_test_checks: "no_test_checks";
        original_code_unavailable: "original_code_unavailable";
    }>;
    changedTests: z.ZodObject<{
        added: z.ZodNumber;
        changed: z.ZodNumber;
        deleted: z.ZodNumber;
    }, z.core.$strict>;
    items: z.ZodArray<z.ZodObject<{
        checkId: z.ZodString;
        label: z.ZodString;
        granularity: z.ZodEnum<{
            check: "check";
            test: "test";
        }>;
        test: z.ZodOptional<z.ZodString>;
        verdict: z.ZodEnum<{
            proves_change: "proves_change";
            could_not_run_on_old: "could_not_run_on_old";
            does_not_prove: "does_not_prove";
            not_checked: "not_checked";
            not_applicable: "not_applicable";
        }>;
        reason: z.ZodEnum<{
            budget: "budget";
            timed_out: "timed_out";
            stopped: "stopped";
            assertion_failed_on_old: "assertion_failed_on_old";
            load_failure_on_old: "load_failure_on_old";
            unrecognized_failure_on_old: "unrecognized_failure_on_old";
            passed_on_old: "passed_on_old";
            test_missing_on_old: "test_missing_on_old";
            infrastructure: "infrastructure";
            not_passed_on_new: "not_passed_on_new";
            not_a_test_check: "not_a_test_check";
        }>;
    }, z.core.$strict>>;
    durationMs: z.ZodNumber;
}, z.core.$strip>;
export type TestProof = z.infer<typeof TestProofSchema>;
import { type ProofBasis } from "./check-kinds.js";
import type { EvidencePackV2 } from "./evidence.js";
/** Why a draft is held. Fixed codes: nothing a test, a repository or a model wrote is ever stored as a reason. */
export declare const PROOF_HOLD_REASONS: readonly ["proof_failed", "changed_code_not_run", "test_absent_on_new", "flaky_on_change"];
export type ProofHoldReason = (typeof PROOF_HOLD_REASONS)[number];
export declare const ProofHoldReasonSchema: z.ZodEnum<{
    proof_failed: "proof_failed";
    changed_code_not_run: "changed_code_not_run";
    test_absent_on_new: "test_absent_on_new";
    flaky_on_change: "flaky_on_change";
}>;
/** The words for each reason, in the order a person reads them on the task page and the pull request. Never a test's own name. */
export declare const PROOF_HOLD_WORDS: Readonly<Record<ProofHoldReason, string>>;
/** "Held as a draft: the new tests pass on the old code too; no test ran the changed code." Empty for no reasons. */
export declare function proofHoldLine(reasons: readonly ProofHoldReason[]): string;
/**
 * Where the scripted replies a proving test ran against came from. DEC 192a removes the draft hold for every origin;
 * origins still qualify the proof as scripted. Whether the real model confirms a proof is a separate rule.
 */
export declare const REPLY_ORIGINS: readonly ["before_task", "independent_agent", "coding_agent", "failure_pack", "unknown"];
export type ReplyOrigin = (typeof REPLY_ORIGINS)[number];
/** The labels the pull request shows for each origin. Scripted replies are never "Real". */
export declare const REPLY_ORIGIN_WORDS: Readonly<Record<ReplyOrigin, string>>;
/** What the hold rule reads about one change. Everything is optional: what is unknown never holds. */
export interface ProofHoldFacts {
    /** The same-task before-run (`test-proof.json`), already checked to be for the current candidate. */
    proof?: TestProof | undefined;
    /** Each check's kind id, by check id: only a registered kind that counts toward the proof counts (check-kinds.ts `countsTowardProof`). A check with no entry here is a test check by construction. */
    checkKinds?: Readonly<Record<string, string>> | undefined;
    /** The checks whose proof rests on scripted AI replies, with where the replies came from. Absent for a check that ran against anything else. */
    scriptedReplies?: Readonly<Record<string, string>> | undefined;
    /** Changed source lines and how many of them a run executed (coverage). Unknown when no coverage report exists. */
    changedLines?: {
        changed: number;
        covered: number;
    } | undefined;
    /** Tests that ran on the old code and are absent on the new (TE-B3's `absentOnNew`). Names are counted, never printed. */
    absentOnNew?: readonly string[] | undefined;
    /** Tests that are flaky on the change but passed on the base (TE-C6's rerun; not live until that lane lands). */
    flakyOnChange?: readonly string[] | undefined;
}
/** `off`: the gate is off, nothing is said. `warn`: say it, never hold (Lightweight). `hold`: hold the draft (Balanced, Careful). */
export type ProofHoldMode = "off" | "warn" | "hold";
/** O43: the window the hold rate is judged on, and the share above which the hold relaxes to a warning. */
export declare const PROOF_HOLD_WINDOW = 20;
export declare const PROOF_HOLD_RELAX_ABOVE = 0.1;
/** How many of a project's recent pull requests were held, out of how many were judged (at most `PROOF_HOLD_WINDOW`). */
export interface ProofHoldHistory {
    held: number;
    total: number;
}
/** Whether more than 10% of the project's last 20 pull requests were held. A project with fewer than 20 is judged against the whole window, so two early holds do not switch the rule off. Garbage history never relaxes. */
export declare function proofHoldRelaxes(recent: ProofHoldHistory | undefined): boolean;
export interface ProofHoldDecision {
    /** The draft stays a draft. */
    holds: boolean;
    /** The rule would hold but only says so (the preset is `warn`, or the hold relaxed). */
    warns: boolean;
    /** The rule's own verdict before the mode and the relaxation: what the hold history counts. */
    wouldHold: boolean;
    /** The hold turned into a warning because more than 10% of the project's recent pull requests were held. */
    relaxed: boolean;
    reasons: ProofHoldReason[];
    /** Proving tests for the hold rule: an assertion failure on the old code, from a check that counts, regardless of reply origin. */
    provenCount: number;
    /** Tests that could not load on the old code (for the pack's proof section). */
    loadFailureOnOld: number;
    /** Set when a counted proof rests on scripted AI replies: the label is "proven with scripted AI replies", never "Real". */
    proofBasis?: ProofBasis | undefined;
    /** The verdicts the decision read, as the pack's proof section lists them. */
    verdicts: Array<{
        checkId: string;
        testId?: string;
        verdict: TestProofVerdict;
        reason: TestProofReason;
    }>;
}
/**
 * The ready rule: whether the draft is held. Pure. `mode` is the preset's (`off` when the gate is off); `recent` is the project's hold history, which relaxes `hold` to a warning above 10% (O43).
 * Hold reasons are `proof_failed` (every counted test also passes on the old code), `changed_code_not_run` (coverage says no test ran any changed line), `test_absent_on_new` and `flaky_on_change`.
 * Scripted reply origins never hold a draft (DEC 192a). Replaces: the proof being informational only (the file header's old words).
 */
export declare function proofHolds(input: {
    facts: ProofHoldFacts;
    mode: ProofHoldMode;
    recent?: ProofHoldHistory | undefined;
}): ProofHoldDecision;
/** The part of a check (of a v1 pack, `checkId`, or a v2 pack, `id`) the hold rule reads. */
export interface ProofHoldCheck {
    id?: string | undefined;
    checkId?: string | undefined;
    kind?: string | undefined;
    coverage?: {
        linesChanged: number;
        linesCovered: number;
    } | undefined;
    proofBasis?: string | undefined;
}
/**
 * The hold rule's facts from what the broker already has: the same-task before-run, the pack's checks (v1 or v2) and the v2 weakening list. Changed lines are summed over the checks that carry a coverage report; with none
 * the answer is "unknown" and never holds. A check whose proof rests on scripted AI replies gets the origin `replyOrigins` names for it, and `unknown` when nothing names one: the reply set that records where replies
 * came from is optional. Every origin counts for the hold rule, while the scripted basis remains visible (DEC 192a).
 */
export declare function proofHoldFactsOf(input: {
    proof?: TestProof | undefined;
    checks?: readonly ProofHoldCheck[] | undefined;
    absentOnNew?: readonly string[] | undefined;
    flakyOnChange?: readonly string[] | undefined;
    replyOrigins?: Readonly<Record<string, string>> | undefined;
}): ProofHoldFacts;
/** Who pressed "mark ready anyway", when, and why (the reason stays optional, O59). The pack's `proof.override`. */
export interface ProofOverride {
    actorId: string;
    at: string;
    reason?: string | undefined;
}
/** The v2 pack's proof section for a decision: the verdicts, the counts, whether the draft was held, and the override. For the pack writer (TE-A2b); nothing here stores anything. */
export declare function proofSectionOf(decision: ProofHoldDecision, override?: ProofOverride): NonNullable<EvidencePackV2["proof"]>;
