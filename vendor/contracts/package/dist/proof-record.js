// ONE-PLAN 1210 (PLAN.md section 5.5, Appendix A.4): the proof record. Code writes one per task; the task page, the pull request body and the GitHub check render it. Every claim (a
// requirement) links to its evidence, and the "Not checked" list says honestly what was not checked and why (P5). The level is DERIVED from the requirements (`proofLevelFor`), so
// "Ready to merge" beside "0 of 2 proven" cannot be rendered. Display contract, read TOLERANTLY (P4). Pure zod, browser-safe.
import { z } from "zod";
import { SignInMarkSchema } from "./sign-in-mark.js";
import { TaskViewActionSchema } from "./task-view-action.js";
import { TestReviewVerdictSchema } from "./test-review-verdict.js";
import { BrowserTraceSchema } from "./browser-evidence-trace.js";
import { listOf, maybe, shortText } from "./tolerant-read.js";
export const PROOF_LEVELS = ["proven", "partly_proven", "not_proven", "could_not_run"];
export const REQUIREMENT_STATUSES = ["proven", "not_proven", "not_checked"];
/** `failing_before` only when a stored baseline exists (M6a); before that a failure reads "failed (not told apart from old failures)". */
export const CHECK_RESULTS = ["pass", "fail", "failing_before", "could_not_run"];
export const EVIDENCE_KINDS = ["check", "picture", "file", "browser", "log", "link"];
export const EvidenceRefSchema = z.looseObject({ kind: z.enum(EVIDENCE_KINDS), label: shortText(120), link: z.string().max(2048) });
/**
 * HOW a requirement was proven (owner 2026-12-10): every "Proven" says it, on every surface, in the words of `PROVEN_BY_WORDS`. A real browser check run signed in, a real browser check run signed out, a test that renders as a role with a mocked
 * session ("sign-in simulated"), a plain test, or (the WEAKEST, last) reading the file's contents for a requirement about a document's or file's text. Written once by the code that proves the requirement, so the words
 * come from data. The order is strongest first. `browser-signed-in-standin` is a signed-in browser check that signed in through a Rovara stand-in for a hosted sign-in service (the requirement then carries `signIn`): weaker than a
 * real signed-in check, and it says so. `change-files` (DEEP-CHECK-1220 Issue 2d, owner 12-20) is a placement requirement shown by the change's own file list ("Proven: the change adds <path>", the path from `placedPaths`): it says only where a
 * file is, so it sits just above reading a file's contents, which stays the weakest. A reader built before it drops the unknown method, and the requirement then reads not proven (never a false Proven).
 */
export const PROVEN_BY = ["browser-signed-in", "browser-signed-in-standin", "browser-signed-out", "test-simulated-sign-in", "test", "prompt-check", "run-record", "change-files", "file-read"];
/**
 * The four states a person meets on every surface (ONE-PLAN 1210 UX): Proven (how), Not proven (why), Couldn't check (why), Failed. Every internal state maps to one of them (`shownProofStateOf`, proof-words.ts); the internal codes
 * (`status`, the proof levels, the table's results) are unchanged. Defined here so the record can carry it; the words and the mapping are in proof-words.ts.
 * DEEP-CHECK 1220 Issue 3: a fifth, `checking`, is a requirement whose result is not in yet (its checks are still running, or the review or picture check it waits on has not landed). It is never a final outcome: Couldn't check is
 * said only once a check could not run. Its `status` stays what it was (never `proven`), so a reader that does not know `checking` (the tolerant read drops it) reads the status, never a false Proven; Merge counts it as it always did.
 */
export const PROOF_SHOWN_STATES = ["proven", "not_proven", "could_not_check", "failed", "checking"];
const count = z.number().int().nonnegative();
const beforeAfter = z.looseObject({ before: count, after: count });
const TestReviewSchema = z.union([z.object({ ran: z.literal(true), verdict: TestReviewVerdictSchema }).strict(), z.object({ ran: z.literal(false), failure: z.string().min(1).max(40) }).strict()]);
const RequirementSchema = z.looseObject({ id: z.string().min(1).max(128), text: shortText(500), status: z.enum(REQUIREMENT_STATUSES), evidence: listOf(EvidenceRefSchema, 20), provenBy: maybe(z.enum(PROVEN_BY)), placedPaths: maybe(z.array(shortText(200)).max(5)), placedEdited: maybe(z.literal(true)), signIn: maybe(SignInMarkSchema), testReview: maybe(TestReviewSchema), state: maybe(z.enum(PROOF_SHOWN_STATES)), reason: maybe(shortText(300)), reviewerWords: maybe(shortText(200)), notes: listOf(shortText(300), 5).transform((notes) => (notes.length === 0 ? undefined : notes)), reviewPending: maybe(z.literal(true)), picturePending: maybe(z.literal(true)), measurePending: maybe(z.literal(true)), implementationDetail: maybe(z.literal(true)) });
const CheckSchema = z.looseObject({ name: shortText(120), command: maybe(shortText(1000)), result: z.enum(CHECK_RESULTS), reason: maybe(shortText(300)), link: z.string().max(2048), coversNoRequirement: maybe(z.literal(true)), notes: listOf(shortText(300), 5).transform((notes) => (notes.length === 0 ? undefined : notes)) });
const PictureTraceSchema = z.looseObject({ before: BrowserTraceSchema, after: BrowserTraceSchema });
const PictureSchema = z.looseObject({
    page: shortText(300), before: maybe(z.string().max(2048)), after: z.string().max(2048), consoleErrors: beforeAfter, failedRequests: beforeAfter,
    signedInAs: maybe(shortText(80)), bytes: maybe(beforeAfter), capturedAt: maybe(z.string().max(64)), trace: maybe(PictureTraceSchema),
});
const NotCheckedSchema = z.looseObject({ what: shortText(200), why: shortText(300), fix: maybe(TaskViewActionSchema) });
const ShownCountsSchema = z.looseObject({ total: count, proven: count, notProven: count, couldNotCheck: count, failed: count, checking: maybe(count) });
export const SummaryLineSchema = z.looseObject({ counts: ShownCountsSchema, changed: maybe(shortText(300)), safe: shortText(400), tone: z.enum(["safe", "check", "blocked"]) });
const CandidateSchema = z.looseObject({ repos: listOf(z.string().max(256), 50), files: count, plus: count, minus: count, setupFilesExcluded: count });
/** Tolerant: a malformed requirement, check, picture or gap is dropped, not the whole proof. The level is required (a proof without a level is not a proof). */
export const ProofSummarySchema = z.looseObject({
    level: z.enum(PROOF_LEVELS),
    requirements: listOf(RequirementSchema, 50),
    checks: listOf(CheckSchema, 100),
    pictures: listOf(PictureSchema, 30),
    notChecked: listOf(NotCheckedSchema, 50),
    candidate: maybe(CandidateSchema),
    summary: maybe(SummaryLineSchema),
    aiBehaviour: maybe(z.string().min(1).max(300)),
    testProof: listOf(shortText(300), 5).transform((lines) => (lines.length === 0 ? undefined : lines)),
    // Kept loose here (the view's own schema reaches the prompt-change detector, which is not browser-safe): a reader parses it with `PromptChecksViewSchema` (prompt-checks-view.ts).
    promptChecks: maybe(z.custom((value) => typeof value === "object" && value !== null && !Array.isArray(value))),
    earlierVersion: maybe(z.literal(true)),
});
export const ProofRecordSchema = ProofSummarySchema;
/** What a view shows when the proof it was sent does not read: nothing proven, nothing claimed. Never a false "proven". */
export const EMPTY_PROOF = Object.freeze({ level: "not_proven", requirements: [], checks: [], pictures: [], notChecked: [] });
/**
 * The level, derived from the requirements and the checks (section 5.5): every requirement proven is `proven`; some is `partly_proven`; none proven and no check could run
 * (or no check at all and nothing to prove) is `could_not_run`; otherwise `not_proven`. No requirements and at least one passing check, none failing, is still not `proven`:
 * a claim needs a requirement. A failed check always makes it `not_proven` (the change broke something), whatever else is proven: nothing is "Proven" or "Partly proven" beside a failing check.
 */
export function proofLevelFor(requirements, checks) {
    if (checks.some((check) => check.result === "fail"))
        return "not_proven";
    const proven = requirements.filter((requirement) => requirement.status === "proven").length;
    if (requirements.length > 0 && proven === requirements.length)
        return "proven";
    if (proven > 0)
        return "partly_proven";
    const ran = checks.some((check) => check.result !== "could_not_run");
    return ran ? "not_proven" : "could_not_run";
}
