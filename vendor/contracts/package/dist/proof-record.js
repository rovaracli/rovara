// ONE-PLAN 1210 (PLAN.md section 5.5, Appendix A.4): the proof record. Code writes one per task; the task page, the pull request body and the GitHub check render it. Every claim (a
// requirement) links to its evidence, and the "Not checked" list says honestly what was not checked and why (P5). The level is DERIVED from the requirements (`proofLevelFor`), so
// "Ready to merge" beside "0 of 2 proven" cannot be rendered. Display contract, read TOLERANTLY (P4). Pure zod, browser-safe.
import { z } from "zod";
import { TaskViewActionSchema } from "./task-view-action.js";
import { listOf, maybe, shortText } from "./tolerant-read.js";
export const PROOF_LEVELS = ["proven", "partly_proven", "not_proven", "could_not_run"];
export const REQUIREMENT_STATUSES = ["proven", "not_proven", "not_checked"];
/** `failing_before` only when a stored baseline exists (M6a); before that a failure reads "failed (not told apart from old failures)". */
export const CHECK_RESULTS = ["pass", "fail", "failing_before", "could_not_run"];
export const EVIDENCE_KINDS = ["check", "picture", "file", "browser", "log", "link"];
export const EvidenceRefSchema = z.looseObject({ kind: z.enum(EVIDENCE_KINDS), label: shortText(120), link: z.string().max(2048) });
const count = z.number().int().nonnegative();
const beforeAfter = z.looseObject({ before: count, after: count });
const RequirementSchema = z.looseObject({ id: z.string().min(1).max(128), text: shortText(500), status: z.enum(REQUIREMENT_STATUSES), evidence: listOf(EvidenceRefSchema, 20) });
const CheckSchema = z.looseObject({ name: shortText(120), command: maybe(shortText(1000)), result: z.enum(CHECK_RESULTS), reason: maybe(shortText(300)), link: z.string().max(2048) });
const PictureSchema = z.looseObject({ page: shortText(300), before: maybe(z.string().max(2048)), after: z.string().max(2048), consoleErrors: beforeAfter, failedRequests: beforeAfter });
const NotCheckedSchema = z.looseObject({ what: shortText(200), why: shortText(300), fix: maybe(TaskViewActionSchema) });
const CandidateSchema = z.looseObject({ repos: listOf(z.string().max(256), 50), files: count, plus: count, minus: count, setupFilesExcluded: count });
/** Tolerant: a malformed requirement, check, picture or gap is dropped, not the whole proof. The level is required (a proof without a level is not a proof). */
export const ProofSummarySchema = z.looseObject({
    level: z.enum(PROOF_LEVELS),
    requirements: listOf(RequirementSchema, 50),
    checks: listOf(CheckSchema, 100),
    pictures: listOf(PictureSchema, 30),
    notChecked: listOf(NotCheckedSchema, 50),
    candidate: maybe(CandidateSchema),
});
export const ProofRecordSchema = ProofSummarySchema;
/** What a view shows when the proof it was sent does not read: nothing proven, nothing claimed. Never a false "proven". */
export const EMPTY_PROOF = Object.freeze({ level: "not_proven", requirements: [], checks: [], pictures: [], notChecked: [] });
/**
 * The level, derived from the requirements and the checks (section 5.5): every requirement proven is `proven`; some is `partly_proven`; none proven and no check could run
 * (or no check at all and nothing to prove) is `could_not_run`; otherwise `not_proven`. No requirements and at least one passing check, none failing, is still not `proven`:
 * a claim needs a requirement.
 */
export function proofLevelFor(requirements, checks) {
    const proven = requirements.filter((requirement) => requirement.status === "proven").length;
    if (requirements.length > 0 && proven === requirements.length)
        return "proven";
    if (proven > 0)
        return "partly_proven";
    const ran = checks.some((check) => check.result !== "could_not_run");
    return ran ? "not_proven" : "could_not_run";
}
