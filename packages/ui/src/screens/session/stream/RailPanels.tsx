import { useContext, useMemo, useState, type ReactNode } from "react";
import { Alert, Badge, Button, Group, List, Loader, Stack, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { SESSION_PEOPLE_METHOD_LABELS, type SessionActivityItem } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { createPeopleApi } from "../../../api/people.js";
import { partNotShownWords } from "../../../api/served-read.js";
import { checksStillRunning, countedRequirements, provenCount, proofRows, requirementRows, requirementsNotListed, requirementsWords, useTaskDocument, useTaskPlan, useTaskProof, type ReadPlan, type ReadProofItem, type ReadProofRequirements, type ReadRequirement } from "../../../api/work.js";
import { useAppHost } from "../../../host.js";
import { VisibleText } from "../../../design/VisibleText.js";
import type { useSessionActivity } from "../ActivityPanel.js";
import { RequestedDiff } from "../ChangesTab.js";
import type { ReadSession } from "../SessionHeader.js";
import type { ReadTask } from "../workspace-types.js";
import { DetailsToggle, RepoNamesContext, ToolCallLine } from "./ToolCallLine.js";
import { activityKey, changedFileRows, editedPaths, finishedReviewItems, isTechnicalNote, messageParts, PLAN_AS_DATA, plainAgentWords, plainNote, stepWords } from "./rail-words.js";
import { StepStatusText } from "../SetupFailureNotice.js";
import { criticOperations, failedSteps, foldedText, retriedFailures, TECHNICAL_DETAIL } from "./critic-text.js";
import { groupActivity, metaHeader, metaLabel } from "./meta-groups.js";
import { withoutRepeatedTools } from "./behind-scenes.js";
import { steerLead, type SteerLookup } from "./steer-lines.js";
import { stageWords } from "../../../api/learned.js";
import { PlanSection, PlanSections } from "./PlanSections.js";
import { sectionsOfDraft } from "./plan-sections.js";

// The session page's right-hand panels. Each reads the task the way the full task page reads it: Code's session read of a task carries none of the plan, the proof or the
// changed files, so the plan comes from the plan document, the checks from the proof index, the people from the people list and the files from what Code lists and what the agent edited.

const notThere = (error: unknown): boolean => error instanceof ApiError && (error.status === 404 || error.status === 501);
const Quiet = ({ children }: { children: ReactNode }) => <Text size="sm" c="dimmed">{children}</Text>;
const Loading = ({ label }: { label: string }) => <Group gap="xs" role="status"><Loader size="xs" /><Quiet>{label}</Quiet></Group>;
function ReadFailed({ words, error, retry }: { words: string; error: unknown; retry: () => void }) {
 const refused = partNotShownWords(error);
 if (refused !== undefined) return <Quiet><VisibleText text={refused} /></Quiet>;
 return <Alert color="red" variant="light" role="alert" p="xs"><Text size="sm">{words}</Text><Button variant="subtle" size="compact-xs" onClick={retry}>Try again</Button></Alert>;
}

/** One acceptance line. An empty condition leaves out the "When" prefix, so there is no stray "When , ". */
export function criterionLine(when: string, then: string): string {
 const condition = when.trim();
 return condition === "" ? then : "When " + condition + ", " + then;
}
/**
 * The criteria to list under a claim's heading. A claim with no sub-claims is its own one criterion (Cloud serves it so), whose words are the heading's: it shows once, as the heading, not again as a bullet (G1204-72).
 * A criterion that repeats the heading is left out; the others stay.
 */
export function ownCriteria(requirement: ReadPlan["requirements"][number]): ReadPlan["requirements"][number]["criteria"] {
 const same = (criterion: { when: string; then: string }): boolean => criterionLine(criterion.when, criterion.then).trim() === requirement.title.trim();
 return requirement.criteria.filter(criterion => !same(criterion));
}
const ITEM_WORDS = { todo: "Not started", running: "Working", done: "Done", blocked: "Blocked" } as const;
function PlanBody({ plan, label = "Plan" }: { plan: ReadPlan; label?: string }) {
 return <Stack gap="sm">
  <Group gap="xs"><Text fw={600} size="sm">{plan.version === undefined ? label : label + " v" + String(plan.version)}</Text>
   {plan.approved !== undefined && <Badge variant="light" color={plan.approved ? "green" : "gray"}>{plan.approved ? "Approved" : "Not approved yet"}</Badge>}</Group>
  {plan.headline !== undefined && <Text size="sm"><VisibleText text={plan.headline} /></Text>}
  {plan.requirements.map(requirement => { const lines = ownCriteria(requirement); return <Stack key={requirement.id} gap={2}>
   <Text size="sm" fw={500}><VisibleText text={requirement.title} /></Text>
   {lines.length > 0 && <List size="xs" spacing={2}>{lines.map(criterion => <List.Item key={criterion.id}><VisibleText text={criterionLine(criterion.when, criterion.then)} /></List.Item>)}</List>}
  </Stack>; })}
  <PlanSection title="Files that change" items={plan.files ?? []} testId="plan-files" />
  {plan.notChanging !== undefined && plan.notChanging.length > 0 && <Stack gap={2} data-testid="plan-not-changing"><Text size="xs" c="dimmed">Not changing</Text><List size="xs" spacing={2}>{plan.notChanging.map((item, index) => <List.Item key={index}><VisibleText text={item} /></List.Item>)}</List></Stack>}
  <PlanSection title="Risks to know" items={plan.risks ?? []} testId="plan-risks" />
  <PlanSection title="Code it points to" items={plan.cited ?? []} testId="plan-cited" />
  {plan.requirements.length === 0 && plan.checks.length > 0 && <Stack gap={2}><Text size="xs" c="dimmed">Checks planned</Text><List size="xs" spacing={2}>{plan.checks.map((check, index) => <List.Item key={index}><VisibleText text={check} /></List.Item>)}</List></Stack>}
  {plan.tasks.length > 0 && <Stack gap={2}><Text size="xs" c="dimmed">Plan items</Text><List type="ordered" size="xs" spacing={2}>{plan.tasks.map(task => <List.Item key={task.id}><VisibleText text={task.title + " · " + ITEM_WORDS[task.status]} /></List.Item>)}</List></Stack>}
  {plan.estimate !== undefined && <Text size="xs" c="dimmed">Estimate: <VisibleText text={plan.estimate} /></Text>}
 </Stack>;
}
/** The latest plan the agent drafted in its own words (its JSON, which the stream keeps behind "Show the plan as data"), for when no plan document is saved yet. */
export function draftPlanOf(items: readonly SessionActivityItem[]): string | undefined {
 for (let index = items.length - 1; index >= 0; index -= 1) {
  const item = items[index]!;
  if (item.kind !== "message" || item.role !== "assistant") continue;
  const part = messageParts(item.text).find(candidate => candidate.kind === "folded" && candidate.label === PLAN_AS_DATA);
  if (part !== undefined) return part.text;
 }
 return undefined;
}
/**
 * The plan, from the plan document the task page reads. With none saved yet it shows the design (the document a Full task has before its coding plan), else the agent's latest draft as readable sections
 * (its data stays behind "Show the plan as data"), or says which stage the task is at.
 */
export function RailPlan({ taskId, stage, items = [] }: { taskId: string; stage?: string | undefined; items?: readonly SessionActivityItem[] }) {
 const read = useTaskPlan(taskId), missing = read.isError && notThere(read.error);
 const design = useTaskDocument(missing ? taskId : undefined, "design");
 if (read.isPending) return <Loading label="Loading the plan" />;
 // The agent's draft of the coding plan is newer than a design that was already approved, so it wins there; a design still waiting for approval is what the person is deciding on.
 const draft = missing ? draftPlanOf(items) : undefined, sections = draft === undefined ? undefined : sectionsOfDraft(draft);
 const showDesign = missing && design.data !== undefined && !(design.data.approved === true && draft !== undefined);
 if (missing && !showDesign && design.fetchStatus !== "idle" && design.isPending) return <Loading label="Loading the design" />;
 if (showDesign && design.data !== undefined) return <Stack gap="xs"><Quiet>{design.data.approved === true ? "Rovara hasn't written the coding plan yet. This is the approved design." : "This is the design waiting for your approval. Rovara writes the coding plan from it."}</Quiet><PlanBody plan={design.data} label="Design" /></Stack>;
 if (missing) {
  if (draft !== undefined) return <Stack gap="xs"><Quiet>Rovara hasn't saved the plan yet. This is the agent's latest draft.</Quiet>
   {sections !== undefined && <PlanSections data={sections} />}
   <DetailsToggle label={PLAN_AS_DATA}><Text size="xs" style={{ whiteSpace: "pre-wrap" }}><VisibleText text={draft} /></Text></DetailsToggle></Stack>;
  return <Quiet>{stage === undefined || stage === "" ? "No plan yet. It appears once Rovara writes one." : "No plan yet. The task is at " + stageWords(stage).toLowerCase() + ". It appears once Rovara writes one."}</Quiet>;
 }
 if (read.isError) return <ReadFailed words="Rovara couldn't read the plan." error={read.error} retry={() => { void read.refetch(); }} />;
 return <PlanBody plan={read.data} />;
}

/** The files the task changed, once each and repo-relative, and the pull request's diff one press away. */
export function RailChanges({ session, task, activity }: { session: ReadSession; task: ReadTask | undefined; activity: readonly SessionActivityItem[] }) {
 const repos = useContext(RepoNamesContext), files = useMemo(() => changedFileRows(task?.changedFiles, editedPaths(activity, repos), repos), [task?.changedFiles, activity, repos]);
 const pulls = task?.pullRequests ?? [], [shown, setShown] = useState<{ repository: string; number: number }>();
 const several = new Set(files.flatMap(file => file.repository === undefined ? [] : [file.repository])).size > 1;
 return <Stack gap="sm">
  {files.length === 0
   ? <Quiet>{pulls.length > 0 ? "The changed files are in the pull request's diff." : "No changes yet. Files appear here as the agent edits them."}</Quiet>
   : <><Text size="sm" fw={600}>{files.length === 1 ? "1 file changed" : String(files.length) + " files changed"}</Text>
    <List listStyleType="none" spacing={4}>{files.map(file => <List.Item key={(file.repository ?? "") + ":" + file.path}>
     <Text size="sm" component="span"><VisibleText text={file.path} /></Text>
     {file.added !== undefined && <Text size="xs" c="dimmed" component="span"> · {file.added} added, {file.removed ?? 0} removed</Text>}
     {several && file.repository !== undefined && <Text size="xs" c="dimmed" component="span"> · <VisibleText text={file.repository} /></Text>}
    </List.Item>)}</List></>}
  {pulls.length > 0 && <Group gap="xs" aria-label="Available pull request diffs">{pulls.flatMap(pull => pull.repository === undefined || pull.number === undefined ? [] : [{ repository: pull.repository, number: pull.number }]).map(pull =>
   <Button key={pull.repository + ":" + String(pull.number)} variant="light" size="compact-sm" onClick={() => { setShown(pull); }}>View diff for <VisibleText text={pull.repository + " #" + String(pull.number)} /></Button>)}</Group>}
  {shown !== undefined && <RequestedDiff key={session.sessionId + ":" + shown.repository + ":" + String(shown.number)} sessionId={session.sessionId} repository={shown.repository} number={shown.number} />}
 </Stack>;
}

const REQUIREMENT_COLOR = { ok: "green", idle: "gray", bad: "red", wait: "yellow" } as const;
/** Every requirement Code counted, each with its plain result and why (a requirement that is not proven says so, and a passing check is never shown as its proof). */
function RailRequirements({ requirements, plan, items }: { requirements: ReadProofRequirements; plan: readonly ReadRequirement[]; items: readonly ReadProofItem[] }) {
 const rows = requirementRows(requirements, plan, items), missing = requirementsNotListed(requirements);
 return <Stack gap={4}>
  <List listStyleType="none" spacing={6} aria-label="Requirements">{rows.map(row => <List.Item key={row.id} data-requirement={row.id}>
   <Group gap="xs" wrap="wrap"><Text size="sm" component="span"><Text size="sm" component="span" ff="monospace">{row.id}</Text> <VisibleText text={row.text} /></Text>
    <Badge variant="light" color={REQUIREMENT_COLOR[row.words.tone]}>{row.words.label}</Badge></Group>
   <Text size="xs" c="dimmed">{row.words.why}</Text>
  </List.Item>)}</List>
  {missing > 0 && <Quiet>{missing === 1 ? "1 more requirement is counted but not listed here." : String(missing) + " more requirements are counted but not listed here."}</Quiet>}
 </Stack>;
}

const VERDICT = { pass: { label: "Passed", color: "green" }, fail: { label: "Failed", color: "red" }, unknown: { label: "Not decided", color: "gray" } } as const;
function CheckRow({ item }: { item: ReadProofItem }) {
 const verdict = VERDICT[item.verdict];
 return <List.Item>
  <Group gap="xs" wrap="wrap"><Text size="sm" component="span"><VisibleText text={item.title} /></Text>
   <Badge variant="light" color={verdict.color}>{verdict.label}</Badge>
   {item.stale && <Text size="xs" c="dimmed" component="span">Out of date</Text>}
   {item.passed !== undefined && item.total !== undefined && <Text size="xs" c="dimmed" component="span">{item.passed} of {item.total} passed</Text>}</Group>
 </List.Item>;
}
/** The checks: the proof index the task page counts, with how many criteria it proves. */
export function RailChecks({ taskId }: { taskId: string }) {
 const proof = useTaskProof(taskId), plan = useTaskPlan(taskId);
 if (proof.isPending) return <Loading label="Loading the checks" />;
 if (proof.isError) return notThere(proof.error) ? <Quiet>No checks have run yet.</Quiet> : <ReadFailed words="Rovara couldn't read the checks." error={proof.error} retry={() => { void proof.refetch(); }} />;
 const { items, failures, failuresNotListed, requirements } = proof.data;
 if (items.length === 0) return <Quiet>No checks have run yet. Results appear here as they are recorded.</Quiet>;
 const rows = plan.data === undefined ? [] : proofRows(plan.data.requirements, items, plan.data.tasks), [proven, total] = provenCount(rows);
 // Code's count of the requirements (the pull request description's) when it sends one; the page's own criteria count only for an older Code.
 const counted = countedRequirements(requirements);
 return <Stack gap="sm">
  <Text size="sm" fw={600}>{items.length === 1 ? "1 recorded result" : String(items.length) + " recorded results"}</Text>
  {counted !== undefined ? <Quiet>{requirementsWords(counted)}{checksStillRunning(rows) ? ". Still running" : ""}</Quiet> : total > 0 && <Quiet>{proven} of {total} criteria proven</Quiet>}
  {counted !== undefined && <RailRequirements requirements={counted} plan={plan.data?.requirements ?? []} items={items} />}
  {counted !== undefined && <Text size="xs" c="dimmed">Checks that ran</Text>}
  <List listStyleType="none" spacing={6}>{items.map(item => <CheckRow key={item.id} item={item} />)}</List>
  {(failures.length > 0 || failuresNotListed > 0) && <Stack gap={2}><Text size="xs" c="dimmed">Failing tests</Text>
   <List size="xs" spacing={2}>{failures.map((row, index) => <List.Item key={index}><VisibleText text={row.test + " (" + row.check + "): " + row.cause} /></List.Item>)}</List>
   {failuresNotListed > 0 && <Quiet>and {failuresNotListed} more not listed</Quiet>}</Stack>}
 </Stack>;
}

const ROLE_WORDS: Record<string, string> = { owner: "Owner", commenter: "Can comment", viewer: "Can view" };
/** Who owns the task and who can see it, from the people list the task page reads (the session's owner when Code serves none). */
export function RailPeople({ session }: { session: ReadSession }) {
 const host = useAppHost(), api = useMemo(() => createPeopleApi(host), [host]);
 const list = useQuery({ queryKey: ["session", session.sessionId, "people"], retry: false, queryFn: () => api.list(session.sessionId) });
 if (list.isPending) return <Loading label="Loading who is on this task" />;
 const rows = list.data === undefined ? [] : [
  ...list.data.people.people.filter(person => person.role !== "denied").map(person => ({ key: person.personId, name: person.name, you: person.you, role: ROLE_WORDS[person.role] ?? "Access unavailable", via: person.method !== undefined && Object.hasOwn(SESSION_PEOPLE_METHOD_LABELS, person.method) ? SESSION_PEOPLE_METHOD_LABELS[person.method as keyof typeof SESSION_PEOPLE_METHOD_LABELS] : undefined })),
  ...(list.data.sharedWith ?? []).map(shared => ({ key: "shared-" + shared.developerId, name: shared.name, you: false, role: ROLE_WORDS[shared.role] ?? "Access unavailable", via: undefined })),
 ];
 // Code serves no people list (or it names no one): the session still says who owns the task.
 const shown = rows.length > 0 ? rows : [{ key: "owner", name: session.owner.name, you: session.you.owner, role: "Owner", via: undefined }];
 return <Stack gap="sm">
  <List listStyleType="none" spacing={6} aria-label="People on this task">{shown.map(person => <List.Item key={person.key}>
   <Text size="sm" component="span"><VisibleText text={person.name} />{person.you ? " (you)" : ""}</Text>
   <Text size="xs" c="dimmed" component="span"> · {person.role}{person.via === undefined ? "" : " · " + person.via}</Text>
  </List.Item>)}</List>
  {list.isError && !notThere(list.error) && <ReadFailed words="Rovara couldn't read everyone on this task." error={list.error} retry={() => { void list.refetch(); }} />}
 </Stack>;
}

/** The agent's activity: each step, its words and tool calls as plain lines, with the raw arguments and results behind Details. */
export function RailActivity({ activity, steers }: { activity: ReturnType<typeof useSessionActivity>; steers?: SteerLookup | undefined }) {
 const { state, items, ended, retry } = activity, repos = useContext(RepoNamesContext), critics = criticOperations(items), retried = retriedFailures(items), failedOps = failedSteps(items), reviewed = finishedReviewItems(items, ended);
 // The same tool line twice in a row is said once (G1204-74); a repeated "tool isn't available" slip is one line that says how many times.
 const once = withoutRepeatedTools(items, failedOps, repos);
 if (state.load === "hidden" || state.load === "unavailable") return <Quiet>Live activity isn't available for this session.</Quiet>;
 if (state.load === "loading") return state.trouble === "stopped" ? <ReadFailed words="Couldn't load what the agent is doing." error={undefined} retry={retry} /> : <Loading label="Loading the agent's activity" />;
 return <Stack gap="xs">
  {items.length === 0
   ? <Quiet>{ended ? "No activity was recorded for this session. Rovara keeps it for 14 days." : "Nothing yet. The agent's steps, messages and tool calls appear here as it works."}</Quiet>
   : <Stack gap={6} role="log" aria-label="Agent activity">{groupActivity(once.items, critics, steers).map(entry => {
    if (entry.kind === "meta") return <Stack key={"m:" + entry.operationId} gap={2}><Text size="sm" c="dimmed">{metaHeader(entry.items.length)}</Text><DetailsToggle label="Show">{entry.items.map(meta => <Stack key={meta.sequence + ":" + meta.kind} gap={2}><Text size="xs" c="dimmed">{metaLabel(meta)}</Text><Text size="xs" style={{ whiteSpace: "pre-wrap" }}><VisibleText text={meta.kind === "message" ? plainAgentWords(meta.text) : meta.text} /></Text></Stack>)}</DetailsToggle></Stack>;
    const item = entry.item, key = activityKey(item), folded = foldedText(item, critics.has(item.operationId));
    if (folded !== undefined) return <Stack key={key} gap={2}><Text size="sm" c="dimmed"><VisibleText text={folded.summary} /></Text><DetailsToggle label={TECHNICAL_DETAIL}><Text size="xs" style={{ whiteSpace: "pre-wrap" }}><VisibleText text={folded.detail} /></Text></DetailsToggle></Stack>;
    switch (item.kind) {
     case "step": return <Text key={key} size="xs" c="dimmed" fw={600} mt={6}><VisibleText text={stepWords(item.label)} />{item.status === undefined ? null : <> · <StepStatusText label={item.label} status={item.status} /></>}</Text>;
     case "message": { const steer = item.role === "user" ? steers?.(item.text) : undefined; return steer !== undefined
      ? <Text key={key} size="sm"><strong><VisibleText text={steerLead(steer)} /></strong> <VisibleText text={steer.text} /></Text>
      : item.role === "user"
      ? <Stack key={key} gap={2}><Text size="sm">Instructions given to the agent</Text><DetailsToggle><Text size="xs" style={{ whiteSpace: "pre-wrap" }}><VisibleText text={plainAgentWords(item.text)} /></Text></DetailsToggle></Stack>
      : item.text === "" ? null : <Stack key={key} gap={2}>{messageParts(item.text).map((part, index) => part.kind === "prose"
       ? <Text key={index} size="sm" style={{ whiteSpace: "pre-wrap" }}><VisibleText text={part.text} /></Text>
       : <Stack key={index} gap={2}><Text size="sm" c="dimmed">{part.label}</Text><DetailsToggle><Text size="xs" style={{ whiteSpace: "pre-wrap" }}><VisibleText text={part.text} /></Text></DetailsToggle></Stack>)}</Stack>; }
     case "tool": return <ToolCallLine key={key} item={item} retried={retried.has(key)} stepFailed={failedOps.has(item.operationId)} times={once.times.get(key) ?? 1} />;
     case "note": if (isTechnicalNote(item.text)) return <Stack key={key} gap={2}><Text size="sm" c="dimmed">Technical note</Text><DetailsToggle><Text size="xs" style={{ whiteSpace: "pre-wrap" }}><VisibleText text={item.text} /></Text></DetailsToggle></Stack>;
      return <Text key={key} size="sm" c="dimmed"><VisibleText text={plainNote(item.text, reviewed.has(key))} /></Text>;
     default: return <Text key={key} size="sm" c="dimmed"><VisibleText text={item.text} /></Text>;
    }
   })}</Stack>}
  {state.trouble === "stopped" && <ReadFailed words="Couldn't load what the agent is doing." error={undefined} retry={retry} />}
  {state.trouble === "retrying" && <Quiet>Couldn't reach Rovara for a moment. Trying again.</Quiet>}
  {ended && items.length > 0 && <Quiet>The session has ended.</Quiet>}
 </Stack>;
}
