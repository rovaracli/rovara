import type { ReactNode } from "react";
import { TESTING_REASON_TEXT, TESTING_RESULT_LABELS, agentRerunOutcome, agentRerunSentence } from "@agentx/contracts/web";
import { StatusPill } from "../../design/StatusDot.js";
import { AmberNotice } from "../../design/AmberNotice.js";
import { VisibleText } from "../../design/VisibleText.js";
import type { ReadTask } from "./workspace-types.js";
import { ALREADY_FAILING_WORDS, AddSecretButtons, couldntRunWords } from "./CheckReason.js";

type RecordedResult = { status: string; broken?: true | undefined; programNotFound?: true | undefined; neverStarted?: true | undefined; alreadyFailing?: true | undefined; reason?: string | undefined };
/** A recorded result that could not run (Code API 1.36 `reason`, or the older marks): the code is not at fault, so it is never drawn as Failed. */
const couldNotRun = (result: RecordedResult): boolean => result.status === "UNKNOWN" || result.status === "FAILED" && result.alreadyFailing !== true && (result.broken === true || result.programNotFound === true || result.neverStarted === true || result.reason !== undefined);
const failedResult = (result: RecordedResult): boolean => result.status === "FAILED" && result.alreadyFailing !== true && !couldNotRun(result);
/** One recorded result in words: Passed, Failed, "Couldn't run: <why>" or "Already failing before this change". */
export function recordedResultWords(result: RecordedResult): string {
 return result.status === "PASS" ? "Passed" : result.status === "FAILED" && result.alreadyFailing === true ? ALREADY_FAILING_WORDS : couldNotRun(result) ? (result.reason === undefined ? "Couldn't run" : couldntRunWords(result.reason)) : result.status === "FAILED" ? "Failed" : "Status unavailable";
}

const RESULT_TONE = { verified: "ok", code_failed: "bad", partially_verified: "wait", blocked_by_environment: "idle" } as const;
const RESULT_SUMMARY = { verified: "Every required check passed.", code_failed: "At least one check failed on this change.", partially_verified: "Some planned proof is still missing.", blocked_by_environment: "A required check could not give a result because of the test environment." } as const;
const PROOF_RESULT = { proven: "Proven", passed: "Passed", failed: "Failed", partly_tested: "Partly tested", not_tested: "Not tested" } as const;

/** Whether the task's change was not verified at all: no check was selected and Rovara reran no test (the one case that reads "Not verified"). */
export function taskNotVerified(task: ReadTask): boolean {
 const candidate = task.workflow?.candidate, verification = task.workflow?.verification, testing = task.testing;
 const current = candidate !== undefined && verification !== undefined && verification.candidateDigest === candidate.digest;
 const rerun = current ? agentRerunOutcome(verification) : "none";
 return testing !== undefined ? testing.reasons.includes("no_checks_ran") && rerun === "none" : current && verification.reviewOnly === true && rerun === "none";
}

/** A read-only summary of the check outcome and proof facts already served for this task. */
export function TaskCheckOutcomeView({ task, showProof = true, testingDetails }: { task: ReadTask; showProof?: boolean; testingDetails?: ReactNode }) {
 const workflow = task.workflow, candidate = workflow?.candidate, verification = workflow?.verification;
 const testing = task.testing;
 const verificationCurrent = candidate !== undefined && verification !== undefined && verification.candidateDigest === candidate.digest;
 const earlier = testing === undefined && verification !== undefined && candidate !== undefined && verification.candidateDigest !== candidate.digest;
 const verificationFailed = verificationCurrent && verification.results.some(failedResult);
 const verificationUnavailable = verificationCurrent && verification.results.some(couldNotRun);
 const verificationResult = !verificationCurrent || verification.reviewOnly === true ? undefined : verificationFailed ? "code_failed" : verificationUnavailable ? "blocked_by_environment" : verification.results.length > 0 && verification.results.every(result => result.status === "PASS") ? "verified" : verification.results.length > 0 && verification.results.every(result => result.status === "PASS" || result.alreadyFailing === true) ? "partially_verified" : undefined;
 const alreadyOnly = verificationCurrent && verification.results.some(entry => entry.alreadyFailing === true);
 const result = testing === undefined ? verificationResult : testing.result === "unknown" ? undefined : testing.result;
 // Never quietly unverified: no check was selected, but Rovara may have reran the tests the builder found and ran. Only when it reran none is the task "Not verified".
 const rerun = verificationCurrent ? agentRerunOutcome(verification) : "none", rerunWords = verificationCurrent ? agentRerunSentence(verification) : undefined;
 const noChecks = testing !== undefined ? testing.reasons.includes("no_checks_ran") && rerun === "none" : verificationCurrent && verification.reviewOnly === true && rerun === "none";
 const rerunDone = !earlier && rerunWords !== undefined && (testing === undefined || testing.reasons.includes("no_checks_ran") || testing.result !== "verified");
 const title = earlier ? "Earlier check results" : noChecks ? "Not verified" : rerun === "partly" ? "Partly verified" : rerun === "failed" ? "Not verified" : result === undefined ? "Check results unavailable" : result === "blocked_by_environment" ? "Couldn't run" : TESTING_RESULT_LABELS[result];
 const tone = earlier ? "idle" : noChecks || rerun === "partly" || rerun === "failed" ? "wait" : result === undefined ? "idle" : RESULT_TONE[result];
 const currentHead = candidate?.repositories ?? [];

 return <article className="rv-card" aria-label="Check outcome" data-testid="task-check-outcome">
  <div className="rv-section-head">
   <h2>{title}</h2>
   {!noChecks && <StatusPill tone={tone} label={earlier ? "Earlier code" : rerun === "partly" ? "Partly verified" : rerun === "failed" ? "Not verified" : result === undefined ? "Status unavailable" : result === "blocked_by_environment" ? "Could not run" : TESTING_RESULT_LABELS[result]} />}
  </div>
  {earlier ? <p className="rv-muted">These check results are for an earlier candidate and are not matched to the current code.</p>
   : noChecks ? <AmberNotice testId="task-not-verified"><p style={{ margin: 0, fontSize: "var(--mantine-font-size-md, 1rem)" }}>Rovara found no tests or checks it could run for this change and the builder ran none, so nothing was run automatically. Review the code with that in mind.</p></AmberNotice>
   : rerunDone ? <p data-testid="task-rerun"><VisibleText text={rerunWords ?? ""} /></p>
   : result === "partially_verified" && testing === undefined && alreadyOnly ? <p data-testid="task-already-failing">Every check passed or was already failing before this change.</p>
   : result !== undefined ? <p>{RESULT_SUMMARY[result]}</p>
   : testing !== undefined ? <p>The check result is not available in a format this screen recognizes.</p>
   : <p>No check result is available for the current candidate.</p>}

  {!earlier && currentHead.length > 0 && <section aria-label="Current head">
   <h3>Current head</h3>
   <ul className="rv-check-results">{currentHead.map(repository => <li key={repository.repositoryId}><VisibleText text={repository.repositoryId} /><span className="mono">{repository.commitSha.slice(0, 12)}</span></li>)}</ul>
  </section>}

  {testingDetails ?? (!earlier && (testing !== undefined && testing.rows.length > 0 || testing === undefined && verificationCurrent && verification.results.length > 0) && <section aria-label="Check results">
   <h3>Checks</h3>
   <ul className="rv-check-results">{testing !== undefined ? testing.rows.map((row, index) => <li key={row.label + ":" + String(index)}><VisibleText text={row.label} /><span><VisibleText text={row.status === "blocked" ? (row.detail === undefined ? "Couldn't run" : couldntRunWords(row.detail)) : row.status === "failed" ? "Failed" : row.status === "passed" ? "Passed" : row.status === "known_failing" ? ALREADY_FAILING_WORDS : row.status === "pending" ? "Pending" : row.status === "not_run" ? "Not run" : "Status unavailable"} /></span>{row.status === "blocked" && <AddSecretButtons reason={row.detail} project={task.project} />}</li>) : (verification?.results ?? []).map((row, index) => <li key={row.checkId + ":" + String(index)}><VisibleText text={row.checkId} /><span><VisibleText text={recordedResultWords(row)} /></span><AddSecretButtons reason={row.reason} project={task.project} /></li>)}</ul>
  </section>)}

  {!verificationCurrent && verification !== undefined && testing === undefined && <section aria-label="Earlier recorded checks">
   <h3>Recorded checks for earlier candidate</h3>
   <p>These checks have not been matched to the current code.</p>
   <ul className="rv-check-results">{verification.results.map((row, index) => <li key={row.checkId + ":" + index}><VisibleText text={row.checkId} /><span><VisibleText text={recordedResultWords(row)} /></span></li>)}</ul>
  </section>}

  {!earlier && testing?.reasons.map(reason => <p className="rv-muted" key={reason}><VisibleText text={reason === "unknown" ? "Reason unavailable" : TESTING_REASON_TEXT[reason]} /></p>)}

  {!earlier && task.verificationReport?.failed.map((item, index) => <p key={item.label + ":" + String(index)}><b><VisibleText text={item.label} />:</b> <VisibleText text={item.summary} /></p>)}

  {showProof && !earlier && task.proofTable !== undefined && <section aria-label="Proof details">
   {task.proofTable.rows.length > 0 && <><h3>Proof</h3><ul className="rv-check-results">{task.proofTable.rows.map(row => <li key={row.claimId}><VisibleText text={row.requirement} /><span>{row.result === "unknown" ? "Status unavailable" : PROOF_RESULT[row.result]}</span></li>)}</ul></>}
   {task.proofTable.testProofLines.length > 0 && <ul className="rv-proof-lines">{task.proofTable.testProofLines.map((line, index) => <li key={index}><VisibleText text={line} /></li>)}</ul>}
   {task.proofTable.notTested.length > 0 && <><h3>What wasn't tested</h3><ul className="rv-not-tested">{task.proofTable.notTested.map((item, index) => <li key={item.kind + ":" + item.id + ":" + String(index)}><VisibleText text={item.text + " (" + item.reason + ")"} /></li>)}</ul></>}
  </section>}
 </article>;
}
