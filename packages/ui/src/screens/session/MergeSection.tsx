import { DecisionFrame } from "../../design/DecisionFrame.js";
import { actionSubject, runActionPress, recoverActionBasis, answerHeld, isCsrfFailure, isFinalActionRefusal, type ActionSubject } from "../../safe-action.js";
import { paths } from "../../paths.js";
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useTaskPagePolicy } from "./task-page-policy.js";
import { StatusChip } from "../../design/StatusChip.js";
import { TaskMark } from "./task-marks.js";
import { clockTime } from "./task-time.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { AppMeResponseReaderSchema } from "@agentx/contracts/web";
import { createApiClient } from "../../api/client.js";
import { createSessionActions, type BranchLineView, type MergeReadiness } from "../../api/session-actions.js";
import { ApiError } from "../../api/errors.js";
import { Group, Loader, Text } from "@mantine/core";
import { isStillReading, isWaitingOnRovara, READING_POLL_MS, READING_SLOW_MS, READING_SLOW_WORDS, READING_STALLED_MS, READING_WORDS, SETTLING_WORDS, stalledWordsOf } from "../../text/merge-reading.js";
import { Button } from "../../design/Button.js";
import { Dialog } from "../../design/Dialog.js";
import { HeldState } from "../../design/HeldState.js";
import { useRegisterTaskChip } from "./task-slots.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { VisibleText } from "../../design/VisibleText.js";
import { isGithubUrl, safeExternalUrl } from "../../text/links.js";
import { workspaceTask, type ReadTask } from "./workspace-types.js";
import type { ReadSession } from "./SessionHeader.js";
import { APPROVAL_WAIT_WORDS, approvalWaitOf, branchFact, changedSince, checksFact, lockOf, pressBound, pullKey, pullRowsOf, reviewFact, shortSha, shownOf, taskBasisOf, type PullRow, type Shown } from "./merge-facts.js";
import { Clock, Facts, MergeChip, Sha, ThreeParts } from "./merge-parts.js";
import { ConflictAsk } from "./ConflictAsk.js";
import { BranchStatusLine } from "./BranchStatusLine.js";
import { fencedRead, fencedReadiness, observeRecord, useFence } from "./merge-fence.js";
import { createSessionApi } from "../../api/sessions.js";
import { useTaskPlan } from "../../api/work.js";
import { mergeActionRecords, claimLockSupported, clearAccepted, readAcceptedNow, useAccepted, type AcceptedAnswer, acceptedCovers, allMerged, clearPending, headsMoved, usePending } from "./merge-pending.js";
import { subscribeMergeConfirmAsk, takeMergeConfirmAsk, mergeConfirmAsked } from "./merge-open-request.js";

const RISK_WORDS = { low: "Low risk", medium: "Medium risk", high: "High risk" } as const;
/** The level the server named; a level this build does not know is "unknown": no risk line is drawn for it and it never equals a known risk, and a press needs a known risk (`pressBound`), so it never sends (it is not read as medium: the page must not say a level Code did not). */
const levelOf = (risk: { level: string }): "low" | "medium" | "high" | "unknown" => (risk.level === "low" || risk.level === "medium" || risk.level === "high" ? risk.level : "unknown");
/**
 * "Everything is merged" is claimed only when EVERY pull request the task lists (tracked or not) shows merged: tracking alone does not cover the task, so one open, unknown or untracked pull request means the page must not say
 * Merged or hide Merge (R4). This is a DISPLAY claim only: an unresolved request is never settled by it (see `settled`), only by an observed merged row for each pull request that request covered (P1-2).
 */
const mergedEverywhere = (task: ReadTask): boolean => task.workflow?.stage === "MERGED" || ((task.mergeTracking?.length ?? 0) > 0 && pullRowsOf(task, undefined).every(row => row.state === "merged"));
/** The task's pull requests that are still open, with the GitHub link Code sent (only a github.com link is ever shown as one). */
export const openPullRequestsOf = (task: ReadTask) => (task.pullRequests ?? []).filter(pull => pull.state === "open");
/** Whether the Merge section has anything to show: a merge view Code sent, or a pull request still open. */
export const hasMergeSection = (task: ReadTask): boolean => task.merge !== undefined || openPullRequestsOf(task).length > 0;

const ACCEPTED_WORDS = "Code has already answered that these are merged, or Merge isn't available right now. Nothing was sent.";
const STORAGE_WORDS = "Rovara couldn't save this merge request in this browser, so it wasn't sent. Allow site storage for Rovara and reload, or merge it on GitHub.";

/** Why Merge is locked when the pull request is a draft (what an agent's level of autonomy does with drafts: "Suggest only" leaves it to a person, "Prepare" marks it ready when the checks pass). */
/** Rovara's own last step: with the task's checks and reviews all passed it takes the pull request out of draft once its final checks are recorded, which takes a few minutes. */
const DRAFT_SOON_WORDS = "Rovara takes it out of draft in a few minutes, once its final checks are recorded.";
export const draftWords = (count: number, passed = false): string => passed ? (count === 1 ? "The pull request is still a draft. " : String(count) + " pull requests are still drafts. ") + (count === 1 ? DRAFT_SOON_WORDS : DRAFT_SOON_WORDS.replace("takes it out", "takes them out")) : (count === 1 ? "The pull request is still a draft." : String(count) + " pull requests are still drafts.") + " Rovara marks " + (count === 1 ? "it" : "them") + " ready for review when its checks pass, unless the company's agents are set to Suggest only: then a person marks " + (count === 1 ? "it" : "them") + " ready on GitHub.";
/** G1204-139: the minutes between the last check passing and Rovara taking the pull request out of draft are Rovara's, not the person's. */
export const GITHUB_CHECK_WORDS = "Rovara is finishing its GitHub check (about 5 min). Nothing needed yet.";
/** G1204-188: a person who cannot merge in the app (Code serves no readiness for them) is still told why a draft pull request cannot be merged, and where to change it. */
export const draftOnGithubWords = (count: number): string => count === 1 ? "This pull request is a draft on GitHub. Mark it ready for review there, then merge it there." : "These pull requests are drafts on GitHub. Mark them ready for review there, then merge them there.";
const NOT_INCLUDED = "Merging puts the code in main. It doesn't deploy it.";

/** A read that did not answer (network, throttle, server fault) is "could not read", not "not allowed": only the route being absent or refused leaves the plain GitHub links. */
const couldNotRead = (error: unknown): boolean => error instanceof ApiError && (error.status === 0 || error.status === 429 || error.status >= 500);

function rowChip(row: PullRow, ready: boolean | undefined, held: boolean, accepted: boolean): { tone: "ok" | "wait" | "bad" | "idle" | "run"; words: string } {
 if (row.state === "merged") return { tone: "ok", words: "Merged on GitHub" };
 if (row.state === "closed") return { tone: "idle", words: "Closed" };
 if (row.state === "unknown") return { tone: "idle", words: "State not read yet" };
 // This page's own Merge press was answered for this pull request: it is merged, whatever the task's tracking (or its lack of a row for it) still says.
 if (accepted) return { tone: "ok", words: "Merged" };
 const item = row.tracked;
 if (item === undefined) return { tone: "idle", words: "Open" };
 if (item.draft) return { tone: "idle", words: "Draft" };
 if (held) return { tone: "wait", words: "Result unknown" };
 if (row.drift) return { tone: "wait", words: "Head changed" };
 if (item.ci === "failing" || item.review === "changes_requested" || item.branch === "conflicted") return { tone: "bad", words: "Blocked" };
 if (item.ci === "pending") return { tone: "run", words: "Checking" };
 return ready === true ? { tone: "ok", words: "Ready" } : { tone: "wait", words: "Not ready" };
}

/** The facts the page shows for one open, ready-to-read pull request (also the blockers the task page lists first). */
function detailOf(row: PullRow, clock: boolean): Array<{ label: string; value: ReactNode; tone?: "ok" | "wait" | "bad" | "idle" | "run" }> | undefined {
 const item = row.tracked;
 if (item === undefined || item.state !== "open" || item.draft) return undefined;
 return [
  { label: clock && row.drift ? "Checks on the old head" : "Checks", value: checksFact(item).words, tone: checksFact(item).tone },
  { label: clock && row.drift ? "Review on the old head" : "Review", value: reviewFact(item).words, tone: reviewFact(item).tone },
  { label: "Branch", value: branchFact(item).words, tone: branchFact(item).tone },
  // The base branch is served by the tracked pull request; its commit is not, so the row names the branch only (never an Unknown beside "into main").
  ...(clock ? [{ label: "Base", value: <code className="rv-merge-sha">{item.baseBranch}</code> }] : []),
  { label: "Checked head", value: <><Sha value={item.headSha} /> · every check and review shown ran on this</> },
  ...(row.githubHead === undefined ? [] : [{ label: clock ? "Head on GitHub" : "Head in Rovara's latest read", value: row.drift ? <><Sha value={row.githubHead} /> · different from the checked head</> : <><Sha value={row.githubHead} /> · same as checked</>, tone: row.drift ? (clock ? "bad" as const : "wait" as const) : "ok" as const }]),
  ...(clock ? [{ label: "GitHub says", value: <HeldState /> }] : []),
  { label: clock ? "Last seen on GitHub" : "Tracked from GitHub", value: clock ? <time dateTime={item.observedAt}>{clockTime(item.observedAt)}</time> : <RelativeTime at={item.observedAt} /> },
 ];
}

/** Copies this page's address: the receipt is the page itself. Nothing is sent anywhere. */
function CopyReceiptLink() {
 const [state, setState] = useState<string>(), host = useAppHost();
 async function copy() { try { await navigator.clipboard.writeText(host.origin + host.currentPath());setState("Copied"); } catch { setState("Couldn't copy the link."); } }
 return <><Button onClick={() => { void copy(); }}>Copy receipt link</Button>{state !== undefined && <span role="status" className="rv-merge-muted">{state}</span>}</>;
}

function PullItem({ row, ready, held, accepted, many, index, taskPage, receipt = false, planVersion, sessionId, branch, onBranchAsked }: { row: PullRow; ready: boolean | undefined; held: boolean; accepted: boolean; many: boolean; index: number; taskPage: boolean; receipt?: boolean; planVersion?: number | undefined; sessionId: string; branch?: BranchLineView | undefined; onBranchAsked?: () => void }) {
 const url = row.url === undefined || !isGithubUrl(row.url) ? undefined : safeExternalUrl(row.url), chip = rowChip(row, ready, held, accepted), item = row.tracked;
 const detail = detailOf(row, taskPage)?.filter(fact => !taskPage || fact.tone !== "bad" || fact.label === "Head on GitHub");
 const merged = item !== undefined && item.state === "merged" ? [...(receipt ? [{ label: "Merged by", value: <HeldState /> }, { label: "Checks and reviews", value: <HeldState /> }] : []), { label: receipt ? "Merged head" : "Head", value: <><Sha value={item.headSha} />{receipt ? " · the head that was checked" : null}</> }, ...(receipt ? ["Merge commit", "Plan", "Changed", "Cost", "Told"].map(label => ({ label, value: label === "Plan" && planVersion !== undefined ? "v" + String(planVersion) : <HeldState /> })) : []), ...(receipt ? [] : [{ label: taskPage ? "Last seen on GitHub" : "Tracked from GitHub", value: taskPage ? <time dateTime={item.observedAt}>{clockTime(item.observedAt)}</time> : <RelativeTime at={item.observedAt} /> }])] : undefined;
 return <li className={receipt ? "rv-merge-pr rv-merge-pr-receipt" : "rv-merge-pr"} data-state={accepted ? "merged" : row.state}>
  <div className="rv-merge-pr-head">{many && <span className="rv-merge-order" aria-hidden="true">{index + 1}</span>}<h3><VisibleText text={row.label} /></h3>{!(taskPage && chip.words === "Blocked") && <MergeChip tone={chip.tone}>{chip.words}</MergeChip>}
   {row.state === "open" && !accepted && (url === undefined ? null : <a className="rv-merge-link" href={url} target="_blank" rel="noopener noreferrer">Open on GitHub: <VisibleText text={row.label} /></a>)}
   {row.state === "open" && !accepted && url === undefined && <span className="rv-merge-muted"><VisibleText text={"Open on GitHub: " + row.label} /></span>}</div>
  {branch !== undefined && row.state === "open" && !accepted && !held && <BranchStatusLine sessionId={sessionId} line={branch} drift={row.drift} {...(onBranchAsked === undefined ? {} : { onDone: onBranchAsked })} />}
  {row.drift && !taskPage && <p>Rovara's latest read shows a different head than the one checked. Every result shown is kept for reference and doesn't count for the new head.</p>}
  {(detail ?? merged) && <Facts rows={detail ?? merged!} />}
 </li>;
}

/**
 * The Merge section (owner DEC 254zzz94; L4-TA5 kept the GitHub links; boards 3e-3i, 9a, 12j, 15j in the v5 set). Rovara asks Code, as the person, whether they may merge this task and whether it would merge now (Code re-reads
 * GitHub: Rovara's checks green, the pull request open at the head Rovara checked, and GitHub saying it can merge). A person who may merge sees a Merge button, enabled only when Code says ready AND nothing the person was
 * shown has moved AND the latest read worked; pressing asks once, then sends one request with one request id and the heads shown. Code decides every rule and every refusal is Code's fixed words. Each open pull request keeps
 * its "Open on GitHub" link, and anyone else (or a Code without the route) merges there.
 *
 * Kept deliberately: (1) a head or review digest that changed since it was shown locks Merge and asks for a fresh read; (2) a press is saved in localStorage before it is sent and stays unresolved across reload, a second
 * tab and Back until GitHub shows the pull requests merged, a tracking read taken after the press shows a different head, or Code answers the original press with a definitive refusal. Nothing re-sends it: "Check again" only
 * RE-READS (readiness and the task), because Code replays only a stored success and an unanswered id could cause a second provider merge (retry waits for the R1a journal); (3) a pull request GitHub shows merged is an
 * observation ("Merged on GitHub"), and only this page's own accepted answer says "Merged ... on your request", and that line yields to any later task read that disagrees; (4) every piece of state belongs to one session id
 * and resets when it changes; (5) a failed or refused readiness read makes older "ready" data inert; (6) times are labelled for what they are: the tracking observation time, or "Merge check read at" for the answer's arrival (two different facts, so two different labels).
 * The receipt reader and original-operation adoption are held (the receipt presentation is kept on branch held/merge-receipt-view, not mounted).
 */
/** Who is reading (R6g/N5): company + person from /v1/app/me, then the session. */
const subjectFrom = (me: { org: { orgId: string }; developer: { id: string } } | undefined, sessionId: string): ActionSubject | undefined => me === undefined ? undefined : actionSubject({ orgId: me.org.orgId, developerId: me.developer.id, subjectId: sessionId });
const identityKeyOf = (sessionId: string): readonly string[] => ["session", sessionId, "identity"];
export function MergeSection(props: { sessionId: string; task: ReadTask }) {
 const host = useAppHost(), meApi = useMemo(() => createApiClient(host), [host]);
 const me = useQuery({ queryKey: identityKeyOf(props.sessionId), retry: false, refetchOnWindowFocus: false, queryFn: async () => meApi.get("/v1/app/me", AppMeResponseReaderSchema) });
 const subject = me.isError ? undefined : subjectFrom(me.data, props.sessionId);
 // One subject, one state (N6): a different session OR a different person or company remounts, so no lock, dialog, notice or accepted-answer attribution of one can show on another.
 return <MergeSectionFor key={props.sessionId + "|" + (subject ?? "unread")} {...props} subject={subject} />;
}

/**
 * The merge read the Now bar needs (Batch 1204Y fixes): the very query MergeSection makes (same key, same function, so a mounted Merge section and the bar share one request and the bar adds no polling), or nothing when
 * there is nothing open to merge. `view` is undefined while it is read, when the read failed or was refused, and when it does not bind a press: then the bar falls back to the task's own merge facts, as the section does.
 */
export function useMergeReadinessView(sessionId: string, task: ReadTask | undefined): { view: MergeReadiness | undefined; reading: boolean; /** The read failed in the way the Merge section calls "couldn't read" (the same test), so the bar and the stage badge say so too. */ failed: boolean; /** This page's own Merge press was answered and covers every open pull request. */ accepted: boolean; /** Reads again: the very query the Merge section's "Read again" runs. */ readAgain: () => void; /** A read is on its way now. */ fetching: boolean } {
 const host = useAppHost(), meApi = useMemo(() => createApiClient(host), [host]), api = useMemo(() => createSessionActions(host), [host]);
 const me = useQuery({ queryKey: identityKeyOf(sessionId), enabled: task !== undefined, retry: false, refetchOnWindowFocus: false, queryFn: async () => meApi.get("/v1/app/me", AppMeResponseReaderSchema) });
 const subject = me.isError ? undefined : subjectFrom(me.data, sessionId), fence = useFence(subject ?? "unread");
 const basis = task === undefined ? "" : taskBasisOf(task);
 // This page's own Merge press was answered for every open pull request: the bar and the stage badge say Merged from that answer, and nothing is read again for a merge that is done.
 const answered = useAccepted(subject), accepted = task !== undefined && acceptedCovers(answered, pullRowsOf(task, undefined).filter(row => row.state === "open"));
 const on = task !== undefined && claimLockSupported() && subject !== undefined && !accepted && !mergedEverywhere(task) && openPullRequestsOf(task).length > 0;
 const readiness = useQuery({ queryKey: ["session", sessionId, "merge", subject ?? "unread", basis], enabled: on, retry: false, refetchOnWindowFocus: false, gcTime: 0, queryFn: async () => fencedReadiness(fence, () => api.mergeReadiness(sessionId)) });
 const answer = readiness.isError || fence.readinessDenied !== undefined ? undefined : readiness.data;
 const view = answer !== undefined && answer.mayMerge === true && answer.ready === true && !pressBound(answer) ? undefined : answer;
 return { view, reading: task !== undefined && (me.isPending || (on && readiness.isPending)), failed: on && readiness.isError && couldNotRead(readiness.error), accepted, readAgain: () => { void readiness.refetch(); }, fetching: readiness.isFetching };
}

/** The meaningful facts of the task a session read returned (undefined if the body is not a task session). */
const basisOfRead = (data: unknown): string | undefined => { const task = taskOfSession(data); return task === undefined ? undefined : taskBasisOf(task); };
const recordKey = (entry: { requestId: string; startedAt: string }): string => entry.requestId + "|" + entry.startedAt;
/** The task of a session read, or undefined when the data does not read as a task session (never throws). */
function taskOfSession(data: unknown): ReadTask | undefined { try { return typeof data === "object" && data !== null && "body" in data ? workspaceTask(data as ReadSession) : undefined; } catch { return undefined; } }
const doneWords = (pulls: ReadonlyArray<{ repositoryId: string; number: number }>): string => "Merged " + pulls.map(pull => pull.repositoryId + " #" + String(pull.number)).join(", ") + ".";

function MergeSectionFor({ sessionId, task, subject }: { sessionId: string; task: ReadTask; subject: ActionSubject | undefined }) {
 const taskPage = useTaskPagePolicy() !== undefined, Panel = taskPage ? "div" : Fragment;
 // The receipt names the plan version the plan document serves; where it is not served the row stays one Unknown (same read the "Plan and changes" row uses).
 const planVersion = useTaskPlan(taskPage ? task.taskId : undefined).data?.version;
 const host = useAppHost(), query = useQueryClient(), api = useMemo(() => createSessionActions(host), [host]), reasonId = useId();
 const merged = mergedEverywhere(task), merge = task.merge;
 const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [memoryDone, setMemoryDone] = useState<AcceptedAnswer>(), [retiredInfo, setRetiredInfo] = useState<{ id: string; why: "head" | "closed" }>(), [note, setNote] = useState<string>();
 const [shown, setShown] = useState<Shown>();
 const sending = useRef(false);
 const open_ = openPullRequestsOf(task);
 const basis = taskBasisOf(task), basisRef = useRef(basis), lockApiOk = claimLockSupported();
 useEffect(() => { basisRef.current = basis; }, [basis]);
 // The readiness read is keyed by what it was read for (P1-3): any change to the task's status, pull request set, heads or review digest starts a NEW read, and only that read can offer or send a merge. The old answer is inert.
 const readinessKey = ["session", sessionId, "merge", subject ?? "unread", basis], sessionApi = useMemo(() => createSessionApi(host), [host]);
 // The read fence lives in the QueryClient (merge-fence.ts), keyed by company + person + session, so it outlives this component and is never shared between identities. Facts that may resolve anything come ONLY from reads
 // this section makes itself (`readNow`), each stamped with its own response body: never from a prop, the session screen's cache, or a cache write.
 const fence = useFence(subject ?? "unread"), read = fence.taskFailed === undefined ? fence.latestRead : undefined, readTask = useMemo(() => taskOfSession(read?.data), [read]);
 const readRows = useMemo(() => readTask === undefined ? [] : pullRowsOf(readTask, undefined), [readTask]);
 /** Makes the section's own task read. True only if that very call succeeded: a failed or refused read resolves nothing and is recorded in the fence. */
 async function readNow(): Promise<boolean> {
  return (await readFresh()) !== undefined;
 }
 /** The same read, handing back the body it returned and its issue number (undefined if it failed): what a press compares against what the person was shown (M-1). */
 async function readFresh(): Promise<{ issued: number; body: unknown } | undefined> {
  if (subject === undefined) return undefined;
  try { return await fencedRead(fence, () => sessionApi.read(sessionId)); } catch { return undefined; }
 }
 // A saved answer yields, for good, only to a task read THIS tab issued after the answer arrived that shows one of its pull requests open (R2).
 // The accepted answer is kept per subject in storage (H1): Code's success path does not record the merge at once, it wakes the tracker, so reads right after the answer still show the pull request OPEN at the same head.
 // "Open at the same head" therefore never retires it. It yields only to facts that truly contradict it, in a body-bound read THIS tab issued after it first saw the answer: a DIFFERENT head for a covered pull request
 // (new commits), or the pull request CLOSED without a merge (R2). Until a read shows every covered pull request merged it is "accepted, waiting for Rovara to record it" and Merge stays locked, across reloads and tabs.
 const storedAccepted = useAccepted(subject), done = subject === undefined ? undefined : (storedAccepted ?? memoryDone);
 const doneObserved = done === undefined ? undefined : fence.observed.get("acc|" + done.requestId);
 const afterAnswer = done !== undefined && read !== undefined && doneObserved !== undefined && read.issued > doneObserved;
 const contradicts = (row: PullRow): boolean => done !== undefined && done.keys.includes(row.key) && (row.state === "closed" || (row.tracked !== undefined && done.heads.some(head => pullKey(head.repositoryId, head.number) === row.key && head.headSha !== row.tracked!.headSha)));
 const disagrees = afterAnswer && readRows.some(contradicts);
 const recorded = afterAnswer && done.keys.length > 0 && done.keys.every(key => readRows.find(row => row.key === key)?.state === "merged");
 if (disagrees && done !== undefined && retiredInfo?.id !== done.requestId) setRetiredInfo({ id: done.requestId, why: readRows.some(row => contradicts(row) && row.state === "closed") ? "closed" : "head" });
 const retired = done !== undefined && retiredInfo?.id === done.requestId, retiredNote = retiredInfo;
 // A retired answer that only this page's memory holds no longer refuses a new press: refusalNow ignores it once retired (P2).
 const saved = retired ? undefined : done;
 // This tab observes an accepted answer the first time it sees it (a reload starts over) and reads again at once; a retired one, or one the page itself shows merged, is removed from storage.
 useEffect(() => { if (done !== undefined && !retired) { observeRecord(fence, "acc|" + done.requestId);void readNow(); } }, [fence, done?.requestId, retired]); // eslint-disable-line react-hooks/exhaustive-deps
 useEffect(() => { if (done !== undefined && (retired || merged)) clearAccepted(done); }, [done, retired, merged]);
 // While an accepted answer is shown, a real refetch of the ordinary session query is only a TRIGGER: this section then makes its OWN body-bound read (readNow) and the answer yields if that body disagrees. The
 // subscription never reads the event's data, so no cache write and no kept-older projection can supply a fact.
 useEffect(() => {
  if (done === undefined) return;
  return query.getQueryCache().subscribe(event => {
   const key = event.query.queryKey as readonly unknown[];
   if (event.type === "updated" && event.action.type === "success" && event.action.manual !== true && key.length === 2 && key[0] === "session" && key[1] === sessionId) void readNow();
  });
 }, [done, query, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
 // Only while something is open to merge; a refusal of the read (a Code without the route, a session gone) leaves the GitHub links only.
 const readinessOn = lockApiOk && subject !== undefined && !merged && saved === undefined && open_.length > 0;
 const readiness = useQuery({ queryKey: readinessKey, enabled: readinessOn, retry: false, refetchOnWindowFocus: false, gcTime: 0, queryFn: async () => fencedReadiness(fence, () => api.mergeReadiness(sessionId)) });
 // React Query keeps the last good answer after a failed refresh. A read that failed makes that answer inert, until a read works again: an earlier "ready" is never actionable.
 const readAnswer = readiness.isError || fence.readinessDenied !== undefined ? undefined : readiness.data;
 // An answer that would let a press through but does not bind every pull request to one head is not offered in the app (P1-5): the GitHub path stays.
 const view = readAnswer !== undefined && readAnswer.mayMerge === true && readAnswer.ready === true && !pressBound(readAnswer) ? undefined : readAnswer, rows = pullRowsOf(task, view), mayPress = view?.mayMerge === true && !merged && saved === undefined;
 const stored = usePending(subject), entry = subject !== undefined && stored.kind === "pending" ? stored.entry : undefined;
 // A record resolves only through a task read THIS tab issued after THIS tab first observed it, or through the answer to that same request; another request's answer, an older read or a cache write settles nothing.
 const entryKey = entry === undefined ? undefined : recordKey(entry), observedAt = entryKey === undefined ? undefined : fence.observed.get(entryKey);
 const resolving = read !== undefined && observedAt !== undefined && read.issued > observedAt && readTask !== undefined;
 // Accepted persistence owns its pending cleanup. Never settle here from just
 // a matching request id: an accepted candidate may have failed exact readback.
 const voided = entry !== undefined && resolving && headsMoved(entry, readRows), settled = entry !== undefined && resolving && allMerged(entry, readRows);
 const active = entry !== undefined && !voided && !settled ? entry : undefined, staleEntry = active !== undefined && stored.kind === "pending" && stored.stale;
 const storageLock = subject !== undefined && (stored.kind === "unavailable" || stored.kind === "unreadable") ? stored.kind : undefined;
 // A record that a moved head voided is dropped with a visible notice, never silently (derived during render, so it needs no effect to set state).
 const [dropped, setDropped] = useState<string>();
 if (voided && !settled && entry !== undefined && dropped !== entry.requestId) setDropped(entry.requestId);
 useEffect(() => {
  if (entry !== undefined && (voided || settled)) clearPending(entry);
 }, [entry, voided, settled, sessionId]);
 // A refusal found in the fence once the identity is bound (an earlier visit) is read again once: a fresh manual cache write can make the cached answer look fresh, but only a real read clears the refusal.
 const deniedTried = useRef(false);
 useEffect(() => { if (fence.readinessDenied !== undefined && !deniedTried.current && !merged && saved === undefined && open_.length > 0) { deniedTried.current = true;void readiness.refetch(); } });
 // This tab observes a record the first time it sees it (a reload starts over); only reads issued after that can resolve it. The record found (or written) is then read again at once, a GET, so a read issued after the observation exists.
 useEffect(() => { if (entryKey !== undefined) { observeRecord(fence, entryKey);void readNow();void query.invalidateQueries({ queryKey: ["session", sessionId] }); } }, [fence, entryKey, query, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
 const lock = lockOf({ unresolved: active !== undefined, identityUnread: subject === undefined, ...(storageLock === undefined ? {} : { storage: storageLock }), rows, readiness: view });
 const readFailed = readiness.isError && couldNotRead(readiness.error);
 const moved = rows.some(row => row.drift), stale = open && shown !== undefined && changedSince(shown, rows, view);
 const base = [...new Set(rows.filter(row => row.state === "open").flatMap(row => row.tracked === undefined ? [] : [row.tracked.baseBranch]))];
 const openRows = rows.filter(row => row.state === "open"), mergedRows = rows.filter(row => row.state === "merged");
 const into = base.length === 1 ? " into " + base[0]! : "";
 // One merged pull request on the task page reads as a receipt: "#42 is merged into main", one confirmation line, and a Merged-by row that is one Unknown (who pressed Merge is not served).
 const receipt = taskPage && saved === undefined && mergedRows.length === 1 && openRows.length === 0 && merged;
 const mergedBase = [...new Set(mergedRows.flatMap(row => row.tracked === undefined ? [] : [row.tracked.baseBranch]))], mergedInto = mergedBase.length === 1 ? " into " + mergedBase[0]! : "";
 const receiptAt = receipt ? mergedRows[0]!.tracked?.observedAt : undefined;
 const confirmedAt = receiptAt === undefined || clockTime(receiptAt) === undefined ? undefined : new Date(receiptAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) + ", " + clockTime(receiptAt);
 const what = openRows.length === 1 ? "#" + String(openRows[0]!.number) + into : String(openRows.length) + " pull requests";
 const buttonWords = "Merge " + what;
 /** Why the latest completed readiness read does not allow a press, or undefined when it does. Read from the query cache at the moment of sending, never from what was last rendered. */
 function refusalNow(validated = 0): string | undefined {
  // Identity is read from the query state AT SEND, not from the last render: a failed or changed identity read means nothing is sent (N5).
  const meNow = query.getQueryState<{ org: { orgId: string }; developer: { id: string } }>(identityKeyOf(sessionId)), nowSubject = meNow?.status === "success" ? subjectFrom(meNow.data, sessionId) : undefined;
  if (subject === undefined || nowSubject === undefined) return "Rovara hasn't read who you are yet. Nothing was sent.";
  if (nowSubject !== subject) return "Who you are changed since this page was shown. Nothing was sent. Review it again.";
  // An accepted answer for these pull requests (this tab, another tab, an earlier visit) or a readiness read that is switched off means a cached "ready" is not current: nothing is sent (M2).
  if (readAcceptedNow(subject) !== undefined || answerHeld(memoryDone, retiredInfo?.id) || !readinessOn) return ACCEPTED_WORDS;
  // The task this page shows now must be the one the readiness read was made for (P1-3), and the section's own latest task read must not have failed or been refused.
  if (basisRef.current !== basis) return "What the task shows changed since it was checked. Nothing was sent. Review it again.";
  if (fence.taskFailed !== undefined) return "Rovara's latest read of this task failed, so Merge isn't available. Nothing was sent.";
  // Any task body this section read after the one the press was checked against must still show what the person was shown (M-1).
  const newest = fence.latestRead;
  if (newest !== undefined && newest.issued > validated && basisOfRead(newest.data) !== basis) return "What the task shows changed since it was checked. Nothing was sent. Review it again.";
  const latest = query.getQueryState<MergeReadiness>(readinessKey), latestView = latest?.status === "success" ? latest.data : undefined;
  if (latest?.status === "error") return "Rovara's latest read failed, so Merge isn't available. Nothing was sent.";
  if (latestView === undefined) return "Rovara hasn't read the latest state yet. Nothing was sent.";
  if (latestView.mayMerge !== true) return "You can't merge this task now. Nothing was sent.";
  if (latestView.ready !== true) return (latestView.message ?? "It isn't ready to merge now.") + " Nothing was sent.";
  if (!pressBound(latestView)) return "Rovara can't tie this merge to the exact head and risk you were shown, so it wasn't sent. Merge it on GitHub.";
  if (shown === undefined || changedSince(shown, rows, latestView)) return "What you were shown has changed on GitHub. Nothing was merged. Read it again.";
  // The risk the person was shown must be the risk that is sent: the page's own risk line (the task's) and the readiness risk that goes in the body must agree (P2-1).
  if (merge?.risk !== undefined && levelOf(merge.risk) !== latestView.risk) return "The risk shown for this merge doesn't match what Code says now. Nothing was sent. Review it again.";
  return undefined;
 }
 async function press() {
  if (sending.current || shown === undefined || subject === undefined) return;
  sending.current = true;
  // The section's own task read: if the last one failed or was refused, or the newest body it holds does not show what the person was shown, it reads again first and compares the BODY that read returned (M-1, P2):
  // only a read that works and still shows the same facts (head, digest, status, checks, pull request set) lets the press go on; anything else sends nothing and the page re-reads.
  let validated = 0;
  await runActionPress({
   recover: async () => {
    const recovery = await recoverActionBasis(fence, basis, basisOfRead, readFresh);
    if (recovery.kind === "read_failed") { sending.current = false;setOpen(false);setError("Rovara couldn't read this task just now, so nothing was sent. Try again in a moment.");return false; }
    if (recovery.kind === "changed") { sending.current = false;setOpen(false);setError("What the task shows changed since it was checked. Nothing was sent. Review it again.");void query.invalidateQueries({ queryKey: ["session", sessionId] });return false; }
    validated = recovery.validated;
    return true;
   },
   records: mergeActionRecords, timeoutMs: 120_000,
   refusalNow: () => refusalNow(validated), storageWords: STORAGE_WORDS,
   pending: () => {
    const frozen = shown, sentHeads = frozen.heads ?? [];
    return { v: 1 as const, sessionId: subject, requestId: crypto.randomUUID(), startedAt: new Date().toISOString(), heads: sentHeads, risk: frozen.risk === "unknown" ? undefined : frozen.risk, sent: sentHeads.map(head => head.repositoryId + " #" + String(head.number) + " at " + shortSha(head.headSha)) };
   },
   claimed: claim => {
    if (claim.kind !== "done") {
     setOpen(false);
     setError(claim.kind === "busy" ? "Another tab is merging this task right now. Nothing was sent here." : "This browser can't make sure two tabs don't merge at once, so nothing was sent. Merge it on GitHub.");
    } else if (claim.value.stop) {
     setOpen(false);
     if (claim.value.words !== undefined) setError(claim.value.words);
    }
   },
   send: async next => {
    observeRecord(fence, recordKey(next));
    setBusy(true);setError(undefined);setNote(undefined);
    if (next.risk === undefined) throw new Error("unreachable: a press is only offered with a risk level");
    const result = await api.merge(sessionId, next.requestId, { expectedHeads: next.heads, risk: next.risk });
    if (result.kind !== "done") throw new ApiError(502, "INVALID_RESPONSE", "Rovara answered Merge in an unexpected way. Reload this page.");
    // The answer is known: the confirm closes now, before anything is recorded or read again.
    setOpen(false);
    const answer: AcceptedAnswer = { v: 1, subject, requestId: next.requestId, acceptedAt: new Date().toISOString(), words: doneWords(result.value.pullRequests), keys: result.value.pullRequests.map(pull => pull.repositoryId + "#" + String(pull.number)), heads: next.heads };
    // Kept in storage so a reload or another tab cannot offer Merge again for pull requests Code already said are merged; in memory if storage refuses.
    // The saved press is released only once the accepted answer is stored AND read back exactly (P1-1). If it can't be, the saved press stays: a reload or another tab still sees it and sends nothing; this page shows the answer from memory.
    return answer;
   },
   accepted: (answer, storage) => {
    if (storage === "not-stored") setMemoryDone(answer);
    setOpen(false);
    observeRecord(fence, "acc|" + answer.requestId);void readNow();
    // Fired, not awaited: a stalled session read must never keep the claim, busy or sending held after the answer is recorded.
    void query.invalidateQueries({ queryKey: ["session", sessionId] }).catch(() => undefined);
   },
   failed: (failure, next) => {
    setOpen(false);
    if (isCsrfFailure(failure)) {
     // Cloud's CSRF check (403 CSRF_INVALID, handler.ts:315-316) runs before anything is routed or forwarded, so nothing was sent; it is not a refusal of authority (R6h). Say so plainly and read who you are again.
     clearPending(next);setError("Couldn't merge that. Your sign-in changed, so nothing was sent. Rovara is reading who you are again; try again in a moment.");void query.invalidateQueries({ queryKey: ["session", sessionId, "identity"] });
    } else if (isFinalActionRefusal(failure, { route: `/v1/app/sessions/${sessionId}/merge`, pullCount: next.heads.length })) {
     // Code gave a documented final refusal to this request: nothing more will happen for it. The next press is a new one.
     clearPending(next);setError(failure.message);
    }
    else if (failure instanceof ApiError && failure.status === 409 && failure.code === "MERGE_NOT_READY") setNote("Code answered: " + failure.message + " That doesn't say nothing was merged, so Merge stays locked until a read shows what GitHub holds.");
    // Anything else is unknown: the record stays, a lost, throttled, timed-out or unreadable answer does not say what GitHub did.
    void query.invalidateQueries({ queryKey: readinessKey });
   },
   finished: () => { sending.current = false;setBusy(false); },
  });
 }
 /** The one action while a press is unresolved: READ again (readiness and the task). It never sends the merge: Code replays only a stored success, so an unanswered id could cause a second provider merge. */
 async function checkAgain() {
  if (sending.current) return;
  sending.current = true;setBusy(true);setNote(undefined);setError(undefined);
  try {
   // What Check says comes from the result of its OWN task read: a failed or refused read says so and changes nothing else; only a read that succeeded is announced as read.
   const [ok] = await Promise.all([readNow(), query.invalidateQueries({ queryKey: ["session", sessionId] })]);
   setNote(ok ? "Rovara read again at " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + "." : "Rovara couldn't read this just now. Nothing else changed.");
  } finally { sending.current = false;setBusy(false); }
 }
 // An open confirmation becomes inert, and says why, the instant the latest read drops the authority or what was shown moves (R6c).
 const dialogPulls = view?.pullRequests ?? (shown?.heads ?? []).map(({ repositoryId, number }) => ({ repositoryId, number }));
 const inertWhy = !open ? undefined : saved !== undefined ? "Code has already answered that these are merged. Nothing was sent." : readiness.isError ? "Rovara's latest read failed, so Merge isn't available. Nothing was sent." : view === undefined ? "Rovara hasn't read the latest state yet. Nothing was sent." : view.mayMerge !== true ? "You can't merge this task now. Nothing was sent." : view.ready !== true ? (view.message ?? "It isn't ready to merge now.") + " Nothing was sent." : stale ? "What you were shown has changed on GitHub. Nothing was merged. Close this and read it again." : merge?.risk !== undefined && view.risk !== undefined && levelOf(merge.risk) !== view.risk ? "The risk shown for this merge doesn't match what Code says now. Nothing was sent. Close this and read it again." : lock !== undefined && !(busy && lock.kind === "unresolved") ? lock.words : undefined;
 // The Now bar's "Merge #4" button asks for THIS confirm (one confirm, one press path). It opens only when the Merge button here would be pressable: a locked, unread or settled section takes the ask and opens nothing, and the lock line
 // says why. The ask waits for the readiness read, since the bar also opens this panel.
 const [askTick, setAskTick] = useState(0);
 useEffect(() => subscribeMergeConfirmAsk(() => { setAskTick(count => count + 1); }), []);
 useEffect(() => {
  if (!mergeConfirmAsked(sessionId)) return;
  if (readinessOn && readiness.isPending) return;
  // Taken and answered in a timer, never in the effect body: the ask stays for the next run if anything it depends on changes first.
  const timer = setTimeout(() => {
   takeMergeConfirmAsk(sessionId);
   if (!mayPress || lock !== undefined || busy || open) return;
   setShown(shownOf(rows, view));setOpen(true);
  }, 0);
  return () => { clearTimeout(timer); };
 }, [askTick, readinessOn, readiness.status, mayPress, lock, busy, open]); // eslint-disable-line react-hooks/exhaustive-deps
 const everyMerged = merged || saved !== undefined;
 const partial = !everyMerged && mergedRows.length > 0 && openRows.length > 0;
 const waiting = saved !== undefined && !recorded && !merged;
 const kind = waiting ? "accepted" : everyMerged ? "merged" : active !== undefined ? "unknown" : storageLock !== undefined && mayPress ? "storage" : partial ? "partial" : moved ? "changed" : readFailed ? "read_failed" : view?.mayMerge === true ? (view.ready ? "ready" : "not_ready") : merge === undefined ? "github" : merge.ready ? "github_ready" : "github_not_ready";
 const setChip = useRegisterTaskChip();
 
 // Every open pull request is a draft: that alone locks Merge (nothing is blocked), so the page says so instead of talking of blocked results.
 const draftOnly = openRows.length > 0 && openRows.every(row => row.tracked?.draft === true);
 // The task is past its checks and reviews (the pull request step has begun) and nothing on the pull request is failing, waiting or asking for changes: only Rovara's own take-out-of-draft is left.
 const draftChecksPassed = draftOnly && (task.workflow?.stage === "PULL_REQUEST" || task.workflow?.stage === "WAIT_FOR_MERGE") && openRows.every(row => row.tracked !== undefined && row.tracked.ci !== "failing" && row.tracked.ci !== "pending" && row.tracked.review !== "changes_requested" && row.tracked.review !== "requested");
 // Every open pull request is a draft and nothing else holds it (no blocked result, no one else's approval to wait for): where the app cannot merge, the card still says the pull request is a draft.
 const draftToSay = draftOnly && (kind === "github" || kind === "github_not_ready") && !openRows.some(row => detailOf(row, true)?.some(fact => fact.tone === "bad")) && approvalWaitOf(kind === "github_not_ready" ? merge?.message : undefined) === undefined;
 const blockers = taskPage ? openRows.flatMap(row => (detailOf(row, true) ?? []).filter(fact => fact.tone === "bad").map(fact => ({ label: fact.label, words: fact.value, pull: row.label, url: row.url === undefined || !isGithubUrl(row.url) ? undefined : safeExternalUrl(row.url) }))) : [];
 // The pull request waits on another person's approval (Code's fixed words for it): the page says so in its header and its tracker too, not "Needs you" (G1204-64).
 const approvalWaitAsked = kind === "not_ready" ? approvalWaitOf(view?.message) : kind === "github_not_ready" ? approvalWaitOf(merge?.message) : undefined, approvalWait = blockers.length === 0 ? approvalWaitAsked : undefined;
 useEffect(() => { if (!taskPage || setChip === undefined) return;setChip(kind === "ready" ? "ready_to_merge" : approvalWait === "merger" ? "waiting_for_merger" : approvalWait !== undefined ? "waiting_for_approval" : undefined);return () => { setChip(undefined); }; }, [taskPage, setChip, kind, approvalWait]);
 // A pull request Rovara has not finished reading from GitHub: no "try again" for the person; the page asks again by itself every few seconds, shows that it is reading, and says so when it takes long.
 const notReadyMessage = kind === "not_ready" ? view?.message : kind === "github_not_ready" ? merge?.message : undefined;
 const waitingOnRovara = isWaitingOnRovara(notReadyMessage), [stalled, setStalled] = useState(false), [round, setRound] = useState(0);
 // Reading (not tracked yet) spins; settling (a draft Rovara is still looking at) keeps its sentence and says it updates by itself. Both ask again until READING_STALLED_MS, then stop and say so.
 const reading = isStillReading(notReadyMessage) && !stalled, settling = waitingOnRovara && !isStillReading(notReadyMessage) && !stalled;
 const [slowReading, setSlowReading] = useState(false);
 // What is being read: the open pull requests and the head each was read at. A new push is a new read, with its own ten minutes.
 const waitKey = openRows.map(row => row.key + "@" + (row.tracked?.headSha ?? "")).join(",");
 // One ask, one read: invalidating the task's queries also reads the merge answer (its key starts with them), so the page never asks for the merge answer twice for one tick or one press of Read again.
 const askAgain = () => query.invalidateQueries({ queryKey: ["session", sessionId] });
 useEffect(() => {
  if (!waitingOnRovara) return;
  // Only visible time counts as waiting, and a tab nobody looks at asks for nothing (Code's API is rate limited, and a hidden tab left open all day is what filled it): the one read it skipped is made when the tab is shown again.
  const shown = () => typeof document === "undefined" || document.visibilityState !== "hidden";
  let waited = 0, last = Date.now(), skipped = false;
  const timer = setInterval(() => {
   const now = Date.now(), since = now - last;last = now;
   if (!shown()) { skipped = true;return; }
   waited += Math.min(since, READING_POLL_MS * 2);
   if (waited >= READING_STALLED_MS) { clearInterval(timer);setStalled(true);return; }
   if (waited >= READING_SLOW_MS) setSlowReading(true);
   skipped = false;void askAgain();
  }, READING_POLL_MS);
  const back = () => { if (skipped && shown()) { skipped = false;last = Date.now();void askAgain(); } };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", back);
  return () => { clearInterval(timer);setSlowReading(false);setStalled(false);if (typeof document !== "undefined") document.removeEventListener("visibilitychange", back); };
 }, [waitingOnRovara, round, waitKey]); // eslint-disable-line react-hooks/exhaustive-deps
 const headline = ({
  merged: receipt ? "#" + String(mergedRows[0]!.number) + " is merged" + mergedInto : "Merged",
  // The press was answered: Code said these are merged, so the panel says Merged at once, without waiting for the task's tracking to record it.
  accepted: "Merged" + (storedAccepted === undefined && memoryDone !== undefined ? " (this browser couldn't save it)" : ""),
  unknown: "The result isn't confirmed yet",
  storage: "Merge is locked in this browser",
  partial: String(mergedRows.length) + " of " + String(mergedRows.length + openRows.length) + " pull requests " + (mergedRows.length === 1 ? "is" : "are") + " merged on GitHub",
  changed: "The pull request changed after it was checked",
  read_failed: "Rovara couldn't read this from GitHub just now",
  ready: "Ready to merge",
  not_ready: approvalWait !== undefined ? APPROVAL_WAIT_WORDS[approvalWait] : blockers.length === 0 && draftChecksPassed ? GITHUB_CHECK_WORDS : blockers.length > 0 ? "Not ready to merge: " + String(blockers.length) + (blockers.length === 1 ? " required result is blocked" : " required results are blocked") : "Not ready to merge" + (view?.message ? "." : ""),
  github: draftToSay ? "Not ready to merge" : "Merge it on GitHub",
  github_ready: "Ready to merge on GitHub",
  github_not_ready: approvalWait !== undefined ? APPROVAL_WAIT_WORDS[approvalWait] : "Not ready to merge.",
 } as Record<string, string>)[kind];
 const tone = ({ accepted: "ok", merged: "ok", ready: "ok", github_ready: "ok", unknown: "wait", storage: "wait", changed: "wait", partial: "wait", read_failed: "wait", not_ready: approvalWait !== undefined ? "idle" : "wait", github_not_ready: approvalWait !== undefined ? "idle" : "wait", github: "idle" } as Record<string, "ok" | "wait" | "idle">)[kind]!;
 const chipWords = ({ accepted: "Merged", merged: "Merged", ready: "Ready to merge", github_ready: "Ready to merge", unknown: "Unknown", storage: "Locked", changed: "Locked", partial: "Partly merged", read_failed: "Unknown", not_ready: approvalWait === "merger" ? "Waiting for merge" : approvalWait !== undefined ? "Waiting for approval" : "Blocked", github_not_ready: approvalWait === "merger" ? "Waiting for merge" : approvalWait !== undefined ? "Waiting for approval" : "Blocked", github: "Merge on GitHub" } as Record<string, string>)[kind]!;
 const changedRow = openRows.find(row => row.drift);
 const lede = ({
  accepted: "Code answered that these are merged, and GitHub reports them merged. Rovara's tracking hasn't recorded it yet, so a read of the task can still show the pull request as open for a moment. Merge stays locked until it has. " + NOT_INCLUDED,
  merged: saved !== undefined ? "Code answered that these are merged, and GitHub reports them merged. Code's answer doesn't say whether this press or an earlier merge did it. " + NOT_INCLUDED : (receipt ? "Confirmed by GitHub" + (confirmedAt === undefined ? "" : " at " + confirmedAt) + ". Nothing was deployed; deploying is separate." : (taskPage ? "GitHub shows this pull request merged. It doesn't say who pressed Merge. " : "GitHub shows every pull request merged. Rovara read this from GitHub; it doesn't say who pressed Merge. ") + NOT_INCLUDED),
  storage: stored.kind === "unreadable" ? "A merge request saved in this browser can't be read, so Rovara can't tell whether one is unresolved. Merge it on GitHub." : "This browser's storage can't be read, so Rovara can't be sure an earlier merge wasn't sent. Merge it on GitHub, or allow site storage for Rovara and reload.",
  partial: "Merged on GitHub: " + mergedRows.map(row => row.label).join(", ") + ". Still open: " + openRows.map(row => row.label).join(", ") + ". Rovara read this from GitHub; it doesn't say who merged what. " + NOT_INCLUDED,
  changed: taskPage && changedRow?.githubHead !== undefined ? "The pull request has a new head, " + shortSha(changedRow.githubHead) + ". Every check and review below ran on " + shortSha(changedRow.checkedHead ?? "") + " and does not count for the new head." : "Rovara's latest read shows a different head than the one every check and review below covered. Merge stays locked until Rovara has checked the new head.",
  read_failed: "That is not a pass and not a failure. Merge stays locked until Rovara can read it.",
  ready: "Everything required is in for the head Rovara has checked.",
  not_ready: blockers.length > 0 ? "Merge stays locked until every blocked result below is resolved." : draftOnly ? (draftChecksPassed ? undefined : draftWords(openRows.length)) : view?.message,
  github: draftToSay ? draftOnGithubWords(openRows.length) : "You can't merge this here. Open the pull request on GitHub to merge it.",
  github_ready: undefined,
  github_not_ready: draftToSay ? draftOnGithubWords(openRows.length) : merge?.message,
 } as Record<string, string | undefined>)[kind];
 // The one thing the person can do while it waits: open the pull request on GitHub, to send the link or see who was asked.
 const approvalUrl = approvalWait === undefined ? undefined : openRows.map(row => row.url).find(link => link !== undefined && isGithubUrl(link));
 const rowReady = view?.mayMerge === true ? view.ready : merge?.ready;
 const readAt = readiness.dataUpdatedAt > 0 ? new Date(readiness.dataUpdatedAt).toISOString() : undefined;
 return <DecisionFrame as="section" title={reading ? "Reading this pull request" : headline ?? "Merge"} titleClassName="rv-merge-state" actions={null} aria-label="Merge" aria-labelledby={undefined} className="rv-merge rv-merge-frame" data-state={kind} aria-busy={readiness.isFetching || undefined}>
  <header className="rv-merge-head">{!taskPage && <MergeChip tone={tone}>{chipWords}</MergeChip>}
   {reading ? <Group gap="xs" role="status" data-testid="merge-reading"><Loader size="xs" /><Text size="sm">{slowReading ? READING_SLOW_WORDS : READING_WORDS}</Text></Group>
    : lede !== undefined && <p className="rv-merge-lede"><VisibleText text={lede} /></p>}
   {settling && <p role="status" data-testid="merge-settling">{slowReading ? READING_SLOW_WORDS : SETTLING_WORDS}</p>}
   {stalled && waitingOnRovara && <><p role="status" data-testid="merge-stalled">{stalledWordsOf(notReadyMessage)}</p><Button busy={readiness.isFetching} onClick={() => { setRound(count => count + 1);void askAgain(); }}>Read again</Button></>}
   {approvalWait !== undefined && <p>{approvalWait === "merger" ? "You approved it, so a teammate has to press Merge. Send them the pull request." : kind === "not_ready" ? "Ask a teammate to review it on GitHub. Merge unlocks here once it is approved." : "Ask a teammate to review it on GitHub."}{approvalUrl !== undefined && <> <a href={safeExternalUrl(approvalUrl)} target="_blank" rel="noopener noreferrer">Open on GitHub</a></>}</p>}
   {/* MARK-READY round 2: Rovara asked before changing the branch ("This pull request conflicts with develop. Fix it?"): the answer is one button, the existing Retry. */}
   {kind === "not_ready" && <ConflictAsk sessionId={sessionId} workflow={task.workflow} onDone={() => { void readiness.refetch(); }} />}
   {/* Only when Code says the checks could not be read (`ci_unreadable`): say how a repository's checks are made readable, the one reason a person can fix without asking us. Never beside "No CI on this repository" or any other sentence. */}
   {kind === "not_ready" && blockers.length === 0 && view?.reason === "ci_unreadable" && <p data-testid="merge-checks-help">If the reason is that Rovara can't read this repository's checks: a GitHub organization owner can approve the Rovara GitHub App's checks permission (GitHub, Settings, Installed GitHub Apps, Rovara, Configure, Checks, at least read access). <a href={paths.admin.connections}>Open Connections</a></p>}
   {kind === "ready" && readAt !== undefined && <p className="rv-merge-muted">Merge check read at <Clock at={readAt} />.</p>}</header>
  {blockers.length > 0 && <div className="rv-merge-blockers" role="group" aria-label="Blocked results">{blockers.map(blocker => <div className="rv-merge-gap" key={blocker.pull + blocker.label}><div><h4>{blocker.label} <StatusChip state={blocker.label === "Checks" ? "failed" : "blocked"} /></h4><p>{typeof blocker.words === "string" ? <VisibleText text={blocker.words} /> : blocker.words}</p>{blocker.label === "Checks" && <p className="rv-merge-held">Retry this check <HeldState /></p>}</div>{blocker.url !== undefined && <a className="rv-button" href={blocker.label === "Checks" ? blocker.url + "/checks" : blocker.url} target="_blank" rel="noopener noreferrer">{blocker.label === "Checks" ? "Open the failing check" : blocker.label === "Review" ? "Open the review" : "Open on GitHub"}</a>}</div>)}</div>}
  {/* ONE "Check again" (it only reads): the primary one under the explanation when the head changed, the quiet one under the blockers otherwise. */}
  {blockers.length > 0 && !(taskPage && kind === "changed") && kind !== "unknown" && kind !== "accepted" && <p className="rv-merge-recheck"><Button variant="quiet" busy={readiness.isFetching} onClick={() => { void Promise.all([readiness.refetch(), readNow()]); }}>Check again</Button></p>}
  {taskPage && kind === "changed" && <div className="rv-merge-top"><Button variant="primary" busy={readiness.isFetching} onClick={() => { void Promise.all([readiness.refetch(), readNow()]); }}>Check again</Button></div>}
  {kind === "unknown" && active !== undefined && <ThreeParts
   happened={retiredNote?.id === active.requestId ? <>Code answered that these were merged. {retiredNote.why === "closed" ? "A later read shows a covered pull request closed without a merge." : "A later read shows a different head for a covered pull request."} The earlier answer no longer applies.</> : <>Your merge{active.sent.length > 0 ? " of " + active.sent.join(", ") : ""} was sent at <Clock at={active.startedAt} />. Its result isn't confirmed.</>}
   safe={<>Rovara keeps this request in this browser, so a reload or another tab won't send a second one, and nothing here sends it again. {active.sent.length > 0 ? "If GitHub did merge, it merged exactly what you authorized. " : ""}Nothing was deployed.</>}
   next={<>Check again only reads: it never sends the merge again. To merge now, use GitHub.{staleEntry ? " This request is more than a day old: check on GitHub first." : ""} <span className="rv-merge-muted">Ref MERGE-RESULT-UNKNOWN</span></>} />}
  {kind === "unknown" && readiness.isError && <p role="status" className="rv-merge-muted"><VisibleText text={"The latest read failed: " + (readiness.error instanceof ApiError ? readiness.error.message : "Rovara couldn't read it just now.") + " Merge stays locked."} /></p>}
  {kind === "unknown" && active !== undefined && <div className="rv-merge-actions"><Button busy={busy} onClick={() => { void checkAgain(); }}>Check again</Button></div>}
  {kind === "accepted" && <div className="rv-merge-actions"><Button busy={busy} onClick={() => { void checkAgain(); }}>Check again</Button></div>}
  {kind === "read_failed" && <div className="rv-merge-actions"><Button busy={readiness.isFetching} onClick={() => { void readiness.refetch(); }}>Read again</Button></div>}
  {dropped !== undefined && active === undefined && note === undefined && <p role="status" className="rv-merge-muted">The earlier merge request was dropped because the pull request has a new head. It can't be replayed against it.</p>}
  {note && <p role="status" className="rv-merge-muted"><VisibleText text={note} /></p>}
  {merge?.risk && levelOf(merge.risk) !== "unknown" && <div className="rv-merge-risk" aria-label="Risk"><p><strong>{RISK_WORDS[levelOf(merge.risk) as "low" | "medium" | "high"]}</strong></p>{merge.risk.reasons.length > 0 && <ul>{merge.risk.reasons.map(reason => <li key={reason}><VisibleText text={reason} /></li>)}</ul>}</div>}
  {saved && <p role="status" className="rv-merge-receipt-line"><VisibleText text={saved.words} /></p>}
  {retiredNote && <p role="status" className="rv-merge-muted">{retiredNote.why === "closed" ? "A later read shows a pull request this merge covered closed without a merge, so the earlier answer no longer applies." : "A later read shows a different head for a pull request this merge covered, so the earlier answer no longer applies."}</p>}
  <Panel {...(taskPage ? { className: receipt ? "rv-merge-panel rv-merge-panel-receipt" : "rv-merge-panel" } : {})}>
  {taskPage && !receipt && rows.length > 0 && <h3 className="rv-merge-would">{(mergedRows.length > 0 && openRows.length === 0) || waiting ? "What was merged" : kind === "ready" ? "You are merging" : "What would be merged"}</h3>}
  {rows.length > 0 && <ol className="rv-merge-prs" aria-label="Pull requests to merge">{rows.map((row, index) => <PullItem key={row.key} row={row} ready={rowReady} held={active !== undefined} accepted={saved !== undefined && saved.keys.includes(row.key)} many={rows.length > 1} index={index} taskPage={taskPage} receipt={receipt} planVersion={planVersion} sessionId={sessionId} branch={view?.branch?.find(line => pullKey(line.repositoryId, line.number) === row.key)} onBranchAsked={() => { void readiness.refetch(); }} />)}</ol>}
  {kind === "ready" && lock === undefined && <div className="rv-merge-authorize"><p><strong>You authorize</strong> {openRows.map(row => row.githubHead ?? row.checkedHead).filter(head => head !== undefined).length > 0 ? "merging " + openRows.map(row => { const head = row.githubHead ?? row.checkedHead; return head === undefined ? row.label : "head " + shortSha(head) + " of " + row.label; }).join(", ") + into + "." : "merging the open pull request" + (openRows.length === 1 ? "" : "s") + into + "."}</p><p className="rv-merge-muted">Not included: deploying. If the head changes before GitHub merges, nothing is merged and you are asked again.</p></div>}
  {(mayPress || open) && <div className="rv-merge-actions"><Dialog className={taskPage ? "rv-merge-dialog" : ""} title={"Merge " + what + "?"} description="Rovara asks GitHub to merge it now, with the project's merge method. GitHub's branch rules, required reviews and required checks still apply." open={open} onOpenChange={value => { if (busy) return; if (value) setShown(shownOf(rows, view)); setOpen(value); }}
   trigger={<Button variant={taskPage && lock !== undefined ? "secondary" : "primary"} disabled={lock !== undefined} data-locked={lock === undefined ? undefined : "true"} aria-describedby={lock === undefined ? undefined : reasonId}>{taskPage && lock !== undefined && <TaskMark kind="lock" />}{buttonWords}</Button>}>
   <ol className="rv-merge-items">{dialogPulls.map(pull => { const head = shown?.heads?.find(candidate => candidate.repositoryId === pull.repositoryId && candidate.number === pull.number); return <li key={pull.repositoryId + "#" + String(pull.number)}><VisibleText text={pull.repositoryId + " #" + String(pull.number)} />{head === undefined ? null : <> at <Sha value={head.headSha} /></>}</li>; })}</ol>
   {dialogPulls.length > 1 && <p className="rv-merge-muted">Rovara merges them one at a time, in the order listed. If one is refused, the ones after it are not tried and the ones already merged stay merged.</p>}
   {inertWhy !== undefined && <p role="alert" className="rv-merge-stale"><VisibleText text={inertWhy} /></p>}
   <div className="rv-actions"><Button disabled={busy} onClick={() => setOpen(false)}>Not now</Button><Button variant="primary" busy={busy} disabled={inertWhy !== undefined} onClick={() => { void press(); }}>{taskPage ? buttonWords : "Press Merge"}</Button></div>
  </Dialog>
   {lock !== undefined && <p id={reasonId} className="rv-merge-muted rv-merge-lock-reason"><VisibleText text={taskPage && lock.kind === "not_ready" && blockers.length > 0 ? "Unlocks when every blocked result above is resolved." : taskPage && lock.kind === "not_ready" && draftOnly ? "Unlocks when the pull request is marked ready for review." : taskPage && lock.kind === "drift" ? "Unlocks when Rovara has checked the new head." : lock.words} /></p>}
   {lock?.kind === "drift" && !taskPage && <Button busy={readiness.isFetching} onClick={() => { void readiness.refetch(); }}>Read again</Button>}</div>}
  {receipt && <div className="rv-merge-receipt-actions"><CopyReceiptLink /></div>}
  {taskPage && blockers.length > 0 && <p className="rv-merge-footnote">Want a code change instead? Sending a pull request back with a note isn't available here yet.</p>}
  </Panel>
  {error && <p role="alert"><VisibleText text={error} /></p>}
 </DecisionFrame>;
}
