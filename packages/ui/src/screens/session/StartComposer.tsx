import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ALLOWANCE_QUERY_KEY } from "../../shell/AllowanceBanner.js";
import { allowanceDollars, type AllowanceRead } from "../../api/ai-allowance.js";
import { trackFunnel } from "../../funnel.js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ActionIcon, Button, Flex, Group, Loader, Paper, Stack, Text, Textarea } from "@mantine/core";
import { useFocusWithin } from "@mantine/hooks";
import { ArrowUp, FolderGit2, Workflow } from "lucide-react";
import { Link } from "react-router";
import { HOW_WE_WORK_NO_CHECKS_WORDS, QUEUE_PER_PERSON_MAX, queueFullWords, START_SMALL_TALK_WORDS, ProjectOverviewProjectSchema, ROVARA_CODE_AGENT_ID, SessionIdSchema, limitWords, projectAllows, type PreviewV2 } from "@agentx/contracts/web";
import { useAgents } from "../../api/agents.js";
import { fixedAnswerWords, useAnswersApi, type AnswerResponse, type StartSuggestPick } from "../../api/answers.js";
import type { SendResult } from "../../api/client.js";
import { CODE_TEXT_MAX, createCodeApi } from "../../api/code.js";
import { ApiError } from "../../api/errors.js";
import { useHasNoRunnableChecks, useHowWeWork } from "../../api/how-we-work.js";
import { useProject } from "../../api/projects.js";
import { useNavRead } from "../account/use-nav.js";
import { createRunApi } from "../../api/runs.js";
import { ConfirmInBrowser } from "../../confirm/ConfirmInBrowser.js";
import { AmberNotice } from "../../design/AmberNotice.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { useEnvironment } from "../../environment.js";
import { useAppHost } from "../../host.js";
import { paths } from "../../paths.js";
import { agentAllows } from "../agents/agent-access.js";
import { AnswerView } from "../answers/AnswerView.js";
import { A } from "../answers/answer-text.js";
import { OpenTasksToClose } from "../project/OpenTasksToClose.js";
import { QueuedStartNotice } from "./QueuedTask.js";
import { LimitBelowEstimateNotice, START_ANYWAY_WORDS, StartEstimateComparison, limitBelowEstimate, quoteCostSummary, startHeldBack, startPlanningUpTo, startRange, startRangeIsTypical } from "../project/StartEstimateComparison.js";
import { SessionOptionMenu } from "./SessionOptionMenu.js";
import { OPENING_TASK, openStartedSession } from "./stream/open-session.js";
import { ChangeModelLink, MODEL_NOT_ALLOWED } from "../admin/models/ChangeModelLink.js";
import { ESTIMATE_CHANGED_PROMPT, PLAN_FIRST_PROMPT, noStartWords, startBlock } from "./start-blocked.js";

/** The words for one path's cost in a quote ("about $1.00 to $3.00"), or the whole summary when the path has no figure of its own. */
function pathCostWords(quote: PreviewV2, path: Path): string | undefined {
 const range = startRange(quote, path), planning = startPlanningUpTo(quote, path);
 return range ?? (planning === undefined ? undefined : "planning up to " + planning);
}
/** "The estimate changed from X to Y" for the path being started: its own figures when they differ, else the whole summaries (the other path's figure moved). */
function estimateChangeWords(before: PreviewV2, after: PreviewV2, path: Path): string {
 const was = pathCostWords(before, path), now = pathCostWords(after, path);
 return was !== undefined && now !== undefined && was !== now ? ESTIMATE_CHANGED_PROMPT(was, now) : ESTIMATE_CHANGED_PROMPT(quoteCostSummary(before), quoteCostSummary(after));
}

/** The start was refused because the person already has the most tasks that can wait in line (Code 1.21; before that, too many open tasks). Their tasks follow, each with Cancel (waiting) or Close. */
export const TOO_MANY_WORDS = "You already have the most tasks that can wait to start. Cancel one of these or close a finished one, then start again.";
/** Code refuses a start with its line full in these words (it names how many wait); a refusal for any other open-task limit does not. */
const isLineFull = (message: string): boolean => /tasks waiting to start/u.test(message);
const icon = { size: 15, strokeWidth: 1.7, "aria-hidden": true } as const;
type Path = "quick" | "full";
/**
 * One-plan D5: Rovara picks "plan first" or "just do it", says why, and the person can switch. The engine's two paths keep their names inside (quick, full); a person never sees them.
 * Both still ask for approval before building (D4): "just do it" is a short plan, "plan first" a full one.
 */
export const PICK_WORDS: Readonly<Record<Path, { name: string; line: string; why: string; switchTo: string }>> = Object.freeze({
 quick: { name: "Just do it", line: "Rovara will just do it: a short plan for you to approve, then the change.", why: "It looks small and clear.", switchTo: "Plan first instead" },
 full: { name: "Plan first", line: "Rovara will plan first and ask you to approve before it builds.", why: "It looks larger or riskier.", switchTo: "Just do it instead" },
});
/** What the pick line says before Rovara has read the request, or when it could not size it. */
export const PICK_UNSIZED_WORDS = "Rovara picks how to start once you describe the work.";
export const PICK_CHOSEN_WORDS = "You chose this.";

/**
 * Which process runs the work, read only from "How we work" data the page already has (it never asks for it): the project's own process by the name its roster gives it, the
 * built-in one, or just "this project's process" when the page can't say more.
 */
function useRunsLine(project: string | undefined, agents: readonly { agentId: string; name: string }[]): string | undefined {
 const loaded = useHowWeWork(project ?? "", false).data;
 // When the page cannot name the process there is no line: "this project's process" said nothing.
 if (loaded === undefined) return undefined;
 if (loaded.process.kind === "builtin") return undefined;
 const name = agents.find(agent => agent.agentId === loaded.process.agentId)?.name;
 return name === undefined ? undefined : "Runs: " + name;
}

/** How long typing must pause, and how much must be typed, before the instant answer is tried (G1205-245). */
const HINT_DELAY_MS = 900, HINT_MIN_CHARS = 12;

/**
 * The instant answer: a side hint beside the box, with no button of its own. The one Start button below the box is the only way to start, so it always starts the task (G1205-245).
 */
function AnswerPanel({ project, answer, repositories }: { project: string; answer: { question: string; value: AnswerResponse } | undefined; repositories: React.ComponentProps<typeof AnswerView>["repositories"] }) {
 return <>
  {answer !== undefined && answer.question.length > 1_000 && <Text size="sm" c="dimmed" data-testid="start-clipped">Only the first 1,000 characters of your text were asked.</Text>}
  {answer !== undefined && <AnswerView project={project} answer={answer.value} repositories={repositories} />}
 </>;
}

/** What the choice says while Rovara reads the project to see that the person may start work on it. */
export const CHECKING_PROJECT_WORDS = "Checking that you can start work on this project. You can describe the work now.";

/**
 * The one "start a task" box. `page` is the whole-screen version on /app/sessions/new (project picker, centered); `compact` sits on a project page, whose project it is fixed to.
 * Both carry the same behaviours: Quick or Full, the spending preview, asking before starting when the text is a question, the person's open tasks to close when the workspace
 * is full, the process line, and (only when the project has more than Rovara Code) the workflow picker. One request id per attempt at the same text, so a retry never starts twice.
 */
export function StartComposer({ variant, project: fixed, initialProject = null, initialAgent = ROVARA_CODE_AGENT_ID }: { variant: "page" | "compact"; project?: string; initialProject?: string | null; initialAgent?: string }) {
 const host = useAppHost(), { publicEntry } = useEnvironment(), code = useMemo(() => createCodeApi(host), [host]), runs = useMemo(() => createRunApi(host), [host]), answers = useAnswersApi();
 const field = useId(), page = variant === "page";
 // Subscribe to the shell's member-scoped allowance. A missing meter cannot imply an unused balance.
 const allowance = useQuery<AllowanceRead>({ queryKey: ALLOWANCE_QUERY_KEY, enabled: false }).data;
 const balance = allowance?.state === "set" && allowance.allowanceUsdMicros !== undefined && allowance.spentMicros !== undefined
  ? allowanceDollars(Math.max(0, allowance.allowanceUsdMicros - allowance.spentMicros)) : undefined;
 // The projects come from the read the sidebar already made (W1211-03: the projects list reads each project's setup from Code, about 10 s, only to list names here).
 const navRead = useNavRead(), nav = navRead.data, projectsFailed = nav === undefined && navRead.isError;
 const [selection, setSelection] = useState(fixed ?? initialProject);
 const [agent, setAgent] = useState(initialAgent);
 const projectOptions = page && nav !== undefined ? nav.projects
  .filter(item => item.myRole !== undefined && item.myRole !== "unknown" && projectAllows(item.myRole, "start_tasks") && ProjectOverviewProjectSchema.shape.name.safeParse(item.name).success)
  .map(item => ({ value: item.name, label: visibleText(item.name) })) : [];
 const project = fixed ?? (projectOptions.some(item => item.value === selection) ? selection ?? undefined : undefined);
 const overview = useProject(project);
 // U1 (the front door): the box is usable the moment the person types. What the sidebar's read already says (the person's role on this project) is enough to draw it; the project's own read, when it arrives, is the
 // final word and can still take the box away. Code checks the grant again when Start is pressed, so an early box never starts work the person may not start.
 const navMine = project === undefined ? undefined : nav?.projects.find(item => item.name === project);
 const navAllowsStart = navMine?.myRole !== undefined && navMine.myRole !== "unknown" && projectAllows(navMine.myRole, "start_tasks");
 // A project read that REFUSED (no role here now, or no such project) is a final word too: the sidebar's older read never keeps the box after it.
 const projectRefused = project !== undefined && overview.isError && overview.error instanceof ApiError && (overview.error.status === 403 || overview.error.status === 404);
 const projectAllowsStart = overview.isSuccess ? overview.data.project.name === project && overview.data.project.status === "active" && overview.data.you.canStartWork : !projectRefused && navAllowsStart;
 const roster = useAgents("all", project, projectAllowsStart);
 const workflows = [
  { value: ROVARA_CODE_AGENT_ID, label: "Rovara" },
  ...(projectAllowsStart && roster.isSuccess ? roster.data.agents
   .filter(item => item.agentId !== ROVARA_CODE_AGENT_ID && item.status === "active" && !item.disabled && agentAllows(item, "use"))
   .map(item => ({ value: item.agentId, label: visibleText(item.name) })) : []),
 ];
 const workflow = workflows.find(option => option.value === agent);
 const isCode = agent === ROVARA_CODE_AGENT_ID;
 const runsLine = useRunsLine(project, overview.data?.agents ?? []);
 // Never quietly unverified: when Rovara has no test or check it can run for the project, the box says so before Start (Rovara still tries to find and run tests during the task).
 const noChecks = useHasNoRunnableChecks(project ?? "", isCode && projectAllowsStart);
 const { ref: promptRef, focused: promptFocused } = useFocusWithin<HTMLDivElement>();

 const cache = useQueryClient(), [text, setText] = useState(""), [busy, setBusy] = useState(false), [suggesting, setSuggesting] = useState(false), [accepted, setAccepted] = useState(false);
 const [error, setError] = useState<string>(), [modelRefused, setModelRefused] = useState(false), [full, setFull] = useState<"line" | "limit">(), [opening, setOpening] = useState(false);
 // The task was accepted into the person's line (every open-task place is taken): its place, kept until Cancel or until the page changes.
 const [queued, setQueued] = useState<{ sessionId: string | undefined; position: number; aheadOf: string[] }>();
 const [pending, setPending] = useState<{ project: string; result: Exclude<SendResult<unknown>, { kind: "done" }> }>();
 const [offer, setOffer] = useState<{ text: string; pick: StartSuggestPick | undefined; why: "large" | "failed" }>(), [said, setSaid] = useState<string>(), [answer, setAnswer] = useState<{ question: string; value: AnswerResponse }>();
 const [recheck, setRecheck] = useState(0), [preview, setPreview] = useState<{ project: string; inputText: string; stop?: number; quote?: PreviewV2 }>();
 const [costChange, setCostChange] = useState<string>(), [reviewPath, setReviewPath] = useState<Path>();
 // A press that stopped before sending anything says why (never a silent return), and a press that found the estimate moved asks: start anyway, or review it.
 const [notStarted, setNotStarted] = useState<string>(), [prompt, setPrompt] = useState<{ words: string; path: Path; changed: boolean }>();
 const askBox = useRef<HTMLDivElement>(null), estimateBox = useRef<HTMLDivElement>(null);
 // The prompt takes focus when it appears, so a keyboard or screen-reader user lands on the question rather than on a button that did nothing.
 useEffect(() => { if (prompt !== undefined) askBox.current?.focus(); }, [prompt]);
 // What the box is doing for the person while Start waits (the button shows only a spinner), and the text whose cost estimate is still being worked out.
 const [working, setWorking] = useState<string>(), [estimatingFor, setEstimatingFor] = useState<string>();
 // Quick or Full, chosen next to Start. Untouched, the classifier decides (its pick is then shown here as the default); once the person picks one, Start sends exactly that.
 const [chosen, setChosen] = useState<Path>(), [suggested, setSuggested] = useState<Path>();
 const lastQuote = useRef<PreviewV2 | undefined>(undefined), lastQuoteText = useRef<string | undefined>(undefined), requested = useRef<string | undefined>(undefined);
 const sending = useRef(false), intent = useRef<{ project: string; agent: string; text: string; requestId: string } | undefined>(undefined);
 // The spending-stop preview is a POST: it is sent only after the person acts (their first keystroke in this box for this project), never when the page loads.
 const [askedFor, setAskedFor] = useState<string>(), asked = project !== undefined && askedFor === project;
 const tooLong = text.length > CODE_TEXT_MAX, locked = busy || accepted || pending !== undefined;
 // A quote that says a limit blocks the path that would run holds Start back, with the reason; "Check again" asks for a fresh quote.
 const heldBack = isCode && preview?.quote !== undefined && preview.project === project && preview.inputText === text ? startHeldBack(preview.quote, reviewPath ?? chosen) : undefined;
 const [insertedExample, setInsertedExample] = useState(false);
 const unedited = insertedExample && (text.includes("[existing behavior]") || text.includes("[test suite]"));
 const blocked = locked || unedited || project === undefined || !projectAllowsStart || workflow === undefined || !text.trim() || tooLong || heldBack !== undefined;
 // Start is natively disabled only while a request is really in flight (`locked`). Any other reason it cannot start greys it the same way but leaves the click live, so the press runs and says why (`startBlock`).
 const blockedMarks = blocked ? { "data-disabled": true, "aria-disabled": true } as const : {};
 // A press that was told "not yet" (projects or checks still loading) must not leave that line up once the thing it waited for has arrived.
 const waitingOn = (nav === undefined ? projectsFailed ? "f" : "p" : "") + (projectAllowsStart ? "" : "c") + (workflow === undefined ? "w" : ""), [seenWaiting, setSeenWaiting] = useState(waitingOn);
 if (seenWaiting !== waitingOn) { setSeenWaiting(waitingOn);setNotStarted(undefined); }

 useEffect(() => {
  if (!asked || project === undefined || !projectAllowsStart || !isCode || !text.trim() || tooLong) return;
  const abort = new AbortController();let live = true;
  const delay = requested.current === project ? 250 : 0;
  const timer = setTimeout(() => {
   requested.current = project;
   setEstimatingFor(project + "\u0000" + text);
   void code.previewStart(project, abort.signal, { quoteVersion: 2, inputText: text }).then(value => {
    if (!live) return;
    if (value === undefined) { setPreview(undefined);return; }
    const quote = value.kind === "comparison" ? value : undefined;
    // A Quick quote is priced from the files the text names, so editing the text changes it: that is the quote following the text, not a change to review. Only a fresh quote for the same text that differs is announced.
    if (quote !== undefined && lastQuote.current?.project === project && lastQuoteText.current === text && quoteCostSummary(lastQuote.current) !== quoteCostSummary(quote)) setCostChange("Cost estimate changed. " + quoteCostSummary(lastQuote.current) + " → " + quoteCostSummary(quote) + ". Review before starting.");
    lastQuote.current = quote;lastQuoteText.current = text;
    setPreview({ project, inputText: text, ...(value.kind === "captured" ? { stop: value.effectiveStopMicrousd } : {}), ...(quote === undefined ? {} : { quote }) });
   }).finally(() => { if (live) setEstimatingFor(undefined); });
  }, delay);
  return () => { live = false;clearTimeout(timer);abort.abort(); };
 }, [code, project, projectAllowsStart, isCode, asked, text, tooLong, recheck]);

 // The instant answer is a side hint: once typing pauses, a question is answered beside the box. It never starts anything, never locks Start, and a hint that cannot be had is simply not shown.
 const hinted = useRef<string | undefined>(undefined), hintSuggestion = useRef<{ key: string; value: Awaited<ReturnType<typeof answers.suggest>> } | undefined>(undefined);
 useEffect(() => {
  const question = text.trim();
  if (!isCode || project === undefined || !projectAllowsStart || locked || offer !== undefined || question.length < HINT_MIN_CHARS || hinted.current === project + "\u0000" + question) return;
  let live = true;
  const timer = setTimeout(() => {
   hinted.current = project + "\u0000" + question;
   void (async () => {
    try {
     const suggestion = await answers.suggest(project, { requestId: crypto.randomUUID(), text: question });
     // Start reuses this read for the same text, so a hint never spends a second suggestion (and its rate allowance) when the button is pressed.
     if (suggestion.classifier === "ok") hintSuggestion.current = { key: project + "\u0000" + question, value: suggestion };
     // Rovara's pick shows before Start, with why (D5): the person sees what Start will do and can switch.
     if (live && suggestion.classifier === "ok" && (suggestion.pick === "quick" || suggestion.pick === "full")) setSuggested(suggestion.pick);
     if (!live || suggestion.kind === "small_talk" || suggestion.classifier !== "ok" || suggestion.pick !== "answer") return;
     const value = await answers.ask(project, { requestId: crypto.randomUUID(), question: question.slice(0, 1_000) });
     if (live) setAnswer({ question, value });
    } catch { /* no hint */ }
   })();
  }, HINT_DELAY_MS);
  return () => { live = false;clearTimeout(timer); };
 }, [answers, project, projectAllowsStart, isCode, locked, offer, text]);

 /** What the last project or workflow left on screen belongs to it alone. */
 function forget() {
  setError(undefined);setFull(undefined);setOffer(undefined);setSaid(undefined);setAnswer(undefined);setCostChange(undefined);setNotStarted(undefined);setPrompt(undefined);setReviewPath(undefined);setChosen(undefined);setSuggested(undefined);setPreview(undefined);lastQuote.current = undefined;lastQuoteText.current = undefined;
 }
 const changeProject = (value: string | null) => { setSelection(value);setAgent(initialAgent);forget(); };
 const changeAgent = (value: string) => { setAgent(value);forget(); };

 async function start(path?: Path, anyway = false) {
  if (sending.current || blocked || project === undefined) return;
  sending.current = true;setBusy(true);setWorking(A.STARTING_TASK);setError(undefined);setModelRefused(false);setFull(undefined);setOpening(false);setNotStarted(undefined);setPrompt(undefined);
  // A retry of the same text reuses its request id, so a lost answer never starts the work twice.
  if (intent.current?.project !== project || intent.current.agent !== agent || intent.current.text !== text) intent.current = { project, agent, text, requestId: crypto.randomUUID() };
  try {
   if (isCode) {
    const before = preview?.project === project ? preview.quote : undefined;
    // "Start anyway" on the estimate prompt is the person's answer to the change: it goes on without a second comparison.
    if (before !== undefined && !anyway) {
     const refreshed = await code.previewStart(project, undefined, { quoteVersion: 2, inputText: text });
     // The comparison is optional (spending is checked again when work starts): one that cannot be read now never asks for a second press. Start goes on without it.
     if (refreshed?.kind !== "comparison") { setPreview(undefined);lastQuote.current = undefined;lastQuoteText.current = undefined; }
     else {
     setPreview({ project, inputText: text, quote: refreshed });lastQuote.current = refreshed;lastQuoteText.current = text;
     const selected = path ?? reviewPath ?? "quick";
     const changed = quoteCostSummary(before) !== quoteCostSummary(refreshed);
     // The estimate for this text was already on screen beside the Start button (which names the most it should cost), so a pick of Full starts at once; only a changed estimate asks for another look.
     const shown = preview?.inputText === text;
     if (changed || (selected === "full" && reviewPath !== "full" && !shown)) {
      // Never a quiet return: the press ends in a prompt that takes focus, with the one choice the person has (start anyway, or review the new estimate).
      setCostChange(undefined);setPrompt({ words: changed ? estimateChangeWords(before, refreshed, selected) : PLAN_FIRST_PROMPT, path: selected, changed });setReviewPath(selected);return;
     }
     }
    }
   }
   const result = isCode
    ? await code.startCode(project, text, intent.current.requestId, path ?? reviewPath)
    : await runs.startWork(agent, { project, text, requestId: intent.current.requestId });
   if (result.kind !== "done") { setPending({ project, result });return; }
   setAccepted(true);
   // A legacy answer can lack its session id: never guess one, and never send the work a second time.
   const value = result.value as { sessionId?: unknown; task: { sessionId?: unknown }; queued?: { position: number; aheadOf: string[] } };
   const session = SessionIdSchema.safeParse(value.sessionId ?? value.task.sessionId);
   // Waiting in line: the box says where, with Cancel. The page does not open (nothing runs yet); the task is on the list and its page is one press away.
   if (value.queued !== undefined) { setQueued({ sessionId: session.success ? session.data : undefined, position: value.queued.position, aheadOf: value.queued.aheadOf });setAccepted(false);setText("");intent.current = undefined;forget();
    // The form keeps the way the person chose (Full stays Full), so a second task does not start as Quick by surprise (G1204-83).
    if (path !== undefined || reviewPath !== undefined || chosen !== undefined) setChosen(path ?? reviewPath ?? chosen);
    void Promise.all([cache.invalidateQueries({ queryKey: ["project"] }), cache.invalidateQueries({ queryKey: ["live"] }), cache.invalidateQueries({ queryKey: ["work"] })]);return; }
   // The session opens here, in this tab: the box stays locked (the same text is never sent twice) until the page changes.
   if (session.success) { setOpening(true);openStartedSession(host, session.data); }
  } catch (failure) {
   // Too many open tasks: the broker's words name an AI-tool command, so the page says it in its own and offers the tasks to close.
   if (failure instanceof ApiError && failure.code === "WORKSPACE_LIMIT") { const line = isLineFull(failure.message);setFull(line ? "line" : "limit");setError(line ? queueFullWords(QUEUE_PER_PERSON_MAX) : TOO_MANY_WORDS); }
   else setError(failure instanceof ApiError ? failure.message : "Couldn't start this work. Try again.");
   setModelRefused(failure instanceof ApiError && failure.code === MODEL_NOT_ALLOWED);
  } finally { sending.current = false;setBusy(false);setWorking(undefined); }
 }
 /** The first press: ask what the text needs, then do the one obvious thing (a change or a question: start Quick, as Slack does) or show the card. Start never stops at an answer. */
 async function press() {
  if (unedited) { setNotStarted("Replace both bracketed details with a behavior and suite from your project.");return; }
  // A press that cannot start says why, in words beside the box, and keeps the text. One that is already working or already started has its own line on screen.
  const block = startBlock({ inFlight: sending.current || busy, alreadyStarted: accepted || pending !== undefined, text, tooLong, hasProject: project !== undefined, projectsLoading: page && nav === undefined && !projectsFailed, projectsFailed: page && projectsFailed, projectAllowsStart, projectRefused: projectRefused || cantStartHere, projectError, workflowFound: workflow !== undefined, workflowGone: workflowUnavailable || (projectAllowsStart && !isCode && roster.isError), heldBack: heldBack !== undefined });
  if (block !== undefined) { const words = noStartWords(block);if (words !== undefined) setNotStarted(words);return; }
  if (project === undefined) return;
  setNotStarted(undefined);
  // Another workflow's runs have no Quick/Full and no classifier: the press starts them.
  if (!isCode) { void start();return; }
  if (reviewPath !== undefined) { void start(reviewPath);return; }
  // A path the person picked is the answer: no classifier, no card.
  if (chosen !== undefined) { void start(chosen);return; }
  // Rovara's pick for this text is already on screen: Start does exactly what the line says.
  if (suggested !== undefined && hintSuggestion.current?.key === project + "\u0000" + text.trim()) { void start(suggested);return; }
  sending.current = true;setBusy(true);setSuggesting(true);setError(undefined);setSaid(undefined);setOffer(undefined);setAnswer(undefined);
  let next: "legacy" | "start-quick" | "start-full" | undefined;
  try {
   const hintKey = project + "\u0000" + text.trim();
   const suggestion = hintSuggestion.current?.key === hintKey ? hintSuggestion.current.value : await answers.suggest(project, { requestId: crypto.randomUUID(), text: text.trim() });
   if (suggestion.kind === "small_talk") setSaid(START_SMALL_TALK_WORDS[suggestion.smallTalk === "greeting" || suggestion.smallTalk === "thanks" || suggestion.smallTalk === "help" || suggestion.smallTalk === "ack" ? suggestion.smallTalk : "help"]);
   // No classifier is set up here: the box does what it always did.
   else if (suggestion.classifier === "unavailable") next = "legacy";
   // The check could not run (the classifier is Code's; this box only shows its answer): nothing is suggested, because no path was worked out. Just answer, Quick and Full are equal choices (INTAKE-WORDING-1207).
   // Start always starts (one-plan 7.5): a request Rovara could not size starts small, and the pick line said so.
   else if (suggestion.classifier === "failed") next = "start-quick";
   else if (suggestion.pick === "quick") { setSuggested("quick");next = "start-quick"; }
   else if (suggestion.pick === "full") { setSuggested("full");next = "start-full"; }
   // A question is answered beside the box as it is typed (a side hint); Start itself always starts the task, Quick unless the person picked Full (G1205-245).
   else next = "start-quick";
  } catch (failure) {
   // A suggestion that cannot be had never blocks the work or guesses a path: the person chooses. A rate refusal says so in its own fixed words, and the choice stays open.
   // A Code that does not serve the suggestion route (by its code, never its words): the box starts as it always did.
   if (failure instanceof ApiError && failure.code === "NOT_ON_CODE_YET") next = "legacy";
   else if (failure instanceof ApiError && failure.status === 429) setError(fixedAnswerWords(failure, A.FAILED));
   else next = "start-quick";
  } finally { sending.current = false;setBusy(false);setSuggesting(false); }
  if (next === "legacy") void start();
  else if (next === "start-quick") void start("quick");
  else if (next === "start-full") void start("full");
 }
 const repositories = overview.data?.project.repositories ?? [];

 const noProject = page && nav !== undefined && projectOptions.length === 0;
 // RR1214-7: the page's box takes the keys the moment it is on the screen. The shell focuses it on arrival only when it is already there; this page loads in pieces (the shell's focus has gone to the title or nowhere by then), and keys typed
 // before the box had focus went to the page, as shortcuts. Only a focus that is on nothing (the page, or its own title) is taken: a person who has moved to the project picker is never pulled back.
 const promptBox = useRef<HTMLTextAreaElement>(null), boxOnPage = page && !noProject;
 useEffect(() => {
  if (!boxOnPage) return;
  const active = document.activeElement;
  if (active === null || active === document.body || active.tagName === "H1") promptBox.current?.focus();
 }, [boxOnPage]);
 const projectError = project !== undefined && overview.isError && !projectRefused && !navAllowsStart;
 const cantStartHere = project !== undefined && (overview.isSuccess && !projectAllowsStart || projectRefused);
 const workflowUnavailable = projectAllowsStart && roster.isSuccess && workflow === undefined;
 // On a project page the box is for people who can start work there; nobody else is shown it.
 if (!page && cantStartHere) return null;
 const label = workflow === undefined ? "What should Rovara do?" : "What should " + workflow.label + " do?";
 const shownPath = chosen ?? suggested ?? "quick";
 // Once the estimate for this text is on screen, the button says what the chosen path should cost, in Code's one form ("Start, about $4.00 to $9.86"): one clear step, no second look needed.
 const shownQuote = isCode && preview?.quote !== undefined && preview.project === project && preview.inputText === text ? preview.quote : undefined;
 const upTo = shownQuote === undefined ? undefined : startRange(shownQuote, reviewPath ?? shownPath);
 // A project limit below the estimate: Start says so first and becomes a deliberate choice ("Start anyway", the secondary button), never the one obvious step.
 const limitBelow = shownQuote === undefined ? undefined : limitBelowEstimate(shownQuote, reviewPath ?? shownPath);
 // A Full quote prices only planning, so its button says that ("Start, planning up to $0.60"): both paths name a cost (G1204-83).
 const planningUpTo = shownQuote === undefined || upTo !== undefined ? undefined : startPlanningUpTo(shownQuote, reviewPath ?? shownPath);
 const startLabel = limitBelow !== undefined ? START_ANYWAY_WORDS : upTo !== undefined ? "Start, " + (startRangeIsTypical(shownQuote!, reviewPath ?? shownPath) ? "typically " : "") + upTo : planningUpTo !== undefined ? "Start, planning up to " + planningUpTo : "Start";
 // What the last press ended in, read from what is on screen (never set on its own, so it cannot disagree with it): the beta harness counts presses against these.
 const outcome = busy ? "working" : prompt !== undefined ? "prompt" : pending !== undefined ? "waiting_for_confirmation" : opening || accepted ? "task"
  : error !== undefined || notStarted !== undefined || said !== undefined || costChange !== undefined || cantStartHere || projectError || workflowUnavailable || (page && projectsFailed) || heldBack !== undefined || noProject || (page && projectsFailed) ? "message" : queued !== undefined ? "queued" : "idle";
const form = <Stack component="form" gap="xs" w="100%" aria-label={page ? "Give work" : "Start work"} data-testid="start-composer" data-variant={variant} data-start-outcome={outcome}
  onSubmit={event => { event.preventDefault();void press(); }}>
  {page && <Text component="h1" tabIndex={-1} fz="lg" fw={600} data-testid="give-work-title">Give work</Text>}
  {page && <Flex gap={4} wrap="wrap" align="center">
   <SessionOptionMenu label="Project" emptyLabel={projectsFailed ? "Projects unavailable" : nav === undefined ? "Loading projects" : "Choose project"} icon={<FolderGit2 {...icon} />}
    options={projectOptions} value={project ?? null} onChange={changeProject} searchable
    disabled={locked || nav === undefined || projectOptions.length === 0} />
  </Flex>}
  {!noProject && <Paper ref={promptRef} component="div" withBorder={!page} p={page ? "sm" : "md"} radius="lg" bg="var(--rv-bg-raised)"
   {...(page ? { bd: promptFocused ? "1px solid var(--rv-border-strong)" : "1px solid var(--rv-border)" } : {})}>
   <Stack gap="xs">
    <Textarea ref={promptBox} id={field} data-testid="start-work-text" {...(page ? { "data-page-focus": "", maxLength: CODE_TEXT_MAX } : {})} variant={page ? "unstyled" : "default"}
     {...(page ? { "aria-label": label } : { label })}
     placeholder={page ? "Describe what you want to build, investigate, or fix" : "Describe a change or ask about this project"} rows={3} resize={page ? "none" : "vertical"}
     disabled={locked} value={text} error={tooLong} aria-invalid={tooLong || undefined} aria-describedby={field + "-count" + (isCode && projectAllowsStart && runsLine !== undefined ? " " + field + "-runs" : "")}
     onChange={event => { setText(event.currentTarget.value);setAnswer(undefined);hinted.current = undefined;setReviewPath(undefined);setCostChange(undefined);setNotStarted(undefined);setPrompt(undefined);if (project !== undefined) setAskedFor(project); }}
     onKeyDown={event => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault();void press(); } }} />
    {publicEntry && isCode && projectAllowsStart && text === "" && !locked && <Group gap="xs" wrap="wrap">
     <Button type="button" variant="subtle" size="compact-sm" onClick={() => {
      setInsertedExample(true);
      setText("Add a regression test for [existing behavior] in [test suite]. Keep the current behavior, run the suite and show which test ran.");
      setReviewPath(undefined);setCostChange(undefined);setNotStarted(undefined);setPrompt(undefined);setAnswer(undefined);
      if (project) setAskedFor(project);
      promptBox.current?.focus();
     }}>Insert an editable test request</Button>
     <Text size="xs" c="dimmed">Replace the bracketed details. Keep secrets out of your request.</Text>
    </Group>}
    {publicEntry && isCode && projectAllowsStart && <Text size="xs" c="dimmed">
     {balance !== undefined && <>Rovara AI balance at last check · {balance}. </>}
     <a style={{ color: "var(--rv-text)", textDecoration: "underline" }} href="/docs/quickstart#cost" target="_blank" rel="noopener noreferrer" onClick={() => trackFunnel("support_opened")}>How estimates and spending work</a>
    </Text>}
    {/* One-plan D5: Rovara's pick and why, in one line, with one switch. It replaces the Quick and Full choice. Not shown for a project the person cannot start work on. */}
    {isCode && !noProject && !cantStartHere && !projectError && <Group gap="xs" wrap="wrap" data-testid="start-path" role="group" aria-label="How Rovara will start">
     <Text size="sm" role="status" data-testid="start-path-line">{chosen === undefined && suggested === undefined ? PICK_UNSIZED_WORDS : PICK_WORDS[shownPath].line + " " + (chosen !== undefined ? PICK_CHOSEN_WORDS : PICK_WORDS[shownPath].why)}</Text>
     <Button variant="subtle" size="compact-sm" disabled={locked || project === undefined} data-testid="start-path-switch" onClick={() => { setChosen(shownPath === "full" ? "quick" : "full");setOffer(undefined);setReviewPath(undefined);setPrompt(undefined);setNotStarted(undefined); }}>{PICK_WORDS[shownPath].switchTo}</Button>
     {!projectAllowsStart && project !== undefined && overview.isPending && <Text size="sm" c="dimmed" role="status" w="100%" data-testid="start-path-checking">{CHECKING_PROJECT_WORDS}</Text>}
    </Group>}
    {limitBelow !== undefined && project !== undefined && <LimitBelowEstimateNotice below={limitBelow} project={project} canEdit={overview.data?.you.canEditSettings === true} />}
    {/* Before Start, inside the box: with no check Rovara can run, the result will not be verified automatically. People who may edit the project get the way to set checks up. */}
    {!noProject && isCode && projectAllowsStart && noChecks && <AmberNotice testId="start-no-checks"><Text size="sm"><VisibleText text={HOW_WE_WORK_NO_CHECKS_WORDS} />{overview.data?.you.canEditSettings === true && project !== undefined && <> <Link to={paths.project(project) + "?tab=setup"} data-testid="start-set-up-checks">Set up checks</Link></>}</Text></AmberNotice>}
    <Flex align="center" justify="flex-end" wrap="wrap" gap="sm">
     {projectAllowsStart && (workflows.length > 1 || !isCode) &&
      <SessionOptionMenu label="Workflow" emptyLabel="Choose workflow" icon={<Workflow {...icon} />} options={workflows} value={workflow?.value ?? null} disabled={locked} onChange={changeAgent} />}
     <Text id={field + "-count"} size="xs" c={tooLong ? "var(--rv-danger)" : "var(--rv-text-muted)"} display={text.length >= CODE_TEXT_MAX * 0.9 ? undefined : "none"}>{text.length} / {CODE_TEXT_MAX}</Text>
     {page && upTo === undefined && planningUpTo === undefined && limitBelow === undefined
      ? <ActionIcon type="submit" variant="filled" size={32} radius="xl" loading={busy} disabled={locked} {...blockedMarks} data-testid="start-work-submit" aria-busy={busy || undefined}
       aria-label="Start" title="Start"><ArrowUp size={17} aria-hidden="true" /></ActionIcon>
      // While it waits the button says what it is doing, in words: a spinner alone told nothing for the ten seconds a start can take.
      : <Button type="submit" {...(limitBelow === undefined ? {} : { variant: "default" })} {...(busy ? { leftSection: <Loader size={14} color="currentColor" /> } : { rightSection: <ArrowUp size={16} aria-hidden="true" /> })} disabled={locked} {...blockedMarks} data-testid="start-work-submit" aria-busy={busy || undefined}>{busy ? suggesting ? A.BUTTON_CHECKING : working === A.ANSWERING ? A.BUTTON_ANSWERING : A.BUTTON_STARTING : startLabel}</Button>}
    </Flex>
   </Stack>
  </Paper>}
  {!noProject && isCode && projectAllowsStart && runsLine !== undefined && <Text id={field + "-runs"} size="sm" c="dimmed"><VisibleText text={runsLine} /></Text>}
  {isCode && projectAllowsStart && estimatingFor === project + "\u0000" + text && !(preview !== undefined && preview.project === project && preview.inputText === text) && <Text size="sm" c="dimmed" role="status" data-testid="start-estimating">{A.ESTIMATING}</Text>}
  {isCode && preview !== undefined && preview.project === project && preview.inputText === text && <div ref={estimateBox} tabIndex={-1} style={{ outline: "none" }}>{preview.quote !== undefined
   ? <StartEstimateComparison quote={preview.quote} />
   : <Text size="sm" c="dimmed">{preview.stop === undefined ? "Spending stop: not shown yet. It is checked when work starts." : "Effective spending stop: " + limitWords(preview.stop) + ". Checked again when work starts."}</Text>}</div>}
  {heldBack !== undefined && <Group gap="xs" data-testid="start-held-back"><Text size="sm" role="status">{heldBack + ". Start waits until this clears."}</Text><Button variant="subtle" size="compact-sm" onClick={() => { setRecheck(count => count + 1); }}>Check again</Button></Group>}
  {costChange !== undefined && <Text size="sm" role="status">{costChange}</Text>}
  {prompt !== undefined && <Paper ref={askBox} withBorder p="sm" radius="md" role="alert" tabIndex={-1} aria-labelledby={field + "-ask"} data-testid="start-estimate-prompt" data-reason={prompt.changed ? "estimate_changed" : "plan_first"}>
   <Stack gap="xs">
    <Text id={field + "-ask"} size="sm">{prompt.words}</Text>
    <Group gap="xs">
     {heldBack === undefined && <Button size="compact-sm" disabled={blocked} data-testid="start-anyway" onClick={() => { void start(prompt.path, true); }}>{START_ANYWAY_WORDS}</Button>}
     <Button size="compact-sm" variant="default" data-testid="start-review" onClick={() => { setCostChange(prompt.words + " Review before starting.");setPrompt(undefined);estimateBox.current?.focus(); }}>Review</Button>
    </Group>
   </Stack>
  </Paper>}
  {notStarted !== undefined && <Text size="sm" role="alert" data-testid="start-not-started">{notStarted}</Text>}
  {noProject && <Text size="sm">No projects where you can start work are available.</Text>}
  {page && projectsFailed && <Text size="sm" role="alert" data-testid="start-projects-failed">Couldn't load your projects. <Button variant="subtle" size="compact-sm" onClick={() => { void navRead.refetch(); }}>Retry</Button></Text>}
  {projectError && <Text size="sm" role="alert">Couldn't check whether you can start work on this project. <Button variant="subtle" size="compact-sm" onClick={() => { void overview.refetch(); }}>Retry</Button></Text>}
  {cantStartHere && <Text size="sm" role="alert">You can't start work on this project. Choose another project.</Text>}
  {projectAllowsStart && !isCode && roster.isError && <Text size="sm" role="alert">Couldn't check workflow availability. <Button variant="subtle" size="compact-sm" onClick={() => { void roster.refetch(); }}>Retry</Button></Text>}
  {workflowUnavailable && <Text size="sm" role="alert">This workflow isn't available on this project. Choose a different project or workflow.</Text>}
  {error !== undefined && full === "line" && <Paper withBorder p="sm" radius="md" role="status" data-testid="start-work-error"><Text size="sm"><VisibleText text={error} /></Text></Paper>}
  {error !== undefined && full !== "line" && <Text component="p" size="sm" role="alert" c="var(--rv-danger)" data-testid="start-work-error"><VisibleText text={error} />{modelRefused && <ChangeModelLink />}</Text>}
  {queued !== undefined && <QueuedStartNotice sessionId={queued.sessionId} position={queued.position} aheadOf={queued.aheadOf} onCancelled={() => { setQueued(undefined);setAccepted(false);intent.current = undefined;forget(); }} />}
  {full !== undefined && <OpenTasksToClose mode={full} onClosed={() => { setFull(undefined);setError(undefined); }} />}
  {suggesting ? <Text size="sm" c="dimmed" role="status">{A.SUGGESTING}</Text> : working !== undefined && <Text size="sm" c="dimmed" role="status" data-testid="start-working">{working}</Text>}
  {said !== undefined && <Text size="sm" role="status" data-testid="start-small-talk"><VisibleText text={said} /></Text>}
  {project !== undefined && <AnswerPanel project={project} answer={answer} repositories={repositories} />}
  {opening && !busy && <Text size="sm" role="status" data-testid="session-opening">{OPENING_TASK}</Text>}
  {accepted && !opening && <Text size="sm" role="status">Work was accepted. <Link to={paths.live}>Open Tasks</Link> to find it.</Text>}
  {pending !== undefined && <ConfirmInBrowser result={pending.result} subjectKey={["project", pending.project, "overview"]} isApplied={() => false} />}
 </Stack>;
 return page
  ? <Flex align="flex-start" justify="center" pt="max(16px, 14dvh)" mih="calc(100dvh - var(--rv-shell-header, 0px) - 2 * var(--mantine-spacing-xl))"><Stack w="100%" maw={640}>{form}</Stack></Flex>
  : <Paper withBorder component="section" p="lg" bg="var(--rv-bg-raised)">{form}</Paper>;
}
