import { z } from "zod";
import { type VendorFamily } from "./vendor-family.js";
import { type PromptChangeKind } from "./prompt-change.js";
import { type LedgerVerdictReason } from "./proof-ledger.js";
/** The worker feature that takes `promptChecks` in a CHECKS run. */
export declare const PROMPT_CHECKS_FEATURE: "task.promptChecks.v1";
/** The artifact a CHECKS run saves: the per-case results, bound to the candidate digest and the checks digest. */
export declare const PROMPT_CHECKS_ARTIFACT: "prompt-checks.json";
export declare const PROMPT_CHECKS_ARTIFACT_MAX_BYTES: number;
/** Where the approved inputs are committed in the task's own pull request (owner decision 12-13, item 4): the starter golden file the next task finds as "the project's own cases". */
export declare const PROMPT_CASES_FILE: "rovara/prompt-cases.jsonl";
/** Where the worker puts the frozen cases for the runner, and where the runner writes what it printed. Both are inside the sealed checkout. */
export declare const PROMPT_CASES_PACK_PATH: ".rovara/prompt-cases.json";
export declare const PROMPT_ANSWERS_PATH: ".rovara/prompt-answers.json";
/** The defaults (owner decision 12-13, item 7): 8 inputs, 3 runs a side, $4 of the project's own AI calls, $0.50 of judge, 10 minutes, on for every project. */
export declare const PROMPT_CHECK_LIMITS: Readonly<{
    readonly cases: 8;
    readonly rules: 5;
    readonly runs: 3;
    readonly minGuards: 2;
    readonly callsPerRun: 10;
    readonly appCalls: 400;
    readonly appCostMicros: 4000000;
    readonly judgeCostMicros: 500000;
    readonly stageMs: number;
    readonly inputChars: 2000;
    readonly answerChars: 8000;
    readonly shownChars: 300;
    readonly reasonChars: 200;
    readonly rubricChars: 300;
    readonly exactChars: 120;
    readonly regexChars: 120;
}>;
export declare const PROMPT_RUNS: 3;
export declare const isSafeRegexSource: (pattern: string) => boolean;
export declare const PROMPT_EXACT_RULE_KINDS: readonly ["contains", "not_contains", "regex", "json_valid", "max_chars"];
export declare const PROMPT_RULE_KINDS: readonly ["rubric", "contains", "not_contains", "regex", "json_valid", "max_chars"];
export type PromptRuleKind = (typeof PROMPT_RULE_KINDS)[number];
/** One pass rule. `rubric` is read by the judge; the others are exact and evaluated in code on every answer (no model, no cost). */
export declare const PromptRuleSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"rubric">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"contains">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"not_contains">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"regex">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"json_valid">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"max_chars">;
    max: z.ZodNumber;
}, z.core.$strict>], "kind">;
export type PromptRule = z.infer<typeof PromptRuleSchema>;
export declare const PROMPT_CHECK_ROLES: readonly ["proves", "guards"];
export type PromptCheckRole = (typeof PROMPT_CHECK_ROLES)[number];
export declare const PROMPT_CHECK_SOURCES: readonly ["drafted", "project_eval", "golden_file"];
export type PromptCheckSource = (typeof PROMPT_CHECK_SOURCES)[number];
/** A case's id in a plan: `ai1`, `ai2`... (at most eight). */
export declare const PROMPT_CHECK_ID: RegExp;
/** One input of the customer's AI feature, the rules an answer must pass, and the requirements it speaks to. */
export declare const PromptCheckSchema: z.ZodObject<{
    id: z.ZodString;
    proves: z.ZodArray<z.ZodString>;
    role: z.ZodEnum<{
        proves: "proves";
        guards: "guards";
    }>;
    input: z.ZodString;
    source: z.ZodEnum<{
        drafted: "drafted";
        project_eval: "project_eval";
        golden_file: "golden_file";
    }>;
    sourceRef: z.ZodOptional<z.ZodString>;
    rules: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"rubric">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"contains">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"not_contains">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"regex">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"json_valid">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"max_chars">;
        max: z.ZodNumber;
    }, z.core.$strict>], "kind">>;
}, z.core.$strict>;
export type PromptCheck = z.infer<typeof PromptCheckSchema>;
/**
 * The runner: one small command of the project that takes the frozen cases and makes the app answer them. An argv (no shell), run in `cwd` inside the sealed checkout. It reads `ROVARA_EVAL_IDS` (the case ids to run, comma separated),
 * `ROVARA_EVAL_RUNS` (how many times each) and the cases from `PROMPT_CASES_PACK_PATH`, calls the app once per case per run, and writes `PROMPT_ANSWERS_PATH` (what the app printed, and how many model calls each run made). `file`
 * is the runner's own file when the task adds one: it is read from the change and put on the base checkout too, so the same runner runs on both sides.
 */
export declare const PromptRunnerSchema: z.ZodObject<{
    command: z.ZodArray<z.ZodString>;
    cwd: z.ZodOptional<z.ZodString>;
    file: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PromptRunner = z.infer<typeof PromptRunnerSchema>;
/** The plan's `promptChecks`. At most eight cases, each id once; a project that has guards gets at least `minGuards` (the plan-quality rule asks, the schema only bounds). */
export declare const PromptChecksSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    proves: z.ZodArray<z.ZodString>;
    role: z.ZodEnum<{
        proves: "proves";
        guards: "guards";
    }>;
    input: z.ZodString;
    source: z.ZodEnum<{
        drafted: "drafted";
        project_eval: "project_eval";
        golden_file: "golden_file";
    }>;
    sourceRef: z.ZodOptional<z.ZodString>;
    rules: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"rubric">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"contains">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"not_contains">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"regex">;
        text: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"json_valid">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"max_chars">;
        max: z.ZodNumber;
    }, z.core.$strict>], "kind">>;
}, z.core.$strict>>;
/** Whether a case is a proving one. */
export declare const isProvesCase: (check: Pick<PromptCheck, "role">) => boolean;
/**
 * The canonical text of the golden file the task's own pull request adds: a header line with the runner, then one JSON line per approved case. The plan names it in `filesChanged`; the build agent is given exactly this text, and the
 * worker compares what the change really holds with it (`promptCasesFileState`). The next task finds these as "the project's own cases".
 */
export declare function promptCasesFileOf(checks: readonly PromptCheck[], runner: PromptRunner | undefined): string;
export type PromptCasesFileState = "committed" | "missing" | "different";
/** Whether the change's copy of the golden file is the approved one (`committed`), absent (`missing`), or something else (`different`): a note on the evidence, never a block. */
export declare function promptCasesFileState(text: string | undefined, checks: readonly PromptCheck[], runner: PromptRunner | undefined): PromptCasesFileState;
/** What a golden file of an earlier task holds: its runner and its cases, or undefined when it is not one (never a throw). Used by the unplanned-change path to find the project's own guard cases. */
export declare function readPromptCasesFile(text: string): {
    runner: PromptRunner | undefined;
    cases: PromptCheck[];
} | undefined;
/** The result of one rule on one answer. `undefined` for a rubric rule that no judge verdict was given for. */
export declare function exactRuleHolds(rule: PromptRule, answer: string): boolean | undefined;
export declare const hasRubricRule: (check: Pick<PromptCheck, "rules">) => boolean;
/**
 * Whether an answer passes a case: every rule holds. `judged` gives the judge's verdict for the answer's rubric rules in the order the rubric rules appear (a missing or short list reads as "not judged": the answer has no verdict).
 * Returns undefined when a rubric rule has no verdict, so "could not judge" is never read as a pass or a fail.
 */
export declare function answerPasses(rules: readonly PromptRule[], answer: string, judged: readonly boolean[] | undefined): {
    passed: boolean;
    perRule: boolean[];
} | undefined;
export declare const PROMPT_CASE_OUTCOMES: readonly ["changed", "already_true", "unsteady_before", "unsteady_after", "failed", "held", "fixed", "broke", "already_failing"];
export type PromptCaseOutcome = (typeof PROMPT_CASE_OUTCOMES)[number];
/** Why a case was not compared: fixed codes, never an app's or a judge's own words. */
export declare const PROMPT_NOT_COMPARED: readonly ["input_not_sent", "changed_prompt_not_used", "app_did_not_answer", "too_many_calls", "judge_unreadable", "base_not_run", "stopped", "edited_by_change", "answer_unreadable"];
export type PromptNotCompared = (typeof PROMPT_NOT_COMPARED)[number];
/**
 * The outcome of one case from how many of its runs passed on each side. With 3 runs: new 3 of 3 and old 0 or 1: changed (a guard: fixed); both 3: already true before (a guard: held); old 2, new 3: unsteady before (a guard: held);
 * new 2: unsteady after (shown, never a failure for a guard); new 0 or 1 with old 2 or 3: failed (a guard: broke); new 0 or 1 with old 0 or 1: failed (a guard: already failing before, not this change).
 */
export declare function promptCaseOutcomeOf(role: PromptCheckRole, oldPasses: number, newPasses: number, runs?: number): PromptCaseOutcome;
export declare const PROMPT_CASE_OUTCOME_WORDS: Readonly<Record<PromptCaseOutcome, string>>;
export declare const PROMPT_NOT_COMPARED_WORDS: Readonly<Record<PromptNotCompared, string>>;
export declare const PROMPT_NOT_RUN_REASONS: readonly ["no_ai_key", "budget_not_held", "provider_unavailable", "app_did_not_start", "runner_missing", "runner_wrote_nothing", "judge_unavailable", "stopped", "timed_out", "not_connected", "model_not_known", "checks_failed", "not_the_approved_checks", "no_fresh_sandbox", "passes_used", "no_install_recipe"];
export type PromptNotRunReason = (typeof PROMPT_NOT_RUN_REASONS)[number];
export declare const PROMPT_NOT_RUN_WORDS: Readonly<Record<PromptNotRunReason, string>>;
/** The reasons that offer an "Add a key" action beside Retry. */
export declare const PROMPT_NOT_RUN_NEEDS_KEY: ReadonlySet<PromptNotRunReason>;
/** One answer of the app, kept private (behind sign-in): the text the helper saw, its verdict and the judge's reason per rule. Public text never carries any of it. */
export declare const PromptAnswerSchema: z.ZodObject<{
    text: z.ZodString;
    printed: z.ZodOptional<z.ZodString>;
    passed: z.ZodBoolean;
    rules: z.ZodArray<z.ZodBoolean>;
    reasons: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type PromptAnswer = z.infer<typeof PromptAnswerSchema>;
export declare const PromptSideSchema: z.ZodObject<{
    runs: z.ZodNumber;
    passes: z.ZodNumber;
    answers: z.ZodArray<z.ZodObject<{
        text: z.ZodString;
        printed: z.ZodOptional<z.ZodString>;
        passed: z.ZodBoolean;
        rules: z.ZodArray<z.ZodBoolean>;
        reasons: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PromptSide = z.infer<typeof PromptSideSchema>;
export declare const PromptCaseResultSchema: z.ZodObject<{
    id: z.ZodString;
    role: z.ZodEnum<{
        proves: "proves";
        guards: "guards";
    }>;
    proves: z.ZodArray<z.ZodString>;
    source: z.ZodEnum<{
        drafted: "drafted";
        project_eval: "project_eval";
        golden_file: "golden_file";
    }>;
    changedCalls: z.ZodOptional<z.ZodNumber>;
    old: z.ZodOptional<z.ZodObject<{
        runs: z.ZodNumber;
        passes: z.ZodNumber;
        answers: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            printed: z.ZodOptional<z.ZodString>;
            passed: z.ZodBoolean;
            rules: z.ZodArray<z.ZodBoolean>;
            reasons: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    new: z.ZodOptional<z.ZodObject<{
        runs: z.ZodNumber;
        passes: z.ZodNumber;
        answers: z.ZodArray<z.ZodObject<{
            text: z.ZodString;
            printed: z.ZodOptional<z.ZodString>;
            passed: z.ZodBoolean;
            rules: z.ZodArray<z.ZodBoolean>;
            reasons: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    outcome: z.ZodOptional<z.ZodEnum<{
        fixed: "fixed";
        failed: "failed";
        changed: "changed";
        held: "held";
        already_failing: "already_failing";
        broke: "broke";
        already_true: "already_true";
        unsteady_before: "unsteady_before";
        unsteady_after: "unsteady_after";
    }>>;
    notCompared: z.ZodOptional<z.ZodEnum<{
        stopped: "stopped";
        base_not_run: "base_not_run";
        input_not_sent: "input_not_sent";
        changed_prompt_not_used: "changed_prompt_not_used";
        app_did_not_answer: "app_did_not_answer";
        too_many_calls: "too_many_calls";
        judge_unreadable: "judge_unreadable";
        edited_by_change: "edited_by_change";
        answer_unreadable: "answer_unreadable";
    }>>;
}, z.core.$strict>;
export type PromptCaseResult = z.infer<typeof PromptCaseResultSchema>;
export declare const PromptJudgeSchema: z.ZodObject<{
    model: z.ZodString;
    family: z.ZodOptional<z.ZodEnum<{
        amazon: "amazon";
        anthropic: "anthropic";
        openai: "openai";
        google: "google";
        meta: "meta";
        mistral: "mistral";
        deepseek: "deepseek";
        cohere: "cohere";
        xai: "xai";
    }>>;
    appFamily: z.ZodOptional<z.ZodEnum<{
        amazon: "amazon";
        anthropic: "anthropic";
        openai: "openai";
        google: "google";
        meta: "meta";
        mistral: "mistral";
        deepseek: "deepseek";
        cohere: "cohere";
        xai: "xai";
    }>>;
    sameFamily: z.ZodBoolean;
}, z.core.$strict>;
export type PromptJudge = z.infer<typeof PromptJudgeSchema>;
/** What changed in the model call (the static detector's kinds on the real diff). */
export declare const PROMPT_CHANGE_WORDS: Readonly<Record<PromptChangeKind, string>>;
export declare const PromptChecksArtifactSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    candidateDigest: z.ZodString;
    checksDigest: z.ZodOptional<z.ZodString>;
    pass: z.ZodUnion<readonly [z.ZodLiteral<1>, z.ZodLiteral<2>]>;
    outcome: z.ZodEnum<{
        not_run: "not_run";
        done: "done";
        unplanned: "unplanned";
    }>;
    notRunReason: z.ZodOptional<z.ZodEnum<{
        not_connected: "not_connected";
        timed_out: "timed_out";
        app_did_not_start: "app_did_not_start";
        checks_failed: "checks_failed";
        stopped: "stopped";
        no_ai_key: "no_ai_key";
        budget_not_held: "budget_not_held";
        provider_unavailable: "provider_unavailable";
        runner_missing: "runner_missing";
        runner_wrote_nothing: "runner_wrote_nothing";
        judge_unavailable: "judge_unavailable";
        model_not_known: "model_not_known";
        not_the_approved_checks: "not_the_approved_checks";
        no_fresh_sandbox: "no_fresh_sandbox";
        passes_used: "passes_used";
        no_install_recipe: "no_install_recipe";
    }>>;
    judge: z.ZodOptional<z.ZodObject<{
        model: z.ZodString;
        family: z.ZodOptional<z.ZodEnum<{
            amazon: "amazon";
            anthropic: "anthropic";
            openai: "openai";
            google: "google";
            meta: "meta";
            mistral: "mistral";
            deepseek: "deepseek";
            cohere: "cohere";
            xai: "xai";
        }>>;
        appFamily: z.ZodOptional<z.ZodEnum<{
            amazon: "amazon";
            anthropic: "anthropic";
            openai: "openai";
            google: "google";
            meta: "meta";
            mistral: "mistral";
            deepseek: "deepseek";
            cohere: "cohere";
            xai: "xai";
        }>>;
        sameFamily: z.ZodBoolean;
    }, z.core.$strict>>;
    cases: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        role: z.ZodEnum<{
            proves: "proves";
            guards: "guards";
        }>;
        proves: z.ZodArray<z.ZodString>;
        source: z.ZodEnum<{
            drafted: "drafted";
            project_eval: "project_eval";
            golden_file: "golden_file";
        }>;
        changedCalls: z.ZodOptional<z.ZodNumber>;
        old: z.ZodOptional<z.ZodObject<{
            runs: z.ZodNumber;
            passes: z.ZodNumber;
            answers: z.ZodArray<z.ZodObject<{
                text: z.ZodString;
                printed: z.ZodOptional<z.ZodString>;
                passed: z.ZodBoolean;
                rules: z.ZodArray<z.ZodBoolean>;
                reasons: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        new: z.ZodOptional<z.ZodObject<{
            runs: z.ZodNumber;
            passes: z.ZodNumber;
            answers: z.ZodArray<z.ZodObject<{
                text: z.ZodString;
                printed: z.ZodOptional<z.ZodString>;
                passed: z.ZodBoolean;
                rules: z.ZodArray<z.ZodBoolean>;
                reasons: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        outcome: z.ZodOptional<z.ZodEnum<{
            fixed: "fixed";
            failed: "failed";
            changed: "changed";
            held: "held";
            already_failing: "already_failing";
            broke: "broke";
            already_true: "already_true";
            unsteady_before: "unsteady_before";
            unsteady_after: "unsteady_after";
        }>>;
        notCompared: z.ZodOptional<z.ZodEnum<{
            stopped: "stopped";
            base_not_run: "base_not_run";
            input_not_sent: "input_not_sent";
            changed_prompt_not_used: "changed_prompt_not_used";
            app_did_not_answer: "app_did_not_answer";
            too_many_calls: "too_many_calls";
            judge_unreadable: "judge_unreadable";
            edited_by_change: "edited_by_change";
            answer_unreadable: "answer_unreadable";
        }>>;
    }, z.core.$strict>>;
    changes: z.ZodOptional<z.ZodArray<z.ZodEnum<{
        provider: "provider";
        model_endpoint: "model_endpoint";
        prompt_file: "prompt_file";
        prompt_text: "prompt_text";
        system_prompt: "system_prompt";
        model_name: "model_name";
        model_setting: "model_setting";
        tool_schema: "tool_schema";
        retrieval: "retrieval";
        context_assembly: "context_assembly";
        output_parsing: "output_parsing";
    }>>>;
    goldenFile: z.ZodOptional<z.ZodEnum<{
        missing: "missing";
        committed: "committed";
        different: "different";
    }>>;
    unplanned: z.ZodOptional<z.ZodEnum<{
        not_checked: "not_checked";
        guards_run: "guards_run";
        no_guards: "no_guards";
    }>>;
    usage: z.ZodObject<{
        calls: z.ZodNumber;
        costMicros: z.ZodOptional<z.ZodNumber>;
        judgeCalls: z.ZodOptional<z.ZodNumber>;
        judgeCostMicros: z.ZodOptional<z.ZodNumber>;
        judgeMeteredBy: z.ZodOptional<z.ZodEnum<{
            calls: "calls";
            dollars: "dollars";
        }>>;
        judgeCapReached: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
    runsOn: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PromptChecksArtifact = z.infer<typeof PromptChecksArtifactSchema>;
/** A strict read of an artifact the worker saved; undefined when it does not read (never a throw). */
export declare function readPromptChecksArtifact(value: unknown): PromptChecksArtifact | undefined;
/** The family of a model name, or undefined when it cannot be told. */
export declare function modelFamilyOf(model: string | undefined): VendorFamily | undefined;
/** The note shown beside a judge that shares the app's family. Fixed words; the verdict does not depend on it. */
export declare const PROMPT_SAME_FAMILY_NOTE = "judged by the same vendor family as your app's model";
export declare const promptJudgeLine: (judge: Pick<PromptJudge, "model" | "sameFamily">) => string;
export declare const PROMPT_PROOF_RESULTS: readonly ["proven", "checked_not_proven", "failed", "could_not_check"];
export type PromptProofResult = (typeof PROMPT_PROOF_RESULTS)[number];
export declare const PROMPT_PROOF_REASONS: readonly ["changed_as_required", "candidate_failed", "already_true_before", "unsteady_before", "unsteady_after", "changed_prompt_not_used", "guard_broke", "not_compared", "not_run", "not_the_approved_checks"];
/** A run that could not happen says why in the run's own fixed reason (no key, the provider down, ...), so the note beside a proven requirement is the real one. */
export type PromptProofReason = (typeof PROMPT_PROOF_REASONS)[number] | PromptNotRunReason | LedgerVerdictReason;
/** The fixed sentences, in the same register as the page-check ones. */
export declare const PROMPT_PROOF_WORDS: Readonly<Record<PromptProofReason, string>>;
/** What a proof row's evidence label says for each reason: short, fixed. */
export declare const PROMPT_PROVEN_LABEL = "Proven: old and new prompt run on the same inputs; old failed, new passed";
export interface PromptCheckClaim {
    claimId: string;
    text: string;
}
export interface PromptCheckProofInput {
    /** The approved plan's checks. */
    checks: readonly PromptCheck[];
    claims: readonly {
        claimId: string;
    }[];
    /** The run's artifact, or undefined when none was saved ("could not check"). */
    artifact: PromptChecksArtifact | undefined;
    /** The digest of the approved plan's checks; the artifact answers them only when equal. */
    checksDigest: string | undefined;
}
export interface PromptCheckProofVerdict {
    claimId: string;
    result: PromptProofResult;
    reason: PromptProofReason;
    caseIds: string[];
}
/** One verdict per requirement that a `proves` case is linked to, in the order of `claims`. A requirement no prompt check is linked to has no verdict here (another kind of evidence carries it). */
export declare function promptCheckProofOf(input: PromptCheckProofInput): PromptCheckProofVerdict[];
/** A guard case that broke: its own red row under the checks, and the one fix request's subject. */
export declare const brokenGuardIds: (artifact: PromptChecksArtifact | undefined) => string[];
/** The cases that ask for the one fix round: a failed `proves` case, or a guard that broke. */
export declare const promptFixCaseIds: (artifact: PromptChecksArtifact | undefined) => string[];
export interface PromptCheckCounts {
    inputs: number;
    changed: number;
    held: number;
    fixed: number;
    broke: number;
    failed: number;
    unsteady: number;
    notCompared: number;
}
export declare function promptCheckCountsOf(artifact: PromptChecksArtifact): PromptCheckCounts;
/** One line for a one-line surface (Slack, Linear, the GitHub check): from the same artifact. Never an input, an answer or a reason. */
export declare function promptCheckLineOf(artifact: PromptChecksArtifact | undefined): string | undefined;
/** The judge's call cap when its calls cannot be priced: two blind calls per case (old, new), each with its one retry. */
export declare const PROMPT_JUDGE_CALLS_MAX: number;
/** How the judge's spend was held, in fixed words: nothing when it was held in dollars and never reached its cap. */
export declare function promptJudgeMeterLines(artifact: Pick<PromptChecksArtifact, "usage">): string[];
/** The "AI behaviour checks" lines of the pull request's checks drawer, or none when the run said nothing (no artifact, or a detector that found nothing). */
export declare function promptCheckSectionLines(artifact: PromptChecksArtifact | undefined): string[];
