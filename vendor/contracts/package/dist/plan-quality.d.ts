import { z } from "zod";
import { E2E_DISPLAY_ASSERTION_KINDS } from "./e2e-view-node.js";
/**
 * Plan quality findings: what the broker's plan self-check says is wrong, or missing, in a coding plan that parsed.
 * A finding is fixed codes and IDs only; both of its sentences are built here from fixed text and those IDs, so model
 * text (a label, a command, an expected value) can never reach Slack or the next planner prompt through a finding.
 */
export declare const PLAN_QUALITY_CODES: readonly ["mock-missing-for-target", "real-component-mocked", "agent-budget-exceeded", "hidden-assertion-missing", "checks-waived", "claim-not-covered", "claim-static-only", "claim-one-off-only", "e2e-kind-unavailable", "e2e-target-unavailable", "check-command-lint", "check-broken-on-base", "check-base-mismatch", "scenario-base-mismatch", "permission-server-claim-missing", "page-check-missing", "page-check-not-naming", "page-measure-invalid", "role-contrast-mismatch", "prompt-check-missing", "test-needs-new-files", "sign-up-setup-missing", "sign-up-setup-invalid", "claim-names-path", "keep-claim-expects-fail", "process-claim-test-linked", "plan-too-big", "proves-tests-missing", "implementation-claim-test-linked", "structure-claim-test-linked", "requirement-kind-mismatch", "run-inclusion-claim-mismapped", "placement-claim-mismapped"];
export type PlanQualityCode = (typeof PLAN_QUALITY_CODES)[number];
/** The forms of command `check-command-lint` knows. */
export declare const PLAN_QUALITY_LINTS: readonly ["reads-code-text", "text-by-script", "grep-files-without-match-count", "grep-files-without-match", "grep-count-absence", "grep-absence", "grep-invert-match", "grep-count", "wc-line-count", "git-worktree-state", "base-sha-literal", "script-escaped-quote", "script-split-argument", "exit-ignores-match", "quoted-literal", "unverified-runner"];
export type PlanQualityLint = (typeof PLAN_QUALITY_LINTS)[number];
/** Why a target cannot run application scenarios, as the planning context names it (anything else reads as `runtime-unavailable`). */
export declare const PLAN_QUALITY_TARGET_REASONS: readonly ["runtime-unavailable", "no-launch-recipe", "needs-project-contract", "runtime-not-ready", "no-source-identity", "no-account-definition", "not-offered", "no-browser-runner"];
export type PlanQualityTargetReason = (typeof PLAN_QUALITY_TARGET_REASONS)[number];
export declare const PlanQualityFindingSchema: z.ZodObject<{
    code: z.ZodEnum<{
        "mock-missing-for-target": "mock-missing-for-target";
        "real-component-mocked": "real-component-mocked";
        "agent-budget-exceeded": "agent-budget-exceeded";
        "hidden-assertion-missing": "hidden-assertion-missing";
        "checks-waived": "checks-waived";
        "claim-not-covered": "claim-not-covered";
        "claim-static-only": "claim-static-only";
        "claim-one-off-only": "claim-one-off-only";
        "e2e-kind-unavailable": "e2e-kind-unavailable";
        "e2e-target-unavailable": "e2e-target-unavailable";
        "check-command-lint": "check-command-lint";
        "check-broken-on-base": "check-broken-on-base";
        "check-base-mismatch": "check-base-mismatch";
        "scenario-base-mismatch": "scenario-base-mismatch";
        "permission-server-claim-missing": "permission-server-claim-missing";
        "page-check-missing": "page-check-missing";
        "page-check-not-naming": "page-check-not-naming";
        "page-measure-invalid": "page-measure-invalid";
        "role-contrast-mismatch": "role-contrast-mismatch";
        "prompt-check-missing": "prompt-check-missing";
        "test-needs-new-files": "test-needs-new-files";
        "sign-up-setup-missing": "sign-up-setup-missing";
        "sign-up-setup-invalid": "sign-up-setup-invalid";
        "claim-names-path": "claim-names-path";
        "keep-claim-expects-fail": "keep-claim-expects-fail";
        "process-claim-test-linked": "process-claim-test-linked";
        "plan-too-big": "plan-too-big";
        "proves-tests-missing": "proves-tests-missing";
        "implementation-claim-test-linked": "implementation-claim-test-linked";
        "structure-claim-test-linked": "structure-claim-test-linked";
        "requirement-kind-mismatch": "requirement-kind-mismatch";
        "run-inclusion-claim-mismapped": "run-inclusion-claim-mismapped";
        "placement-claim-mismapped": "placement-claim-mismapped";
    }>;
    revisable: z.ZodBoolean;
    scenarioIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    targetIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    claimIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    checkIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    fixtureIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    kinds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    lint: z.ZodOptional<z.ZodEnum<{
        "reads-code-text": "reads-code-text";
        "text-by-script": "text-by-script";
        "grep-files-without-match-count": "grep-files-without-match-count";
        "grep-files-without-match": "grep-files-without-match";
        "grep-count-absence": "grep-count-absence";
        "grep-absence": "grep-absence";
        "grep-invert-match": "grep-invert-match";
        "grep-count": "grep-count";
        "wc-line-count": "wc-line-count";
        "git-worktree-state": "git-worktree-state";
        "base-sha-literal": "base-sha-literal";
        "script-escaped-quote": "script-escaped-quote";
        "script-split-argument": "script-split-argument";
        "exit-ignores-match": "exit-ignores-match";
        "quoted-literal": "quoted-literal";
        "unverified-runner": "unverified-runner";
    }>>;
    limit: z.ZodOptional<z.ZodNumber>;
    count: z.ZodOptional<z.ZodNumber>;
    targetReason: z.ZodOptional<z.ZodEnum<{
        "needs-project-contract": "needs-project-contract";
        "runtime-unavailable": "runtime-unavailable";
        "no-launch-recipe": "no-launch-recipe";
        "runtime-not-ready": "runtime-not-ready";
        "no-source-identity": "no-source-identity";
        "no-account-definition": "no-account-definition";
        "not-offered": "not-offered";
        "no-browser-runner": "no-browser-runner";
    }>>;
    steps: z.ZodOptional<z.ZodArray<z.ZodObject<{
        scenarioId: z.ZodString;
        assertionKind: z.ZodEnum<{
            file: "file";
            text: "text";
            json: "json";
            state: "state";
            visible: "visible";
            csv: "csv";
            "http-status": "http-status";
        }>;
        stepIndex: z.ZodOptional<z.ZodNumber>;
        expected: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    ownerSentence: z.ZodString;
    plannerLine: z.ZodString;
}, z.core.$strict>;
export type PlanQualityFinding = z.infer<typeof PlanQualityFindingSchema>;
export type PlanQualityFindingInput = {
    code: PlanQualityCode;
    scenarioIds?: readonly string[];
    targetIds?: readonly string[];
    claimIds?: readonly string[];
    checkIds?: readonly string[];
    fixtureIds?: readonly string[];
    kinds?: readonly string[];
    lint?: PlanQualityLint;
    limit?: number;
    count?: number;
    targetReason?: PlanQualityTargetReason;
    /** `check-base-mismatch` only, and only in the planner's line (never stored as a member): what each check gave on the unchanged code, so the planner can tell which of its two statements is wrong. */
    observed?: Readonly<Record<string, "passed" | "failed">>;
    /** `page-check-missing` only, and only in the planner's line (never stored as a member): the app's pages, when the requirements name none. */
    pages?: readonly string[];
    /** `page-check-missing` only, and only in the planner's line: the planner was asked for measure checks too, so a requirement about how a page looks is a measure check, not `noCheck` "appearance". */
    measures?: boolean;
    steps?: ReadonlyArray<{
        scenarioId: string;
        assertionKind: (typeof E2E_DISPLAY_ASSERTION_KINDS)[number];
        stepIndex?: number;
        expected?: string;
    }>;
};
/** IDs as words: an ID with odd characters shows as "(unnamed)"; past five, "and N more". */
/**
 * Review TP-2309 follow-up 1 (owner 12-20): the planner line of `run-inclusion-claim-mismapped` for a worker whose plan parser does not know the run-inclusion kind (it does not list "task.requirementKinds.v2" and would refuse a plan that
 * carried it). The same fix, without the new tag: the claim keeps no kind (the proof reads its words, `isRunInclusionRequirement`). `ids` is the line's own id list as written. The broker's delivery puts this line in place of the v2 one
 * (`withoutNewRequirementKindsText`); a `placement-claim-mismapped` line is dropped there (only a v2 plan can carry the placement tag).
 */
export declare function runInclusionLineWithoutNewKinds(ids: string): string;
/**
 * HO-08 (owner rule, both sides): when the request names the test file the tests go in, the proof is that file's OWN run failing on the base code, never a file check on a code or test file. The plan check (rovara-code/critic.ts) asks
 * for exactly this and the plan self-check (`reads-code-text`, `claim-static-only` below) tells the planner the same, so "Ask for changes" can satisfy both: before, the plan check asked for "the file tests/run.sh contains ..." and the
 * self-check sent that very check back as a code-text read, three times over.
 */
export declare const REQUESTED_TEST_FILE_RULE = "When the request names the test file for the tests, put the new cases in that file and prove the new behaviour with a check that runs that file by its path, expectOnBase \"fail\"; never a file check on a code or test file, nor a requirement that names the file.";
/** The reason string the planning context gives, as one this module has a sentence for. */
export declare function planQualityTargetReason(reason: string | undefined): PlanQualityTargetReason;
/** The fixed problem codes of `page-measure-invalid` (its `kinds`), and the planner's words for each. */
export declare const PAGE_MEASURE_PLAN_PROBLEMS: readonly ["unknown-term", "width-not-named", "width-not-checked"];
/** A finding for the given code and IDs, with its two sentences. */
export declare function planQualityFinding(input: PlanQualityFindingInput): PlanQualityFinding;
/** The findings the planner can fix by writing the plan again. */
export declare function revisablePlanQualityFindings(findings: readonly PlanQualityFinding[]): PlanQualityFinding[];
