import { testReviewFailureWords, testReviewPasses } from "./test-review-verdict.js";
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
 *      A test that passed on the original code too proves nothing ("it passes without the change"), except for a requirement the plan marks to KEEP (`keepsBehaviour`, the plan's "Passes today, must keep passing"): there a test
 *      that passes before and after IS the proof that behaviour is unchanged (`test_unchanged_passes_both`). BINDING: this is the one reading of TESTPROOF for a requirement a Rovara-written test carries; the table's older
 *      "the suite passed and the tests could not load there" reading no longer proves it. ONE WEAK LINK BLOCKS: the checks linked to a claim are read one by one and the claim is as proven as its weakest
 *      (a test that also passes without the change makes the claim "checked, not proven" even when another linked check does fail on the original code).
 *  T3. Weakening blocks: a skip that rose among the tests the change did not touch, or a test that ran on the original code and is gone from the new run (TestProofWeakening), is "checked, not
 *      proven". A check TESTPROOF could not compare says nothing here: only a weakening it MEASURED blocks.
 *  T4. (Visual requirements only.) Rule N, names the thing: a changed test file names what the requirement names inside a role, text, label or test-id query or an expectation (a quoted text of
 *      the requirement, else a word of three letters or more that is not a generic one) and imports a source file the change touched.
 *  T5. (Visual requirements only.) A negative alone never proves: "member does not see it" passes on the original code. The naming test file needs a positive expectation or query beside it.
 *  T5b. (Refusal requirements only, `isRefusalRequirement`: "a member is refused when they call it directly", the server half of a permission requirement.) The changed test must call the action as a member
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
export const TEST_REQUIREMENT_REASONS = [
    "test_failed_before_passes_now",
    "test_unchanged_passes_both",
    "test_failed_now",
    "test_not_run",
    "test_passes_without_change",
    "test_needed_new_code",
    "test_old_run_unclear",
    "test_weakened_existing",
    "test_does_not_name_requirement",
    "test_not_about_the_change",
    "test_negative_only",
    "test_not_a_refusal",
    "review_not_asked",
    "review_not_checked",
    "review_not_set_up",
    "review_failed",
];
/** The fixed sentences. Each is plain words with no test, claim or file text in it. */
export const TEST_REQUIREMENT_WORDS = {
    test_failed_before_passes_now: "Test in the change: failed before, passes now",
    test_unchanged_passes_both: "Test in the change: behaviour unchanged, passes before and after",
    test_failed_now: "Test in the change: it fails on the change",
    test_not_run: "Couldn't check: the test did not run on the change",
    test_passes_without_change: "Not proven: the test also passes without the change",
    test_needed_new_code: "Not proven: on the unchanged code the test could not load, so it did not show the requirement failing",
    test_old_run_unclear: "Couldn't check: the run on the unchanged code gave no clear answer",
    test_weakened_existing: "Not proven: the change weakened an existing test",
    test_does_not_name_requirement: "Not proven: the test does not name what the requirement names",
    test_not_about_the_change: "Not proven: the test does not use the code the change touched",
    test_negative_only: "Not proven: the test only shows something is absent, and that is true without the change",
    test_not_a_refusal: "Not proven: no test calls the action as a member and expects a refusal",
    review_not_asked: "Couldn't check: nobody has reviewed Rovara's test yet",
    review_not_checked: "Couldn't check: Rovara's test could not be reviewed",
    review_not_set_up: "Couldn't check: Rovara's test review isn't set up for this project",
    /** The start of the sentence; `testRequirementSentence` adds the reviewer's one line. */
    review_failed: "Not proven: Rovara's test didn't pass review",
};
/** What a requirement is about, from its own words and, for the plan card's sentence ("calls <action> as a member and expects a refusal"), the planner's proof sentence. Pure text; never a model. */
const REFUSAL_SENTENCE = /\bexpects? a refusal\b/iu;
const REFUSAL_TEXT = /\b(?:refused|refuses|rejected|rejects|denied|denies|forbidden|blocked|403|401)\b|\bcalls? (?:it |the \w+ )?directly\b|\b(?:cannot|can't|may not|must not) (?:call|invoke|use|run|export|delete|edit)\b/iu;
const ABSENCE_TEXT = /\b(?:does not|doesn't|do not|don't|cannot|can't|no longer|never) (?:see|show|display|appear|render)\b|\bnot (?:visible|shown|displayed)\b|\bhidden\b/iu;
const VISUAL_TEXT = /\b(?:see|sees|seen|show|shows|shown|display|displays|displayed|visible|appear|appears|render|renders|button|buttons|page|pages|screen|screens|label|labels|banner|menu|menus|link|links|column|columns|heading|headings|tab|tabs|dialog|modal|icon|badge|text)\b/iu;
const ROLE_TEXT = /\b(?:members?|admins?|administrators?|owners?|viewers?|guests?|roles?|permissions?|signed[- ]in|sign-in|logged[- ]in)\b/iu;
/**
 * The server half of a permission requirement (plan-side requirement (b)): the planner's proof sentence says "expects a refusal", or the requirement's own words are about being refused or about calling the action
 * directly. A requirement that says something is NOT SEEN is the screen's half (a), never this.
 */
export function isRefusalRequirement(text, proofSentence) {
    if (proofSentence !== undefined && REFUSAL_SENTENCE.test(proofSentence))
        return true;
    return !ABSENCE_TEXT.test(text) && REFUSAL_TEXT.test(text);
}
/** A requirement about what a person sees or does not see on a screen. A refusal requirement is not one. */
export function isVisualRequirement(text, proofSentence) {
    return !isRefusalRequirement(text, proofSentence) && VISUAL_TEXT.test(text);
}
/**
 * The requirement's own words name a role or a permission. ONE-PLAN 1210 UX: this word match alone no longer labels a proof "sign-in simulated" ("The owner field is required" is not about who may do what): the proof table also requires the
 * plan's permission split (`permissionKindOf`: the claim is a permission requirement, a not-visible or refused half) before it says so.
 */
export const simulatesSignIn = (claimText) => ROLE_TEXT.test(claimText);
/** The sentence of a verdict: the fixed one, and for a review that failed, the reviewer's own one line. */
export function testRequirementSentence(verdict) {
    if (verdict.reason === "review_failed" && verdict.review?.ran === true && !testReviewPasses(verdict.review.verdict))
        return testReviewFailureWords(verdict.review.verdict);
    return TEST_REQUIREMENT_WORDS[verdict.reason];
}
// ---- reading a test's source (best effort, fails safe)
/** Calls whose string arguments name what the test looks for. The role argument of `getByRole` is not a name; its `name:` option is. */
const NAME_CALL = /\b(?:(?:get|query|find)(?:All)?By(?:Text|LabelText|Label|PlaceholderText|Placeholder|Title|AltText|DisplayValue|TestId)|toHaveTextContent|toHaveText|toContainText|toHaveAccessibleName|toHaveValue|hasText)\s*\(([^)]{0,300})\)/gu;
const ROLE_NAME = /\bname\s*:\s*(\/(?:\\.|[^/\n])+\/[a-z]*|"(?:\\.|[^"\n])*"|'(?:\\.|[^'\n])*'|`[^`\n]*`)/gu;
const STRING_OR_REGEX = /"((?:\\.|[^"\n])*)"|'((?:\\.|[^'\n])*)'|`([^`\n]*)`|\/((?:\\.|[^/\n])+)\/[a-z]*/gu;
const NEGATION = /\.not\.|\bnot\s*\.|toBeNull|toBeUndefined|toBeHidden|toBeFalsy|toHaveCount\(\s*0\s*\)|toHaveLength\(\s*0\s*\)|not_to|assert\s+not\b|assertNot|assertFalse|\.toBe\(\s*false\s*\)/u;
const POSITIVE_QUERY = /\b(?:get|find)(?:All)?By(?:Role|Text|LabelText|Label|PlaceholderText|TestId|Title|DisplayValue|AltText)\b/u;
const POSITIVE_MATCHER = /toBeInTheDocument|toBeVisible|toHaveTextContent|toHaveText\b|toContainText|toHaveAccessibleName|toBeEnabled|toBeAttached|toHaveValue|toBeTruthy|toBeDefined|toHaveLength\(\s*[1-9]/u;
/** Words a requirement uses of any control, which say nothing of the one it names. */
const GENERIC_WORDS = new Set([
    "the", "and", "for", "with", "not", "are", "can", "see", "sees", "seen", "show", "shows", "shown", "user", "users", "page", "pages", "button", "buttons", "link", "links", "only", "when",
    "that", "this", "from", "have", "has", "should", "must", "able", "click", "clicks", "view", "views", "into", "onto", "their", "them", "any", "all", "its", "who", "own", "one", "new",
]);
const normalised = (text) => text.replace(/\s+/gu, " ").trim().toLowerCase();
const wordsOf = (text) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 0);
const singular = (word) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word);
function quotedTextsOf(claimText) {
    return [...claimText.matchAll(/"([^"]+)"|“([^”]+)”/gu)].map((match) => normalised(match[1] ?? match[2] ?? "")).filter((text) => text.length > 0);
}
/** The text of every string or regular-expression literal inside `span`, regex source with its escapes dropped. */
function literalsOf(span) {
    return [...span.matchAll(STRING_OR_REGEX)].map((match) => normalised((match[1] ?? match[2] ?? match[3] ?? (match[4] ?? "").replace(/\\(.)/gu, "$1")).replace(/[\\^$]/gu, "")));
}
/** The statements of a test source: cut at `;` and where a new test block starts, so a negation belongs to its own statement only. */
function statementsOf(source) {
    return source.split(/;|\n(?=\s*(?:it|test|describe|def|func)\b)/u).map((part) => part.trim()).filter((part) => part.length > 0);
}
/** The name-bearing literals of a statement: arguments of a text, label or test-id query or matcher, and a `name:` option. */
function namingLiteralsOf(statement) {
    const literals = [];
    for (const match of statement.matchAll(NAME_CALL))
        literals.push(...literalsOf(match[1] ?? ""));
    for (const match of statement.matchAll(ROLE_NAME))
        literals.push(...literalsOf(match[1] ?? ""));
    return literals;
}
function literalNames(literal, claim, quoted) {
    if (quoted.length > 0)
        return quoted.some((text) => literal.includes(text));
    const claimWords = new Set(wordsOf(claim.text).filter((word) => word.length >= 3 && !GENERIC_WORDS.has(word)).flatMap((word) => [word, singular(word)]));
    return wordsOf(literal.replace(/[-_]+/gu, " ")).some((word) => word.length >= 3 && !GENERIC_WORDS.has(word) && (claimWords.has(word) || claimWords.has(singular(word))));
}
/** Whether a statement is a positive look for the named thing: not negated, and either an expectation of presence or a `get`/`find` query (which throws when the thing is absent). */
function isPositive(statement) {
    if (NEGATION.test(statement))
        return false;
    return POSITIVE_QUERY.test(statement) || POSITIVE_MATCHER.test(statement);
}
/** How a test file stands to a claim: which statements name what it names, and whether one of them is positive. */
function namingOf(file, claim, quoted) {
    let names = false;
    let positive = false;
    for (const statement of statementsOf(file.source)) {
        if (!namingLiteralsOf(statement).some((literal) => literalNames(literal, claim, quoted)))
            continue;
        names = true;
        if (isPositive(statement))
            positive = true;
    }
    return { names, positive };
}
const stemOf = (path) => {
    const parts = path.replace(/\.[^./]+$/u, "").split("/");
    const last = parts[parts.length - 1] ?? "";
    return last === "index" ? (parts[parts.length - 2] ?? "") : last;
};
/** The modules a test file imports, as the last segment of each specifier. */
function importedStemsOf(source) {
    const stems = new Set();
    for (const match of source.matchAll(/(?:\bfrom|\bimport|\brequire)\s*\(?\s*["']([^"']+)["']/gu))
        stems.add(stemOf(match[1] ?? ""));
    for (const match of source.matchAll(/^\s*(?:from|import)\s+([\w.]+)/gmu))
        stems.add((match[1] ?? "").split(".").pop() ?? "");
    return stems;
}
const importsChangedSource = (file, changedSources) => {
    const stems = importedStemsOf(file.source);
    return changedSources.some((path) => stemOf(path) !== "" && stems.has(stemOf(path)));
};
const verdictOf = (result, reason) => ({ result, reason });
/**
 * The checks linked to the claim that carry Rovara's own tests: the change added or changed a test file, and TESTPROOF has an item for the check that is not "not a test runner". A linter, a type check, the
 * project's existing suite with no new test behind it and CI are not here, so a claim only they prove keeps the proof it has today.
 */
function backedChecksOf(claimId, input) {
    if (input.changedTests.length === 0)
        return [];
    return Object.entries(input.checkProves)
        .filter(([checkId, claimIds]) => claimIds.includes(claimId) && input.proofItems.some((item) => item.checkId === checkId && item.verdict !== "not_applicable"))
        .map(([checkId]) => checkId);
}
/** How one TESTPROOF item reads, weakest last (a measurement against the claim is weaker than no answer): the one reading of what the test did on the original code (T2). */
const ITEM_ORDER = ["strong", "unclear", "needed_new_code", "passes_without_change"];
function itemReading(item) {
    if (item.verdict === "proves_change")
        return "strong";
    if (item.verdict === "could_not_run_on_old" && (item.reason === "load_failure_on_old" || item.reason === "test_missing_on_old"))
        return "needed_new_code";
    if (item.verdict === "does_not_prove")
        return "passes_without_change";
    return "unclear";
}
const ITEM_VERDICT = {
    needed_new_code: { result: "checked_not_proven", reason: "test_needed_new_code" },
    unclear: { result: "could_not_check", reason: "test_old_run_unclear" },
    passes_without_change: { result: "checked_not_proven", reason: "test_passes_without_change" },
};
/**
 * T1 to T3: what the linked checks and TESTPROOF say, for any requirement. The checks are read one by one and the WEAKEST wins: one check that also passes without the change (or could not be told, or needed the
 * new code to load) keeps the claim from Proven, whatever another linked check measured. Only when every item measured an assertion failing on the original code does the claim go on (to T3, T4 to T6).
 */
function measuredVerdict(checkIds, input, keeps) {
    const status = (checkId) => input.checkResults.find((result) => result.checkId === checkId)?.status;
    if (checkIds.some((checkId) => status(checkId) === "FAILED"))
        return verdictOf("failed", "test_failed_now");
    if (checkIds.some((checkId) => status(checkId) !== "PASS"))
        return verdictOf("could_not_check", "test_not_run");
    const items = input.proofItems.filter((item) => checkIds.includes(item.checkId) && item.verdict !== "not_applicable");
    // A linked check with no item says nothing about the original code: that is no measurement, never a proof.
    const unmeasured = checkIds.filter((checkId) => !items.some((item) => item.checkId === checkId));
    const readings = items.map((item) => { const reading = itemReading(item); return keeps && reading === "passes_without_change" ? "strong" : reading; });
    const weakest = ITEM_ORDER.slice().reverse().find((reading) => readings.includes(reading));
    if (unmeasured.length > 0 && (weakest === undefined || weakest === "strong"))
        return ITEM_VERDICT.unclear;
    if (weakest !== undefined && weakest !== "strong")
        return ITEM_VERDICT[weakest];
    if (weakest === undefined)
        return ITEM_VERDICT.unclear;
    const weakened = input.weakening.some((entry) => checkIds.includes(entry.checkId) && (entry.skippedAfter > entry.skippedBefore || entry.absentOnNewCount > 0));
    return weakened ? verdictOf("checked_not_proven", "test_weakened_existing") : undefined;
}
/** T4 and T5: a visual requirement's test has to name the thing, be about the change and hold a positive expectation. */
function visualVerdict(claim, input) {
    const quoted = quotedTextsOf(claim.text);
    const naming = input.changedTests.map((file) => ({ file, ...namingOf(file, claim, quoted) })).filter((entry) => entry.names);
    if (naming.length === 0)
        return verdictOf("checked_not_proven", "test_does_not_name_requirement");
    const aboutChange = naming.filter((entry) => importsChangedSource(entry.file, input.changedSources));
    if (aboutChange.length === 0)
        return verdictOf("checked_not_proven", "test_not_about_the_change");
    return aboutChange.some((entry) => entry.positive) ? undefined : verdictOf("checked_not_proven", "test_negative_only");
}
const MEMBER_ROLE = /\b(?:members?|viewers?|guests?|non[- ]?admins?|unprivileged|read[- ]?only|regular user|basic user)\b/iu;
const REFUSAL_EXPECTATION = /\b(?:403|401|forbidden|unauthori[sz]ed|permission[_ ]denied|not[_ ]allowed|refus\w*|denied|rejects?\b|toThrow|assertRaises|pytest\.raises|to_raise|expect_err|ErrorKind::|status(?:Code)?\)?\s*\.?(?:toBe|toEqual|==)\s*\(?\s*4(?:01|03))/iu;
/**
 * T5b: a refusal requirement's test calls the action as a member and expects a refusal, in a changed test file that is about the change (imports a source file the change touched). The role word and the refusal
 * expectation are read from the test's own text; whatever cannot be read does not count (the claim reads "checked, not proven"). The fail-before and pass-after measurement (T1 to T3) already ran.
 */
function refusalVerdict(input) {
    const aboutChange = input.changedTests.filter((file) => importsChangedSource(file, input.changedSources));
    const asMemberRefused = aboutChange.some((file) => MEMBER_ROLE.test(file.source) && REFUSAL_EXPECTATION.test(file.source));
    return asMemberRefused ? undefined : verdictOf("checked_not_proven", "test_not_a_refusal");
}
/** The kept failures of a review that mean the install cannot review at all (no reviewer to call, no meter to price the call, no model the checking stage may use): "isn't set up", never "nobody has reviewed". */
export const REVIEW_NOT_SET_UP_FAILURES = new Set(["no_reviewer", "no_meter", "no_model"]);
/**
 * Where the review of one test check is kept in `reviews`: the review is of Rovara's TEST, asked once per check that carries it (owner 1212), and its verdict applies to every requirement that check covers, named or
 * inherited. A review kept under a requirement's own id (rows written before 1212) still answers for that requirement.
 */
export const testReviewKey = (checkId) => `check:${checkId}`;
/** The review that answers for one check of a requirement: the check's own, else one kept under the requirement's id (older rows). */
const reviewOfCheck = (input, checkId, claimId) => input.reviews[testReviewKey(checkId)] ?? input.reviews[claimId];
/**
 * T6: the independent review of every test check linked to the requirement. Every other rule has to pass first, so a test that fails them is never paid for a review. The weakest review wins: a review that failed, then one
 * that could not run, then one not asked yet; only when every linked test passed its review is the requirement Proven.
 */
function reviewVerdict(claimId, checkIds, input, provenReason) {
    const reviews = checkIds.map((checkId) => reviewOfCheck(input, checkId, claimId));
    const failed = reviews.find((review) => review?.ran === true && !testReviewPasses(review.verdict));
    if (failed !== undefined)
        return { verdict: verdictOf("checked_not_proven", "review_failed"), review: failed };
    const notRun = reviews.find((review) => review?.ran === false);
    if (notRun?.ran === false)
        return { verdict: verdictOf("could_not_check", REVIEW_NOT_SET_UP_FAILURES.has(notRun.failure) ? "review_not_set_up" : "review_not_checked"), review: notRun };
    const passed = reviews[0];
    if (passed === undefined || reviews.some((review) => review === undefined))
        return { verdict: verdictOf("could_not_check", "review_not_asked") };
    return { verdict: verdictOf("proven", provenReason), review: passed };
}
/** The verdict a refusal or a visual requirement decides before any review is asked (none while the review is pending, or for any other requirement). */
function kindVerdict(claim, input) {
    if (input.reviewPending === true)
        return undefined;
    return claim.refusal === true ? refusalVerdict(input) : claim.visual ? visualVerdict(claim, input) : undefined;
}
/**
 * One verdict per claim that a check carrying Rovara's own tests is linked to, in the order of `claims`. Any other claim has none here (its proof is the proof table's own reading). The checks of one
 * claim are judged together: the claim is only as proven as its weakest link (`measuredVerdict`), and a failure of any is the claim's failure.
 */
export function testRequirementProofOf(input) {
    const verdicts = [];
    for (const claim of input.claims) {
        const checkIds = backedChecksOf(claim.claimId, input);
        if (checkIds.length === 0)
            continue;
        const keeps = claim.keepsBehaviour === true;
        const early = measuredVerdict(checkIds, input, keeps) ?? kindVerdict(claim, input);
        // A requirement to keep reads "behaviour unchanged" when a linked test passed on the original code; one a linked test failed on there reads as any other.
        const unchanged = keeps && input.proofItems.some((item) => checkIds.includes(item.checkId) && item.verdict === "does_not_prove");
        const decided = early === undefined ? reviewVerdict(claim.claimId, checkIds, input, unchanged ? "test_unchanged_passes_both" : "test_failed_before_passes_now") : { verdict: early };
        verdicts.push({ claimId: claim.claimId, ...decided.verdict, checkIds, ...(decided.review === undefined ? {} : { review: decided.review }) });
    }
    return verdicts;
}
