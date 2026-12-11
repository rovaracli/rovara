import type { E2EAssertion } from "./e2e-node.js";
/**
 * The proof rule for browser and API scenarios (L1 of the full browser checker on hosted; gaps G1, G2, G8, G9). A pure function: it reads nothing, writes nothing and runs nothing.
 *
 * A scenario proves a requirement only when it really verifies it:
 *
 *  1. Candidate: every scenario linked to the claim PASSED on the candidate round. One that FAILED there fails the claim; one with no result is "could not check".
 *  2. Base: at least one linked scenario with a positive assertion (`visible` true, `text`, `csv`) FAILED on the baseline round, at an assertion, and not at start-up or sign-in.
 *  3. A negative-only scenario (`visible` false) never proves. It passes on the base build by nature, so it counts only beside a positive scenario that meets rule 2. The pair is the
 *     honest reading of "admins see it, members do not": the positive one fails on the base, the negative one holds on the candidate.
 *  4. Naming: the positive assertion that carries the proof names what the claim names. A `text` assertion's `equals`, or a word of three letters or more from a `testId` (split on
 *     `-` and `_`), appears in the claim's text; when the claim quotes a text, a `text` assertion with that text is required. No match: checked, not proven.
 *  5. A baseline that is `UNAVAILABLE`, `UNKNOWN` or absent, and a scenario that navigates with AI (the baseline never runs the model), is "could not check": never proven, never a stop.
 *
 * The scenarios are the plan's, frozen with the approved plan: nothing here reads a scenario from anywhere else, and nothing here can change one. The baseline stays proof input only; it
 * never gates and this module has no way to make it.
 */
/** The four results of one claim. */
export declare const SCENARIO_PROOF_RESULTS: readonly ["proven", "checked_not_proven", "failed", "could_not_check"];
export type ScenarioProofResult = (typeof SCENARIO_PROOF_RESULTS)[number];
/** Why a claim has the result it has: a fixed code, so a sentence is never built from a scenario's or a claim's own words. */
export declare const SCENARIO_PROOF_REASONS: readonly ["failed_before_passes_now", "candidate_failed", "candidate_not_run", "passes_without_change", "negative_only", "no_positive_assertion", "does_not_name_requirement", "base_not_run", "base_failed_before_assertion", "base_failed_elsewhere", "ai_navigation_not_run_on_base"];
export type ScenarioProofReason = (typeof SCENARIO_PROOF_REASONS)[number];
/** The fixed sentences. Each is plain words with no scenario or claim text in it. */
export declare const SCENARIO_PROOF_WORDS: Readonly<Record<ScenarioProofReason, string>>;
/** What a scenario row of either round says, cut to what the rule reads (`E2EDisplayScenario`). */
export interface ScenarioRoundRow {
    scenarioId: string;
    status: "PASSED" | "FAILED" | "UNKNOWN";
    /** Present when the row failed AT an assertion (`expected` is "visible" or "hidden" for a `visible` assertion). A failed row without it failed at start-up or sign-in. */
    failedAssertion?: {
        kind: E2EAssertion["kind"];
        expected: string;
    } | undefined;
}
/** A round of scenarios: the baseline round's `status` is the round's own (`UNAVAILABLE` holds no rows). */
export interface ScenarioRound {
    status: "PASSED" | "FAILED" | "UNKNOWN" | "UNAVAILABLE";
    rows: readonly ScenarioRoundRow[];
}
/** A scenario of the approved plan, cut to what the rule reads. A step of kind `agent` is AI navigation. */
export interface ScenarioOfPlan {
    scenarioId: string;
    assertions: readonly E2EAssertion[];
    steps?: readonly {
        kind: string;
    }[] | undefined;
}
export interface ScenarioClaim {
    claimId: string;
    text: string;
}
export interface ScenarioProofInput {
    scenarios: readonly ScenarioOfPlan[];
    /** The plan's `scenarioProves`: scenario id to the claim ids it proves. */
    scenarioProves: Readonly<Record<string, readonly string[]>>;
    claims: readonly ScenarioClaim[];
    /** The baseline round, or undefined when none was recorded. */
    baseline: ScenarioRound | undefined;
    /** The candidate round, or undefined when none was recorded. */
    candidate: ScenarioRound | undefined;
}
export interface ScenarioProofVerdict {
    claimId: string;
    result: ScenarioProofResult;
    reason: ScenarioProofReason;
    /** The linked scenarios that carry the verdict: the ones that failed before and pass now for `proven`, every linked scenario otherwise. */
    scenarioIds: string[];
}
/** A positive assertion says something IS there. `visible` true, `text` and `csv` are positive; `visible` false and every other kind are not. */
export declare function isPositiveAssertion(assertion: E2EAssertion): boolean;
/** A negative assertion says something is NOT there: `visible` false. */
export declare function isNegativeAssertion(assertion: E2EAssertion): boolean;
/**
 * Whether a positive assertion of a scenario names what the claim names (G8). A `testId` names it when a word of three letters or more of the id (split on `-` and `_`) is a word of the
 * claim; a `text` names it when its `equals` is quoted by the claim, or appears in it. When the claim quotes texts, each quoted text needs a `text` assertion with exactly that text,
 * among the scenario's positive assertions.
 */
export declare function assertionsNameTheClaim(assertions: readonly E2EAssertion[], claimText: string): boolean;
/**
 * One verdict per claim that has at least one linked scenario, in the order of `claims`. A claim no scenario is linked to has no verdict here (a check of another kind carries it).
 * A linked scenario id that is not a scenario of the plan counts as a scenario with no candidate result.
 */
export declare function scenarioProofOf(input: ScenarioProofInput): ScenarioProofVerdict[];
