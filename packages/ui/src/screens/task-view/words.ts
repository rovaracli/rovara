// ONE-PLAN 1210 (PLAN.md 5.3, 7.2, Appendix C.1 and C.2): how the task page SAYS what Code's task view already decided. Nothing here chooses a status, an action or who must move (P1): each
// function turns one field of the view into words, and the six status words are the only status words the page uses. Pure, so the list, the page and the tests share one table.
import { PROOF_SHOWN_WORDS, earlierVersionWords, mergeDecidingCounts, proofCountLine, mergeProofStandingOf, STAGE_LABEL, STAGE_ORDER, statusWordOf, proofReasonOf, shownProofStateOf, type NotCheckedItem, type OneTaskView, type ProofCheck, type ProofLevel, type ProofRequirement, type ProofShownState, type ProofSummary, type StopFixer, type TaskSourceKind, type TaskViewStage } from "@agentx/contracts/web";

/** The hue a status is drawn in. Status colour only for status; red only for a stop THIS reader can fix (7.11); a person-closed task is neutral. */
export type StatusTone = "neutral" | "attention" | "ok" | "bad";
export function statusTone(view: Pick<OneTaskView, "status" | "outcome" | "move">): StatusTone {
 if (view.status === "needs_you") return "attention";
 if (view.status === "done") return view.outcome === "closed" ? "neutral" : "ok";
 if (view.status === "stopped") return view.move.who === "you" ? "bad" : "neutral";
 return "neutral";
}

/** The status colour of a tone (colour is never alone: every tone also has its words). */
export const TONE_COLOR: Record<string, string | undefined> = { attention: "var(--rv-status-needs-you)", ok: "var(--rv-status-done)", bad: "var(--rv-status-failed)" };

/** Who a gate or a stop waits on, as a phrase ("an admin", "Dana"), from the view's `move`. Undefined when it is this reader, Rovara or nobody. */
export function waitingOn(move: OneTaskView["move"]): string | undefined {
 if (move.who === "person") return move.person?.name;
 if (move.who === "role") return move.role;
 return undefined;
}

/** The status line as the pill shows it: "Done · Merged", "Stopped · a check still fails" (the stop's short reason), "Stopped · waiting on an admin", "Waiting on Dana", or the word alone. */
export function statusLine(view: Pick<OneTaskView, "status" | "outcome" | "move"> & { stop?: Pick<NonNullable<OneTaskView["stop"]>, "short"> | undefined }): string {
 // The word is Code's one status vocabulary (`statusWordOf`), the same on the web, in Slack, in Linear and by email; only the stop's reason and who is waited on are added here.
 const word = statusWordOf(view);
 if (view.status === "done" && view.outcome !== undefined) return word;
 // A stop says why in the pill ("Stopped · a check still fails", mock 09): Code's own short reason, as sent.
 const why = view.status === "stopped" ? view.stop?.short?.trim() : undefined;
 if (why !== undefined && why !== "") return `${word} · ${why}`;
 const other = waitingOn(view.move);
 if (view.status === "stopped" && other !== undefined) return `${word} · waiting on ${other}`;
 if (view.status === "waiting" && other !== undefined) return `Waiting on ${other}`;
 return word;
}

/** The four stages, in order (7.6: "Four stages, one row"), named by Code's one step table (`STAGE_LABEL`: Plan, Build, Proof, Pull request) so the page, Slack and Linear say the same words. `done` is the end, not a stage of its own. */
export const STAGES: ReadonlyArray<{ stage: Exclude<TaskViewStage, "done">; label: string }> = STAGE_ORDER.map(stage => ({ stage, label: STAGE_LABEL[stage] }));
export type StageMark = "done" | "current" | "stopped" | "next";
/** Each stage's mark, from the view's stage and status alone: before the current stage done, the current one current (or stopped), after it next; a done task has every stage done. */
export function stageMarks(view: Pick<OneTaskView, "stage" | "status" | "reached">): StageMark[] {
 // A finished task ticks only the steps it reached (Code's `reached`, Code API 1.48): one closed at its plan never built anything. An older Code says none, and every step is ticked as before.
 if (view.stage === "done") {
  const reached = view.reached, upTo = STAGES.findIndex(entry => entry.stage === reached);
  return STAGES.map((_, index) => (upTo < 0 || index <= upTo ? "done" : "next"));
 }
 const at = STAGES.findIndex(entry => entry.stage === view.stage);
 return STAGES.map((_, index) => (index < at ? "done" : index > at ? "next" : view.status === "stopped" ? "stopped" : "current"));
}
export const STAGE_MARK_WORDS: Readonly<Record<StageMark, string>> = { done: "done", current: "now", stopped: "stopped here", next: "not yet" };

/**
 * Where the task came from, as a person says it. The five kinds that were always there keep their own words; any other source (Jira, and every source added after it) is said by the name Code gives it (`source.label`, one display name:
 * "in Jira"). A kind a newer Code adds with no name (read as "unknown") is left out rather than guessed.
 */
export function sourceWords(source: { kind: TaskSourceKind | "unknown"; label?: string | undefined } | TaskSourceKind | "unknown"): string | undefined {
 const kind = typeof source === "string" ? source : source.kind, label = typeof source === "string" ? undefined : source.label?.trim();
 const known = ({ web: "on the web", slack: "in Slack", linear: "in Linear", github: "on GitHub", api: "through the API" } as Record<string, string>)[kind];
 if (known !== undefined && !(kind === "api" && label !== undefined && label !== "" && label !== "API")) return known;
 return label === undefined || label === "" ? undefined : `in ${label}`;
}

/** Dollars with cents, tabular. */
export const usd = (value: number): string => "$" + value.toFixed(2);
/** "$0.62 of $5.00", or undefined when the view carried no cost (a malformed cost is left out, never guessed). */
export function moneyLine(cost: OneTaskView["cost"]): string | undefined {
 return cost === undefined ? undefined : `${usd(cost.spentUsd)} of ${usd(cost.limitUsd)}`;
}

/** The words a person meets on every surface (Code's `PROOF_SHOWN_WORDS`, read as sent): Proven, Not proven, Couldn't check, Failed, and Checking while results are still coming in. "Partly proven" is no longer a word: a record some of whose requirements are proven reads by its counts. */
export const PROOF_WORDS: Readonly<Record<ProofShownState, string>> = PROOF_SHOWN_WORDS;

const plural = (count: number, one: string, many: string): string => `${String(count)} ${count === 1 ? one : many}`;
/** The state of one requirement: Code's own `state` when it says (a newer Code), else read from the record's `status` (an older Code: `not_checked` and `not_proven` are both Not proven). */
export const shownStateOf = (requirement: Pick<ProofRequirement, "status" | "state">): ProofShownState => requirement.state ?? shownProofStateOf(requirement.status);
/** The proof level in the four words (a partly proven or a not proven record both read Not proven). */
export const levelWord = (level: ProofLevel): string => PROOF_SHOWN_WORDS[shownProofStateOf(level)];

/** How many requirements are in each of the five states (`checking`: the result is not in yet, never "couldn't check"). Every numbered line counts, a sub-requirement like any other (owner 2026-12-11). */
export type ProofCounts = Readonly<Record<ProofShownState, number>> & { total: number };
export function proofCounts(proof: Pick<ProofSummary, "requirements">): ProofCounts {
 const counts: Record<ProofShownState, number> = { proven: 0, not_proven: 0, could_not_check: 0, failed: 0, checking: 0 };
 for (const requirement of proof.requirements) counts[shownStateOf(requirement)] += 1;
 return { ...counts, total: proof.requirements.length };
}
/**
 * The counts the page's proof lines read (owner 2026-12-14): where the implementation details are ALL that is not proven, Code's merge standing leaves them out of the count (`mergeDecidingCounts`, the one reading the merge card's "Ready to merge · 5 of 5 behaviours proven (1 implementation detail not proven)" and the merge door take), and says how many they are,
 * so the page's line agrees with the card. Every row still reads its own state in the list. Anywhere else the count is every row, as before.
 */
export function decidingCountsOf(proof: ProofSummary): { counts: ProofCounts; details: number } {
 if ((mergeProofStandingOf(proof).detailsNotProven ?? 0) === 0) return { counts: proofCounts(proof), details: 0 };
 const deciding = mergeDecidingCounts(proof);
 return { counts: { proven: deciding.proven, not_proven: deciding.notProven, could_not_check: deciding.couldNotCheck, failed: deciding.failed, checking: 0, total: deciding.total }, details: deciding.detailsNotProven };
}
/** "1 implementation detail not proven", said beside the count that leaves it out; empty when there are none. */
export const detailsNotProvenWords = (details: number): string => (details === 0 ? "" : `${String(details)} implementation ${details === 1 ? "detail" : "details"} not proven`);
/** "1 failed · 1 not proven · 1 checking · 1 couldn't check", the states that are not Proven, those with a count, in the order a reader looks for trouble first; empty when every requirement is proven. Checking is a result not in yet, never "couldn't check". */
export function otherCountsLine(counts: ProofCounts, joiner = " · "): string {
 return [counts.failed > 0 ? `${String(counts.failed)} failed` : undefined, counts.not_proven > 0 ? `${String(counts.not_proven)} not proven` : undefined, counts.checking > 0 ? `${String(counts.checking)} ${PROOF_SHOWN_WORDS.checking.toLowerCase()}` : undefined, counts.could_not_check > 0 ? `${String(counts.could_not_check)} couldn't check` : undefined].filter((part): part is string => part !== undefined).join(joiner);
}
/**
 * The proof in one line: "Proven 4 of 5 · 1 couldn't check", "Proven 2 of 5 · 1 failed · 1 not proven · 1 couldn't check". With no requirements, the level's word. While any result is not in yet it is Code's own count line
 * ("Still checking: results for 6 of 8 requirements · 4 proven by test · 2 not proven"), so the rows still being checked are never counted as "couldn't check".
 */
export function proofLine(proof: ProofSummary): string {
 const { counts, details } = decidingCountsOf(proof);
 if (counts.total === 0) return levelWord(proof.level);
 if (counts.checking > 0) return proofCountLine(proof);
 const line = [`${PROOF_SHOWN_WORDS.proven} ${String(counts.proven)} of ${String(counts.total)}`, otherCountsLine(counts), detailsNotProvenWords(details)].filter(part => part !== "").join(" · ");
 // CW-C 1220: while a fix round builds, Code marks the record as the last version's; the counts are said as that, never as where the task stands.
 return proof.earlierVersion === true ? earlierVersionWords(line) : line;
}
/** The tone of the proof banner: red when any requirement failed, neutral while results are still coming in (nothing is wrong yet), green when all are proven, amber otherwise. */
export const proofTone = (proof: ProofSummary): "ok" | "bad" | "attention" | "neutral" => {
 const { counts } = decidingCountsOf(proof);
 if (counts.total === 0) return "neutral";
 return counts.failed > 0 ? "bad" : counts.checking > 0 ? "neutral" : counts.proven === counts.total ? "ok" : "attention";
};
/** "2 things not checked", or undefined when the list is empty. */
export const notCheckedLine = (items: readonly NotCheckedItem[]): string | undefined => (items.length === 0 ? undefined : `${plural(items.length, "thing", "things")} not checked`);

/** A requirement's number as the plan gave it ("1", "1.1"): Code's id when it is one, else its place in the list (an older Code has no plan number on the proof rows). */
const PLAN_NUMBER = /^\d+(?:\.\d+)*$/u;
export const requirementNumber = (requirement: Pick<ProofRequirement, "id">, index: number): string => (PLAN_NUMBER.test(requirement.id) ? requirement.id : String(index + 1));
/** A sub-requirement ("1.1") sits inside its parent's row. */
export const isSubNumber = (number: string): boolean => number.includes(".");
/** "1", "1, 1.1 and 2": numbers said as a list. */
export function numberList(numbers: readonly string[]): string {
 if (numbers.length <= 1) return numbers.join("");
 return `${numbers.slice(0, -1).join(", ")} and ${numbers[numbers.length - 1]!}`;
}
/** A sentence with its full stop. */
export const stopped = (words: string): string => (/[.!?]$/u.test(words) ? words : `${words}.`);

/** One check's result in plain words. Without a stored baseline Code sends `fail` for an old failure too: its `reason` says so. */
export const CHECK_WORDS: Readonly<Record<ProofCheck["result"], string>> = { pass: "Passed", fail: "Failed", failing_before: "Failing before", could_not_run: "Couldn't run" };
/** "Passed 4 · Failing before 1 · Couldn't run 0", in the order a reader looks for trouble last. */
export function checkCounts(checks: readonly ProofCheck[]): string {
 const count = (result: ProofCheck["result"]) => checks.filter(check => check.result === result).length;
 const parts = [`Passed ${String(count("pass"))}`];
 if (count("fail") > 0) parts.push(`Failed ${String(count("fail"))}`);
 if (count("failing_before") > 0) parts.push(`Failing before ${String(count("failing_before"))}`);
 parts.push(`Couldn't run ${String(count("could_not_run"))}`);
 return parts.join(" · ");
}

/**
 * Who can fix a stop, said for this reader: "you" when the view says the move is this reader's, else the role in plain words. Given the stop, a Rovara fault that carries no reference to send (`incidentRef` absent), and a spending-limit stop
 * (COMPANY_LIMIT_REACHED, which no retry can pass and which is never a Rovara fault), say just "Rovara": nothing retries first and there is no reference to send. Without the stop the words are the older ones.
 */
export function fixerWords(fixer: StopFixer, move: OneTaskView["move"], stop?: { code?: string | undefined; incidentRef?: string | undefined }): string {
 const plainRovara = stop !== undefined && (stop.incidentRef === undefined || stop.code === "COMPANY_LIMIT_REACHED");
 // A fault on Rovara's side is Rovara's to fix whoever holds the Retry button (the reader presses it, but cannot fix it): never "you" (beta 12-13, M5).
 if (fixer === "rovara") return plainRovara ? "Rovara" : move.who === "you" ? "Rovara. You can retry; if it stops again, send us the reference" : "Rovara (it retries first)";
 if (move.who === "you") return "you";
 return ({ requester: "the person who asked", admin: "an admin", owner: "the company owner", rovara: "Rovara (it retries first)", outside: "someone outside Rovara, on GitHub" } as const)[fixer];
}

/** The words for the stops of the company's own AI account (B5, Code #2230): not shown for any other stop. */
export const OWN_ACCOUNT_STOP_WORDS = Object.freeze({
 /** The held pause (an OpenRouter or unexpected-write stop, or an old company-wide row): only Rovara's team clears it, so no Continue clears it from here. */
 held: "Rovara's team will clear this.",
 /** The project's pause, read by someone Code does not let clear it (a member): no call is made from here. */
 askAdmin: "Ask a company owner or admin to choose Continue.",
 /** The project's pause, read by a company owner or admin: their Continue clears it (through Rovara, audited) and resumes the step. */
 adminContinues: "Your Continue clears this pause for the whole project, then resumes this step.",
});
/**
 * The line a stop of the company's own AI account adds under its cause (B5): the held pause is Rovara's team's to clear; the project's pause is cleared by a company owner's or admin's Continue, which goes through Rovara
 * (Code's action door, `step.retry`). Whether this reader may clear it is Code's to say (the Continue it sends is allowed or not): a reader it locks is told whom to ask. Undefined for every other stop.
 */
export function ownAccountStopLine(stop: { code?: string | undefined; params?: Readonly<Record<string, unknown>> | undefined; action?: { id?: string; allowed?: boolean } | undefined } | undefined): string | undefined {
 if (stop?.code !== "COMPANY_LIMIT_REACHED") return undefined;
 const state = stop.params?.["state"];
 if (state === "customer_source_held") return OWN_ACCOUNT_STOP_WORDS.held;
 if (state !== "customer_source") return undefined;
 return stop.action?.id === "step.retry" && stop.action.allowed === true ? OWN_ACCOUNT_STOP_WORDS.adminContinues : OWN_ACCOUNT_STOP_WORDS.askAdmin;
}

/** "Rovara tried twice." for a stop that carries its attempts; nothing for one or none. */
export function attemptsLine(attempts: number | undefined): string | undefined {
 if (attempts === undefined || attempts < 2) return undefined;
 return `Rovara tried ${attempts === 2 ? "twice" : `${String(attempts)} times`}.`;
}

/** A time as "25 min ago" under a day, else the date in the reader's zone (copy rule 4). The time is the view's `updatedAt`: when the thing happened, never when the page read it (rule 5). */
export function agoWords(iso: string | number, now: Date = new Date()): string {
 const at = typeof iso === "number" ? iso : Date.parse(iso);
 if (Number.isNaN(at)) return "";
 const minutes = Math.max(0, Math.round((now.getTime() - at) / 60_000));
 if (minutes < 1) return "just now";
 if (minutes < 60) return `${String(minutes)} min ago`;
 if (minutes < 24 * 60) return `${String(Math.round(minutes / 60))} h ago`;
 return new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** The proof line is worth showing beside the action: from Build on, or whenever the record has something in it. A plan waiting for approval has nothing proven yet, and says so by saying nothing. */
export const showsProof = (view: Pick<OneTaskView, "stage" | "proof">): boolean =>
 view.stage === "proof" || view.stage === "pull_request" || view.stage === "done" || view.proof.requirements.length > 0 || view.proof.checks.length > 0;

/** One line of the proof a decision column carries: a mark (state, never colour alone) and a finished sentence. */
export interface ProofLine { key: string; mark: "ok" | "bad" | "attention" | "unknown" | "checking"; text: string }
const LINES_PER_STATE = 3;
/**
 * The proof as lines for the decision column (the mock's "Proof" list): the proven requirements together, then one line for each requirement that failed, is not proven or could not be checked, with Code's reason when it sent one, then
 * one line about the checks. Every number is the plan's number (or the row's place), every count includes sub-requirements. Nothing here says a reason Code did not send.
 */
export function proofLinesOf(proof: ProofSummary): ProofLine[] {
 const lines: ProofLine[] = [];
 const rows = proof.requirements.map((requirement, index) => ({ requirement, number: requirementNumber(requirement, index), state: shownStateOf(requirement) }));
 const proven = rows.filter(row => row.state === "proven");
 if (proven.length > 0) lines.push({ key: "proven", mark: "ok", text: `${proven.length === 1 ? "Requirement" : "Requirements"} ${numberList(proven.map(row => row.number))} ${proven.length === 1 ? "is" : "are"} proven.` });
 // What each trouble state says of one requirement, and of several ("7 more requirements are not proven", never "is").
 const trouble: Array<[ProofShownState, ProofLine["mark"], string, string]> = [["failed", "bad", "failed", "failed"], ["not_proven", "attention", "is not proven", "are not proven"], ["checking", "checking", "is being checked", "are being checked"], ["could_not_check", "unknown", "couldn't be checked", "couldn't be checked"]];
 for (const [state, mark, one, many] of trouble) {
  const here = rows.filter(row => row.state === state), more = here.length - LINES_PER_STATE;
  for (const row of here.slice(0, LINES_PER_STATE)) {
   const reason = proofReasonOf(row.requirement.reason);
   lines.push({ key: `${state}-${row.number}`, mark, text: stopped(`Requirement ${row.number} ${one}${reason === undefined ? "" : `: ${reason}`}`) });
  }
  if (more > 0) lines.push({ key: `${state}-more`, mark, text: `${String(more)} more ${more === 1 ? `requirement ${one}` : `requirements ${many}`}.` });
 }
 if (proof.checks.length > 0) {
  const passed = proof.checks.filter(check => check.result === "pass").length, failed = proof.checks.filter(check => check.result === "fail").length;
  const clean = proof.pictures.length > 0 && proof.pictures.every(picture => picture.consoleErrors.after <= picture.consoleErrors.before && picture.failedRequests.after <= picture.failedRequests.before);
  // A pass is not proof (beta 2026-12-13: "2 checks passed" beside "Proven 0 of 6"): say how the two relate, in the proof words, as a sentence of its own.
  const tail = failed > 0 || passed === 0 ? undefined : passedNotProof(decidingCountsOf(proof).counts, proof.testProof);
  const all = passed === proof.checks.length, noun = passed === 1 ? "check" : "checks";
  const base = all ? `${tail === undefined ? "All " : ""}${String(passed)} ${noun} passed` : `${String(passed)} of ${String(proof.checks.length)} checks passed${failed > 0 ? `, ${String(failed)} failed` : ""}`;
  const said = tail === undefined ? `${base}.` : `${base}. ${tail}`;
  lines.push({ key: "checks", mark: failed > 0 ? "bad" : passed === proof.checks.length && tail === undefined ? "ok" : "attention", text: clean ? `${said} No new console errors or failed requests.` : said });
 }
 return lines;
}
/** "3 files, +84 −2" for the change a pull request carries; undefined when nothing changed or the view says nothing. */
export function changedWords(candidate: ProofSummary["candidate"]): string | undefined {
 return candidate === undefined || candidate.files === 0 ? undefined : `${String(candidate.files)} ${candidate.files === 1 ? "file" : "files"}, +${String(candidate.plus)} −${String(candidate.minus)}`;
}
/**
 * How checks that all passed stand beside requirements that are not all Proven, in the proof words (beta 2026-12-13: "2 checks passed" next to "Proven 0 of 6" read as a contradiction): a check can pass without showing the change is needed (it
 * would pass on the code before the change too), and only a run that fails without the change proves a requirement. Undefined when there is nothing to reconcile (no requirements, or every one Proven).
 */
export const passedNotProof = (counts: ProofCounts, testProof?: readonly string[]): string | undefined => {
 if (counts.total === 0 || counts.proven === counts.total) return undefined;
 if (counts.proven > 0) return `Passing is not proof: only ${String(counts.proven)} of ${String(counts.total)} requirements are ${PROOF_SHOWN_WORDS.proven.toLowerCase()}.`;
 // X11: when Code sent the test proof's lines (the pull request's own words: which tests failed on the original code, which did not prove the change), they are the sentence, so the page never says "none was shown to fail" beside a pull request that says two did.
 return testProofWords(testProof) ?? "Passing is not proof: none of them was shown to fail without the change.";
};
/** The test proof lines Code sent (the pull request's own words, including a "No clean re-run: ..." note), trimmed and joined; undefined when it sent none. */
export const testProofWords = (testProof?: readonly string[]): string | undefined => {
 const said = (testProof ?? []).map(line => line.trim()).filter(line => line !== "");
 return said.length > 0 ? said.join(" ") : undefined;
};
/** The four figures that open the Proof tab: what is proven, the checks, the pages pictured, the change. Each is a figure and its small line. */
export function proofFigures(proof: ProofSummary, prs: OneTaskView["prs"]): Array<{ key: string; big: string; small: string }> {
 const { counts, details } = decidingCountsOf(proof), passed = proof.checks.filter(check => check.result === "pass").length, failed = proof.checks.filter(check => check.result === "fail").length;
 const figures: Array<{ key: string; big: string; small: string }> = [];
 if (counts.total > 0) figures.push({ key: "proven", big: `${String(counts.proven)} of ${String(counts.total)} proven`, small: [otherCountsLine(counts), detailsNotProvenWords(details)].filter(part => part !== "").join(" · ") || "nothing left" });
 if (proof.checks.length > 0) {
  const tail = failed > 0 || passed === 0 ? undefined : passedNotProof(counts, proof.testProof);
  // The test proof lines are shown in every case (fully proven, partly proven, nothing proven): a "No clean re-run" note must not vanish because every requirement is Proven. When passedNotProof already used them, they are not said twice.
  const note = tail === undefined ? testProofWords(proof.testProof) : undefined;
  const base = failed > 0 ? `${String(failed)} failed` : "0 failed";
  figures.push({ key: "checks", big: `${String(passed)} ${passed === 1 ? "check" : "checks"} passed`, small: tail !== undefined ? `${base}. ${tail}` : note === undefined ? base : `${base}. ${note}` });
 }
 if (proof.pictures.length > 0) {
  const worse = proof.pictures.some(picture => picture.consoleErrors.after > picture.consoleErrors.before || picture.failedRequests.after > picture.failedRequests.before);
  figures.push({ key: "pictures", big: `${String(proof.pictures.length)} ${proof.pictures.length === 1 ? "page" : "pages"} pictured`, small: worse ? "new errors" : "no new errors" });
 }
 const changed = changedWords(proof.candidate), pr = prs[0];
 if (changed !== undefined) figures.push({ key: "change", big: changed, small: pr === undefined ? "" : `${pr.state === "draft" ? "draft " : ""}pull request #${String(pr.number)}` });
 return figures;
}
/** The one sentence above the figures: "4 of 5 requirements are proven. 1 couldn't be checked." Counts only; the sentence on why it is or is not safe is Code's and drawn beside it when sent. */
export function proofSummaryWords(proof: ProofSummary): string | undefined {
 const { counts, details } = decidingCountsOf(proof);
 if (counts.total === 0) return undefined;
 const rest = [counts.failed > 0 ? `${String(counts.failed)} failed` : undefined, counts.not_proven > 0 ? `${String(counts.not_proven)} ${counts.not_proven === 1 ? "is" : "are"} not proven` : undefined, counts.checking > 0 ? `${String(counts.checking)} ${counts.checking === 1 ? "is" : "are"} still being checked` : undefined, counts.could_not_check > 0 ? `${String(counts.could_not_check)} couldn't be checked` : undefined].filter((part): part is string => part !== undefined);
 return `${String(counts.proven)} of ${String(counts.total)} ${counts.total === 1 ? "requirement is" : "requirements are"} proven.${rest.length === 0 ? "" : ` ${rest.join(", ")}.`}${details === 0 ? "" : ` ${detailsNotProvenWords(details)}.`}`;
}

/** One override Code recorded on the task (`view.overrides`, oldest first, at most 20): a plan approved past its blocking problems (`plan_check`), a login-bypass hold released (`login_bypass`), or a review finding accepted (`finding_accept`, `security_finding_accept`). */
export type OverrideRecord = NonNullable<OneTaskView["overrides"]>[number];
/** The overrides the view carries (Code's tolerant reader already drops an entry that does not read); one with no reason is left out. */
export const overridesOf = (view: OneTaskView): OverrideRecord[] => (view.overrides ?? []).filter(record => record.reason.trim() !== "");
/** The line a recorded override reads as, in Code's own words (its `approvedAnywayLine`, `holdReleasedLine` and `findingAcceptedLine`): "Approved anyway by Dana: <reason>", "Hold released by Dana: <reason>", "Finding accepted by Dana: <reason>" or "Security finding accepted by Dana: <reason>". */
export const overrideLine = (record: OverrideRecord): string => {
 const by = record.by.trim() === "" ? "a team member" : record.by.trim(), reason = record.reason.trim();
 switch (record.kind) {
  case "plan_check": return `Approved anyway by ${by}: ${reason}`;
  case "finding_accept": return `Finding accepted by ${by}: ${reason}`;
  case "security_finding_accept": return `Security finding accepted by ${by}: ${reason}`;
  case "login_bypass": return `Hold released by ${by}: ${reason}`;
 }
};

/** K4: the review findings accepted for this code, on the merge card, so the person merging sees them: "2 findings accepted, 1 security · by Maya Chen" (Code's `mergeApproval.acceptedFindings`: how many, how many of them security, who, at most three names). */
export type AcceptedFindings = NonNullable<NonNullable<OneTaskView["mergeApproval"]>["acceptedFindings"]>;
export function acceptedFindingsWords(accepted: AcceptedFindings): string {
 const names = accepted.by.map(name => name.trim()).filter(name => name !== ""), who = names.length === 0 ? "" : names.length === 1 ? names[0]! : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]!}`;
 return `${String(accepted.count)} ${accepted.count === 1 ? "finding" : "findings"} accepted${accepted.security > 0 ? `, ${String(accepted.security)} security` : ""}${who === "" ? "" : ` \u00b7 by ${who}`}`;
}

/** An implementation detail its parent's decision left out (Code, owner 2026-12-14: the record's structural `implementationDetail`, never the note's words): it still reads its own state, but does not decide the merge. Read tolerantly: an older Code sends none. */
export const isImplementationDetail = (requirement: object): boolean => (requirement as { implementationDetail?: unknown }).implementationDetail === true;

/** The caveats beside a requirement's verdict (Code API 1.48 `requirements[].notes`: "the page check couldn't run: the app did not start", a fake that answered, a check that was not clean): one fixed sentence each, drawn as sent. They never change the verdict. Read tolerantly: an older Code sends none. */
export function requirementNotes(requirement: object): string[] {
 const raw = (requirement as { notes?: unknown }).notes;
 return (Array.isArray(raw) ? raw : []).flatMap(note => (typeof note === "string" && note.trim() !== "" && note.length <= 400 ? [note.trim()] : [])).slice(0, 6);
}
