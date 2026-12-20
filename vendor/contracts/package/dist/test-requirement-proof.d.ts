import type { TestProofControlRun, TestProofItem } from "./test-proof.js";
import { type TestReviewOutcome } from "./test-review-verdict.js";
/**
 * The proof rule for a requirement carried by a test in the task's own change ("Rung 1" of the zero-setup design). A pure function: it reads no file, no store and no clock.
 *
 * The worker's TESTPROOF already runs the change's new or changed tests on the original code and says, per check, what happened there. That verdict is informational for the check's own
 * result and stays so. What changes is the proof LEVEL of the requirement a check is linked to (`plan.checks.proves`):
 *
 *  T1. The check passed on the candidate. A failure there fails the claim; no result is "could not check".
 *  T2. TESTPROOF measured the test FAILING on the original code (`proves_change`): an assertion that failed, or the test's own failure to find code the change added (`new_code_missing_on_old`: a test of a new function
 *      calls it, and it is not there; beta 1212). Any other load failure (`load_failure_on_old`, `test_missing_on_old`: a package that is missing, a file that does not parse, a name nobody added) never proves: a test of a
 *      brand-new component fails to load whatever it asserts. A failure TESTPROOF could not tell (`unrecognized_failure_on_old`), a timeout, a stop or no proof at all is "could not check".
 *      Rules 3 (ONE-PROOF-PATH P3): `failed_on_old` (the runner's report shows the test ran on the original code and failed) and `needs_change_to_load` (it could not build or load there while the original code's own tests ran green,
 *      so only the change's non-test files make it load; a changed build file was ruled out by a run with the change's build files) are `proves_change` too, and still need the review (T6). `old_code_does_not_build` (the original
 *      code's own tests do not build or pass here, so its failure says nothing about the change) is "could not check".
 *      A test that passed on the original code too proves nothing ("it passes without the change"), except for a requirement the plan marks to KEEP (`keepsBehaviour`, the plan's "Passes today, must keep passing"): there a test
 *      that passes before and after IS the proof that behaviour is unchanged (`test_unchanged_passes_both`), and (N4, 12-14) the ONLY one: a test that failed or could not load on the original code never shows it (`test_keep_not_shown`, `keepReading`). BINDING: this is the one reading of TESTPROOF for a requirement a Rovara-written test carries; the table's older
 *      "the suite passed and the tests could not load there" reading no longer proves it. ONE WEAK LINK BLOCKS: the checks linked to a claim are read one by one and the claim is as proven as its weakest
 *      (a test that also passes without the change makes the claim "checked, not proven" even when another linked check does fail on the original code).
 *  T3. Weakening blocks: a skip that rose among the tests the change did not touch, or a test that ran on the original code and is gone from the new run (TestProofWeakening), is "checked, not
 *      proven". A check TESTPROOF could not compare says nothing here: only a weakening it MEASURED blocks.
 *  T4. (Visual requirements only, and only where a screen is what the test looks at: a changed test uses a DOM or browser query API, or the requirement names a screen (a page, a route, or a part only a screen has: a dashboard, button, badge, dialog...). A node:assert, unittest or Go test of a function
 *      that "shows" a text has no DOM to query, so it is read by T1 to T3 and T6 like any other test; beta 1212 trial 2.) Rule N, names the thing: a changed test file names what the requirement names inside a role, text, label or test-id query or an expectation (a quoted text of
 *      the requirement, else a word of three letters or more that is not a generic one) and imports a source file the change touched.
 *  T5. (Visual requirements only, where T4 applies.) A negative alone never proves: "member does not see it" passes on the original code. The naming test file needs a positive expectation or query beside it.
 *  T5b. (Refusal requirements only, `isRefusalRequirement`: "a member is refused when they call it directly", the server half of a permission requirement; an input "refused with an error" is a plain failure, not a refusal.) The changed test must call the action as a member
 *      and expect a refusal (a role word and a refusal expectation, in a file that imports a source file the change touched). It is proven only when that test also fails on the original code and passes now (T1 to T3),
 *      and only with the review (T6). A test that renders the screen does not prove it, and this test does not prove the screen's half ("a member does not see it"), which is proven separately by T4 and T5.
 *  T6. (Every requirement a test Rovara wrote carries.) The independent review (`test-review-verdict.ts`): a separate model call, not the builder, answers three questions about the test, and all three
 *      must pass. A failed question is "Not proven: Rovara's test didn't pass review (<fixed sentence for that question>)". Not yet asked is `review_not_asked` (the caller asks, then runs the rule again); a review that could not
 *      run is `review_not_checked` (`review_not_set_up` when the install has no reviewer, meter or model for it), never proven. The coder wrote both the code and the test, so someone else reads the test.
 *
 * Only a requirement that a check carrying Rovara's own tests is linked to has a verdict here: a check with no changed test behind it (the project's existing tests, CI, a linter) is none of this rule's
 * business and its proof is unchanged (the proof table's own reading).
 *
 * Reading the test source is best effort and fails safe: whatever it cannot tell, it does not count as naming or as a positive expectation, so the claim reads "checked, not proven" and
 * never over-proves. A requirement about access (a handler refuses a member) is not visual: it needs T1 to T3 only, since "refused" is itself an assertion that fails on the original code.
 */
export declare const TEST_REQUIREMENT_REASONS: readonly ["test_failed_before_passes_now", "test_unchanged_passes_both", "test_unchanged_prediction_wrong", "test_failed_now", "test_not_run", "test_passes_without_change", "test_needed_new_code", "test_keep_not_shown", "test_keep_needed_new_code", "test_old_run_unclear", "test_old_code_does_not_build", "test_weakened_existing", "test_does_not_name_requirement", "test_not_about_the_change", "test_negative_only", "test_not_a_refusal", "test_not_among_new", "no_pictures_to_judge", "review_not_asked", "review_not_checked", "review_not_set_up", "review_failed"];
export type TestRequirementReason = (typeof TEST_REQUIREMENT_REASONS)[number];
/** The fixed sentences. Each is plain words with no test, claim or file text in it. */
export declare const TEST_REQUIREMENT_WORDS: Readonly<Record<TestRequirementReason, string>>;
export type TestRequirementResult = "proven" | "checked_not_proven" | "failed" | "could_not_check";
export interface TestRequirementClaim {
    claimId: string;
    text: string;
    /** The requirement is about what a person sees: rules T4 to T6 apply. */
    visual: boolean;
    /** The requirement is the server half of a permission requirement (a member is refused when calling the action): rules T5b and T6 apply instead of T4 and T5. */
    refusal?: boolean | undefined;
    /** The requirement asks for a PROCESS ("run the whole suite and report it", "tell me why..."): see `isProcessRequirement`. No test of the code proves it, so this rule gives it no verdict (the run record may, `run-record-proof.ts`). */
    process?: boolean | undefined;
    /** The plan marks the requirement as one to keep ("Passes today, must keep passing": every check that proves it is predicted to pass on the unchanged code): a test that passes before and after proves it. */
    keepsBehaviour?: boolean | undefined;
    /** `keepsBehaviour` holds although the plan predicted a linked check would FAIL on the unchanged code: the requirement says behaviour stays the same, and that check was measured passing there (the plan's prediction was wrong, not the test). Said on the verdict. */
    predictionWrong?: boolean | undefined;
    /**
     * Batch P (P3, owner D3, C3d): the keep reading came from the planner's `keep` tag, not the words. The words' veto (`asksForNewBehaviour`: "as they do NOW") is then not applied here: the proof table reads a tagged plan twice and keeps
     * this reading's Proven only where the independent reviewer read the requirement as `keep` too (`proof-table.ts` `ruleVerdictsOf`), else the words' strict reading stands.
     */
    keepTagged?: true | undefined;
    /** The plan says no check can prove the requirement and a person judges it from before and after pictures (`noCheck` kind `appearance`), or only a page check of its own can prove it, and no check or test of the plan names it directly (`judgedOnlyFromPictures`, proof-table.ts). With no pictures, a visual test that does not name it reads "couldn't check: no pictures", not a fault of the test. */
    judgedFromPictures?: boolean | undefined;
    /**
     * Issue 8a (12-14): a page check the plan links to THIS requirement (its own `proves`, never a parent's or a child's) read Proven on Rovara's own run: a positive assertion that names the requirement failed on the unchanged code and
     * passes now (`pageCheckProofOf` verdict `proven` / `failed_before_passes_now`). The page check looked at the screen for it, so the visual naming rule (T4, T5: "the test does not name it / is not about the change / only says what is
     * absent") gives way for this requirement only. Nothing else does: the linked test must still fail before and pass now (T1 to T3), show no weakening, and pass its own review (T6).
     */
    pageProven?: boolean | undefined;
}
export declare const asksForNewBehaviour: (text: string) => boolean;
export declare const isKeepBehaviourRequirement: (text: string) => boolean;
/**
 * The server half of a permission requirement (plan-side requirement (b)): the planner's proof sentence says "expects a refusal", or the requirement's own words are about being refused or about calling the action
 * directly. A requirement that says something is NOT SEEN is the screen's half (a), never this.
 */
export declare function isRefusalRequirement(text: string, proofSentence?: string): boolean;
/**
 * A requirement that says only that the project's tests pass ("Tests pass with pnpm test", "Core package tests pass", "Existing tests still pass"). Fable 1213B P0-1: it is judged by the run record alone, like a suite-run requirement
 * (`isWholeSuiteRequirement`): only the project's own verified whole-suite run, unchanged and showing tests passed, with no test removed or skipped by the change, can show it. A check the plan proposed never proves it.
 */
export declare const isSuitePassRequirement: (text: string) => boolean;
export declare function isProcessRequirement(text: string): boolean;
/**
 * A process requirement that asks for the project's TEST SUITE to be run (and reported): "The whole test suite is run and reported", "Run the full test suite and report what happened". Only such a requirement can be shown by the run record (a run of
 * the project's own whole suite that passed). Any other process ("Investigate why the build is slow", "Tell me which tests fail", "Run the linter and report") is one the run of the suite does not show: it reads Couldn't check.
 */
export declare function isSuiteRunRequirement(text: string): boolean;
export declare function isRunInclusionRequirement(text: string): boolean;
/** ONE rule for "the suite passed / ran" (Fable 1213B P0-1): a suite-pass or a suite-run requirement. Only the project's own verified whole-suite run in the run record can show it (`run-record-proof.ts`). */
export declare const isWholeSuiteRequirement: (text: string) => boolean;
/** A requirement the run record alone judges: a process (`isProcessRequirement`), a suite-pass line or a run-inclusion line (`isRunInclusionRequirement`). A test of the code, or any check the plan proposed, is never its evidence. */
export declare const isRunRecordRequirement: (text: string) => boolean;
/** A requirement about what a person sees or does not see on a screen. A refusal requirement is not one. */
export declare function isVisualRequirement(text: string, proofSentence?: string): boolean;
/**
 * The requirement's own words name a role or a permission. ONE-PLAN 1210 UX: this word match alone no longer labels a proof "sign-in simulated" ("The owner field is required" is not about who may do what): the proof table also requires the
 * plan's permission split (`permissionKindOf`: the claim is a permission requirement, a not-visible or refused half) before it says so.
 */
export declare const simulatesSignIn: (claimText: string) => boolean;
export interface TestRequirementCheckResult {
    /** The plan's check id. */
    checkId: string;
    status: "PASS" | "FAILED" | "UNKNOWN";
}
/** A TESTPROOF item, under the plan's check id (the caller maps `readiness:<n>` to it, as the proof table does). */
export type TestRequirementItem = Pick<TestProofItem, "verdict" | "reason"> & {
    checkId: string;
    /** `test`: one item per test, from the report the check wrote on both sides (`test` is its id, `file::name`). Absent or `check`: one verdict for the whole check. */
    granularity?: "check" | "test" | undefined;
    test?: string | undefined;
};
/** What TESTPROOF measured of a check's untouched tests (`TestProofWeakening`), under the plan's check id. */
export interface TestRequirementWeakening {
    checkId: string;
    skippedBefore: number;
    skippedAfter: number;
    absentOnNewCount: number;
}
export interface ChangedTestSource {
    path: string;
    /** The file's text on the candidate, cut to a sane size by the caller. */
    source: string;
}
export interface TestRequirementInput {
    claims: readonly TestRequirementClaim[];
    /** The plan's `checks.proves`: check id to the claim ids it proves. */
    checkProves: Readonly<Record<string, readonly string[]>>;
    checkResults: readonly TestRequirementCheckResult[];
    proofItems: readonly TestRequirementItem[];
    weakening: readonly TestRequirementWeakening[];
    /** The test files the change added or changed. */
    changedTests: readonly ChangedTestSource[];
    /** The non-test files the change touched. */
    changedSources: readonly string[];
    /** The independent review's answer for each requirement on each test check, under `testReviewKeyForRequirement(checkId, claimId)` (`reviewRovaraTest` answers per requirement id). A requirement with no entry was not asked. */
    reviews: Readonly<Record<string, TestReviewOutcome | undefined>>;
    /**
     * PER-TEST PROOF (owner 2026-12-13): the plan's links from a requirement to its own tests (`checks.provesTests`): a test file, a test name or `file::name`. A requirement with links is judged by the items of ITS tests only, so an extra new test that passes
     * on both sides never sinks another requirement, and a requirement whose linked test did not change reads "not among the new tests". A requirement with none (or a check with no per-test report) is read as before, by the whole check, and says it was matched by the reviewer.
     */
    testLinks?: Readonly<Record<string, readonly string[]>> | undefined;
    /**
     * The proof is stamped with the rules but no review (and no test text) is kept for this code yet, or it could not be kept: the rules that read the test's text (T4, T5, T5b) cannot be judged, so they are left to the
     * review, and a claim that passed T1 to T3 reads "review not asked", never Proven. Fails closed: this only ever lowers a reading.
     */
    reviewPending?: boolean | undefined;
    /** The browser run took no picture for this code (its pack says why). Only changes how a requirement that is judged from pictures reads (`judgedFromPictures`). */
    noPictures?: boolean | undefined;
    /**
     * Batch P (P2, DEEP-DIVE-PROVEN-RATE C3b/C3c): TESTPROOF's control runs (C: the ORIGINAL code with its OWN tests, read per test beside head's own report H), under the plan's check ids (`testRequirementControlRunsOf`). Read only for a
     * requirement to keep (`keepShownByControl`); never for any other requirement, and never as a proof without the review.
     */
    controlRuns?: readonly TestRequirementControlRun[] | undefined;
}
/** One control run under the plan's check id: the parts of `TestProofControlRun` the keep reading uses. */
export type TestRequirementControlRun = Pick<TestProofControlRun, "after" | "tests" | "keptPassed" | "controlFailedCount" | "unrelatedFailuresSameOnHead" | "regressedCount"> & {
    checkId: string;
};
/** The proof's control runs under the plan's check ids (`planCheckIdOf` maps `readiness:<n>`); a run whose check id does not map is left out (it speaks for no check of the plan). */
export declare function testRequirementControlRunsOf(runs: ReadonlyArray<Omit<TestRequirementControlRun, "checkId"> & {
    checkId: string;
}> | undefined, planCheckIdOf: (checkId: string) => string | undefined): TestRequirementControlRun[];
/**
 * C3b: what ONE control run says of a requirement to keep. `shown`: the run's reports were both read and trusted (`tests` "read"), C PASSED as a whole, and at least one test id passed in C AND in H, in no test file the change touched
 * (`keptPassed`, P1), and, for a requirement with plan links to its own tests, one the links name. That is "the old code with its own tests passed these tests, and head passes the very same tests": the behaviour is shown unchanged (still
 * behind the review). `not_shown`: the trusted reports show some of the ORIGINAL code's own tests of this check failing there (and not the same failures on head, D5), or a test that passed there failing on head (`regressedCount`): the
 * behaviour was not passing today, or head changed it, so it is never
 * shown unchanged. Undefined: the run says nothing (no trusted per-test report, a timeout, an unknown end, no shared passing test, failures that are the same on head): the check is read from TESTPROOF's items as before.
 */
export type ControlKeepReading = {
    shown: true;
    tests: string[];
} | {
    shown: false;
};
export declare function controlKeepReadingOf(run: TestRequirementControlRun, links: readonly string[] | undefined): ControlKeepReading | undefined;
/**
 * The control reading of one plan check for one requirement to keep, over every control run mapped to it: `not_shown` if any run shows it so, `shown` only when every run that says anything shows it (with the tests of all of them),
 * else undefined. The one function the rule (`measuredVerdict`), the proof table and the review's inputs (`test-review-run.ts`) read, so they never disagree on which checks a keep requirement is shown by.
 */
export declare function keepShownByControl(controlRuns: readonly TestRequirementControlRun[] | undefined, checkId: string, links: readonly string[] | undefined): ControlKeepReading | undefined;
/** The plan checks some trusted control run shows a requirement to keep by (`keepShownByControl` with no link): what the proof table adds to "passed on the unchanged code" for a requirement the rule has PROVEN to keep (after the review). */
export declare const controlKeptChecksOf: (controlRuns: readonly TestRequirementControlRun[] | undefined) => Set<string>;
export interface TestRequirementVerdict {
    claimId: string;
    result: TestRequirementResult;
    reason: TestRequirementReason;
    checkIds: string[];
    /** The review this verdict rests on, kept on the proof record: present when a review ran or could not run. */
    review?: TestReviewOutcome | undefined;
    /** Set on a verdict read from the whole check, not from the requirement's own tests (no link, or no per-test report): the review matched the requirement to the test, not a test name. Said beside the verdict. */
    matchedByReviewer?: true | undefined;
}
/** The sentence of a verdict: the fixed one, and for a review that failed, the reviewer's own one line. */
export declare function testRequirementSentence(verdict: Pick<TestRequirementVerdict, "reason" | "review">): string;
/** `keepsOf`, for the review's inputs (`test-review-run.ts`): kept tests are sent only for a requirement the rule itself reads as one to keep, so the review never judges tests the rule does not read the row from. */
export declare const ruleReadsAsKeep: (claim: Pick<TestRequirementClaim, "keepsBehaviour" | "text" | "keepTagged">) => boolean;
/** Whether a test id (`file::name`) is one a plan link names: the same id, a test file, or a test name (a file link may be a path suffix). */
export declare function testMatchesLink(testId: string, link: string): boolean;
/**
 * The per-test items of ONE check that speak for a requirement with plan links (`links`): the new or changed tests of that check the links name (possibly none: "not among the new tests"). Undefined when the check is read as a
 * whole for it: the requirement has no link, or the check wrote no per-test report. The rule (T1 to T3) and the review (T6) read the same tests through this one function.
 */
export declare function linkedTestItemsOf(links: readonly string[] | undefined, items: readonly TestRequirementItem[], checkId: string): TestRequirementItem[] | undefined;
/**
 * Where the review's answer for ONE requirement on one check is kept (per-test proof 1213; every requirement since REVIEW PER REQUIREMENT 1214): the reviewer answers each requirement it is shown by its id, and the answer is kept
 * under this key, so no answer ever stands for a requirement it was not given. A requirement read from its own linked tests is reviewed on its own, told exactly which tests are its proof.
 */
export declare const testReviewKeyForRequirement: (checkId: string, claimId: string) => string;
/** The kept failures of a review that mean the install cannot review at all (no reviewer to call, no meter to price the call, no model the checking stage may use): "isn't set up", never "nobody has reviewed". */
export declare const REVIEW_NOT_SET_UP_FAILURES: ReadonlySet<string>;
/**
 * The key a review of one test check was kept under before REVIEW PER REQUIREMENT (1214): one verdict for every requirement the check covered, whether it was shown them or not. It is NEVER read as a requirement's review
 * (`reviewVerdict` reads `testReviewKeyForRequirement` only), and a row that still holds one is older than `TEST_REVIEW_RULES_VERSION` and is asked again. Kept only so a reader can name what an old row held.
 */
export declare const testReviewKey: (checkId: string) => string;
/**
 * One verdict per claim that a check carrying Rovara's own tests is linked to, in the order of `claims`. Any other claim has none here (its proof is the proof table's own reading). The checks of one
 * claim are judged together: the claim is only as proven as its weakest link (`measuredVerdict`), and a failure of any is the claim's failure.
 */
export declare function testRequirementProofOf(input: TestRequirementInput): TestRequirementVerdict[];
