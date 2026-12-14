// ONE-PLAN 1213 (TODAY-AND-TASK-UX-1213 section 4.2): the People tab of the task page's side panel. Who is on this task (Owner, Can comment, Can view), add, change a role, remove (one confirm), take ownership, and "Who can decide now" at the foot.
// The request and safety logic is the deleted `screens/session/PeoplePanel.tsx`'s, unchanged in what it protects: Code decides who may do what (`canManage`, `canTakeOwnership`), every change is sent with the revision the page read after a fresh
// read of the list, a change Code asks the person to confirm waits here, and a failure is said in fixed words (people-failure.ts), never the server's own text.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, Group, NativeSelect, Paper, Stack, Text } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PEOPLE_NOT_AVAILABLE_TEXT, SESSION_PEOPLE_METHOD_LABELS, type SessionPeopleAddBody, type SessionPeopleOwnershipBody, type SessionPeopleRoleBody } from "@agentx/contracts/web";
import { useTaskAction } from "../../api/task-action.js";
import { ApiError } from "../../api/errors.js";
import { servedReadState } from "../../api/served-read.js";
import { createPeopleApi } from "../../api/people.js";
import { useAppHost } from "../../host.js";
import { safeExternalUrl } from "../../text/links.js";
import { Button } from "../../design/Button.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { clockTime } from "../session/task-time.js";
import { TaskActionNotice } from "../session/TaskActionNotice.js";
import { panelError, peopleFailure, peopleNotServed, PEOPLE_SOLO_WORDS, type PeopleFailure } from "./people-failure.js";
import { PEOPLE_WORDS, ROLE_LINES, ROLE_WORDS } from "./side-panel-words.js";
import { RULE } from "./links.js";

const POLL_MS = 3000;
type Role = "owner" | "commenter" | "viewer";
const ROLE_OPTIONS = [{ value: "owner", label: ROLE_WORDS.owner }, { value: "commenter", label: ROLE_WORDS.commenter }, { value: "viewer", label: ROLE_WORDS.viewer }] as const;
/** Code answers 404 or 501 for a People route it does not serve on this install: the panel says so in fixed words and nothing else breaks. */
const notServed = (error: unknown) => error instanceof ApiError && (error.status === 501 || (error.status === 404 && error.code !== "SESSION_NOT_FOUND" && error.code !== "TASK_NOT_FOUND"));
interface Waiting { confirmUrl: string; expiresAt: string; revision: number }
/** A change that asks once before it is sent: removing a person, or making someone an owner. */
type Ask = { kind: "remove"; personId: string; name: string } | { kind: "owner"; personId: string; name: string } | { kind: "add-owner"; developerId: string; name: string };

export const peopleKey = (id: string) => ["session", id, "people"] as const;

/** The people read, one query for the header's circles and the panel's list (the same key, so one request serves both). Only while the page is visible; `poll` follows a change that waits for the person's confirm. */
export function usePeopleRead(id: string, enabled: boolean, poll: number | false = false) {
 const host = useAppHost(), api = useMemo(() => createPeopleApi(host), [host]);
 return useQuery({ queryKey: peopleKey(id), retry: false, enabled, refetchInterval: poll, queryFn: () => api.list(id) });
}

/** The initials of a name in a small circle. */
export function Initials({ name, size = 28 }: { name: string; size?: number }) {
 const text = visibleText(name).trim().split(/\s+/u).slice(0, 2).map(part => Array.from(part)[0] ?? "").join("").toUpperCase();
 return <Box component="span" aria-hidden="true" display="inline-flex" w={size} h={size} flex="none" fz={size > 24 ? 11 : 10} fw={600} c="var(--rv-text)" bg="var(--rv-bg-sunken)" style={{ alignItems: "center", justifyContent: "center", borderRadius: "50%", border: RULE }}>{text}</Box>;
}

/** The sign-in label of a person, only when two on the list share a name (that is what it is for). */
const methodLabel = (person: { method?: string | undefined }, shared: boolean): string | undefined =>
 shared && person.method !== undefined && Object.hasOwn(SESSION_PEOPLE_METHOD_LABELS, person.method) ? SESSION_PEOPLE_METHOD_LABELS[person.method as keyof typeof SESSION_PEOPLE_METHOD_LABELS] : undefined;

/** Plain words for a failed request, and the fixed Ref code beside them (never the server's own text). */
function FailureRef({ failure }: { failure: PeopleFailure }) { return failure.ref === undefined ? null : <Text size="xs" c="dimmed" data-testid="people-failure-ref"><code>Ref <VisibleText text={failure.ref} /></code></Text>; }

export function PeopleTab({ id, deciders }: { id: string; deciders?: string | undefined }) {
 const host = useAppHost(), api = useMemo(() => createPeopleApi(host), [host]), query = useQueryClient();
 const [busy, setBusy] = useState(false), [message, setMessage] = useState<string>(), [error, setError] = useState<PeopleFailure>(), [asking, setAsking] = useState<Ask>();
 const [waiting, setWaitingState] = useState<Waiting>(), [candidateId, setCandidateId] = useState<string>(), [addRole, setAddRole] = useState<Role>("commenter");
 const inFlight = useRef(false), waitingRef = useRef<Waiting>(undefined), key = peopleKey(id);
 const setWaiting = useCallback((next: Waiting | undefined) => { waitingRef.current = next;setWaitingState(next); }, []);
 // A change waits until Code's list shows it (its revision moved), or its time ends: each read of the list checks.
 const list = usePeopleRead(id, true, waiting === undefined ? false : POLL_MS);
 const authorityUnread = !list.isSuccess || list.failureCount > 0;
 const action = useTaskAction(host, "people:" + id, !authorityUnread && (list.data?.people.canManage === true || list.data?.people.canTakeOwnership === true));
 const { data, staleSince } = servedReadState(list);
 const view = data?.people, canManage = view?.canManage === true;
 const candidates = useQuery({ queryKey: [...key, "candidates"], queryFn: () => api.candidates(id), enabled: canManage, retry: false, staleTime: 0 });
 useEffect(() => {
  if (waiting === undefined) return;
  const left = Date.parse(waiting.expiresAt) - Date.now();
  const timer = setTimeout(() => { setWaiting(undefined);setMessage("This change wasn't confirmed in time. Check before making another change."); }, Math.min(Math.max(left, 0), 2_000_000_000));
  return () => { clearTimeout(timer); };
 }, [waiting, setWaiting]);
 async function checkPeople(): Promise<boolean> {
  return action.check(() => api.list(id), (answer, request) => {
   const body = request.body, people = answer.people.people;
   if (request.action === "ownership") return people.some(person => person.you && person.role === "owner");
   // Code's served person entries have personId, not the Cloud developerId an add sends. A changed revision cannot identify that addition (R4).
   if (request.action === "add") return false;
   return people.some(person => person.personId === body.personId && person.role === body.role);
  });
 }
 // The list moved past the revision a waiting change was made against: ask Code whether the change landed.
 const revision = data?.people.revision;
 useEffect(() => {
  const held = waitingRef.current;
  if (held === undefined || revision === undefined || revision === held.revision) return;
  void checkPeople().then(resolved => { if (resolved) { setWaiting(undefined);setMessage(PEOPLE_WORDS.done);void query.invalidateQueries({ queryKey: ["session", id], exact: true });void query.invalidateQueries({ queryKey: [...key, "candidates"] }); } }).catch(() => undefined);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- one check per new revision
 }, [revision]);
 function requirePeopleRead(): never { throw panelError(403, "FORBIDDEN", "These people or your permissions changed. Check the current list."); }
 async function readAuthority(expected: number, ownership = false): Promise<() => void> {
  // Refetch through the shared query: failures drop rendered authority, and a cancelled older response cannot replace a newer refusal after remount.
  const current = await list.refetch(), basis = query.getQueryState(key);
  const check = () => {
   const latest = query.getQueryState(key);
   if (current.isError || current.isFetching || current.failureCount > 0 || current.data === undefined || basis === undefined || latest !== basis || latest.status !== "success" || latest.fetchFailureCount > 0 || latest.fetchStatus !== "idle" || latest.data !== current.data || current.data.people.revision !== expected || !(ownership ? current.data.people.canTakeOwnership : current.data.people.canManage)) requirePeopleRead();
  };
  check();return check;
 }
 async function run(kind: "role" | "add" | "ownership", body: SessionPeopleRoleBody | SessionPeopleAddBody | SessionPeopleOwnershipBody) {
  if (action.locked || authorityUnread || inFlight.current || view === undefined) return;
  inFlight.current = true;setBusy(true);setError(undefined);setMessage(undefined);setAsking(undefined);
  try {
   let checkAuthority: () => void = requirePeopleRead;
   const answer = await action.run(kind, { ...body }, frozen => {
    checkAuthority();
    return kind === "role" ? api.role(id, frozen as unknown as SessionPeopleRoleBody) : kind === "add" ? api.add(id, frozen as unknown as SessionPeopleAddBody) : api.takeOwnership(id, frozen as unknown as SessionPeopleOwnershipBody);
   }, async () => { checkAuthority = await readAuthority(body.expectedPeopleRevision, kind === "ownership"); });
   if (answer.status === "COMMITTED") { query.setQueryData<NonNullable<typeof list.data>>(key, old => ({ ...old, people: answer.people }));setMessage(PEOPLE_WORDS.done);void query.invalidateQueries({ queryKey: ["session", id], exact: true });void query.invalidateQueries({ queryKey: [...key, "candidates"] }); }
   else if (answer.status === "PENDING") setWaiting({ confirmUrl: answer.confirmUrl, expiresAt: answer.expiresAt, revision: view.revision });
  } catch (failure) {
   setError(peopleFailure(failure, "write"));
   // A stale list: read it again so the next try is against what Code shows now.
   if (failure instanceof ApiError && failure.status === 409) void list.refetch();
  } finally { inFlight.current = false;setBusy(false); }
 }
 const change = (personId: string, role: SessionPeopleRoleBody["role"]) => { if (view !== undefined) void run("role", { requestId: crypto.randomUUID(), expectedPeopleRevision: view.revision, personId, role }); };
 const add = (developerId: string, role: Role) => { if (view !== undefined) void run("add", { requestId: crypto.randomUUID(), expectedPeopleRevision: view.revision, developerId, role }); };
 const safeConfirm = waiting === undefined ? undefined : safeExternalUrl(waiting.confirmUrl);
 const locked = action.locked || authorityUnread || busy || waiting !== undefined;
 const present = view?.people.filter(person => person.role !== "denied") ?? [];
 const names = new Map<string, number>();
 for (const person of present) names.set(person.name, (names.get(person.name) ?? 0) + 1);
 const confirmWords = asking === undefined ? undefined : asking.kind === "remove" ? PEOPLE_WORDS.remove(asking.name) : PEOPLE_WORDS.makeOwner(asking.name);
 const confirmed = () => {
  if (asking === undefined) return;
  if (asking.kind === "remove") change(asking.personId, "denied");
  else if (asking.kind === "owner") change(asking.personId, "owner");
  else add(asking.developerId, "owner");
 };
 return <Stack gap={12} data-testid="people-panel">
  {list.isPending && <Skeleton label="Loading who is on this task" />}
  {staleSince !== undefined && <Text size="xs" c="dimmed" role="status">Updated {clockTime(staleSince)} · Reconnecting</Text>}
  {list.isError && staleSince === undefined && (peopleNotServed(list.error)
   ? <Text size="sm" c="dimmed" role="status" data-testid="people-solo">{PEOPLE_SOLO_WORDS}</Text>
   : notServed(list.error)
   ? <Text size="sm" role="status" data-testid="people-unavailable">{PEOPLE_NOT_AVAILABLE_TEXT}</Text>
   : <><div role="alert"><Text size="sm"><VisibleText text={peopleFailure(list.error, "read").text} /></Text><Button onClick={() => { void list.refetch(); }}>Try again</Button></div><FailureRef failure={peopleFailure(list.error, "read")} /></>)}
  {view !== undefined && <>
   {view.canTakeOwnership && <Paper withBorder p={10} bg="var(--rv-bg-raised)" data-testid="people-no-owner"><Group justify="space-between" gap={8}><Text size="sm">{PEOPLE_WORDS.noOwner}</Text>
    <Button disabled={locked} onClick={() => { void run("ownership", { requestId: crypto.randomUUID(), expectedPeopleRevision: view.revision }); }}>{PEOPLE_WORDS.takeOwnership}</Button></Group></Paper>}
   <Text component="h3" size="sm" fw={600}>{PEOPLE_WORDS.onThisTask} <Text span inherit c="dimmed" fw={400}>{present.length}</Text></Text>
   <Stack component="ul" gap={8} m={0} p={0} style={{ listStyle: "none" }} aria-label="People on this task">{present.map(person => {
    const label = methodLabel(person, (names.get(person.name) ?? 0) > 1);
    const roleWord = Object.hasOwn(ROLE_WORDS, person.role) ? ROLE_WORDS[person.role as keyof typeof ROLE_WORDS] : "Access unavailable";
    // T2: a role this page does not know ("unknown", a word a newer Code added) shows no role to change and no Remove: only the three roles a person can hold, and not "denied", are acted on.
    const changeable = person.role === "owner" || person.role === "commenter" || person.role === "viewer";
    return <li key={person.personId} data-testid="people-row"><Group gap={8} wrap="nowrap" align="flex-start">
     <Initials name={person.name} />
     <Stack gap={4} flex={1} miw={0}>
      <Text size="sm" style={{ overflowWrap: "anywhere" }}><span data-testid="people-name"><VisibleText text={person.name} /></span>{person.you && <Text span inherit c="dimmed"> (you)</Text>}{label !== undefined && <Text span inherit c="dimmed"> · {label}</Text>}</Text>
      {canManage && changeable
       ? <Group gap={8} wrap="nowrap">
         <NativeSelect size="xs" aria-label={"Role for " + visibleText(person.name)} value={Object.hasOwn(ROLE_WORDS, person.role) ? person.role : ""} disabled={locked} data={ROLE_OPTIONS.map(option => ({ value: option.value, label: option.label }))}
          onChange={event => { const value = event.currentTarget.value; if (value === person.role || !(value === "owner" || value === "commenter" || value === "viewer")) return; if (value === "owner") setAsking({ kind: "owner", personId: person.personId, name: person.name });else change(person.personId, value); }} />
         <Button variant="quiet" disabled={locked} aria-label={"Remove " + visibleText(person.name)} onClick={() => { setAsking({ kind: "remove", personId: person.personId, name: person.name }); }}>Remove</Button>
        </Group>
       : <Text size="xs" c="dimmed" data-testid="people-role">{roleWord}</Text>}
     </Stack>
    </Group></li>;
   })}</Stack>
   {!canManage && !view.canTakeOwnership && <Text size="xs" c="dimmed" data-testid="people-read-only">{PEOPLE_WORDS.readOnly}</Text>}
   {asking !== undefined && confirmWords !== undefined && <Paper withBorder p={10} bg="var(--rv-bg-raised)" role="group" aria-label="Confirm this change" data-testid="people-confirm">
    <Stack gap={8}><Text size="sm"><VisibleText text={confirmWords} /></Text>
     <Group gap={8}><Button variant={asking.kind === "remove" ? "danger" : "primary"} disabled={locked} onClick={confirmed}>{asking.kind === "remove" ? PEOPLE_WORDS.removeYes : PEOPLE_WORDS.makeOwnerYes}</Button><Button variant="quiet" onClick={() => { setAsking(undefined); }}>{PEOPLE_WORDS.cancel}</Button></Group></Stack>
   </Paper>}
   {canManage && <Stack gap={8} role="group" aria-label="Add a person" pt={8} style={{ borderTop: RULE }}>
    <Text component="h3" size="sm" fw={600}>{PEOPLE_WORDS.addTitle}</Text>
    {candidates.isPending && <Skeleton label="Loading people you can add" />}
    {candidates.isError && (notServed(candidates.error)
     ? <Text size="sm" role="status" data-testid="people-add-unavailable">{PEOPLE_NOT_AVAILABLE_TEXT}</Text>
     : <><Text size="sm" role="alert"><VisibleText text={peopleFailure(candidates.error, "candidates").text} /></Text><FailureRef failure={peopleFailure(candidates.error, "candidates")} /></>)}
    {candidates.data !== undefined && (candidates.data.candidates.length === 0
     ? <Text size="sm" c="dimmed">{PEOPLE_WORDS.nobodyToAdd}</Text>
     : <>
      <NativeSelect label="Person" value={candidateId ?? ""} disabled={locked} data={[{ value: "", label: "Choose a person", disabled: true }, ...candidates.data.candidates.map(entry => ({ value: entry.developerId, label: entry.name }))]} onChange={event => { setCandidateId(event.currentTarget.value); }} />
      <NativeSelect label="Add as" value={addRole} disabled={locked} data={ROLE_OPTIONS.map(option => ({ value: option.value, label: option.label }))} description={ROLE_LINES[addRole]} onChange={event => { const value = event.currentTarget.value; if (value === "owner" || value === "commenter" || value === "viewer") setAddRole(value); }} />
      {!candidates.data.complete && <Text size="xs" c="dimmed">{PEOPLE_WORDS.someListed}</Text>}
      <span><Button variant="secondary" busy={busy} disabled={locked || candidateId === undefined || candidateId === ""} onClick={() => {
       if (candidateId === undefined || candidateId === "") return;
       if (addRole === "owner") setAsking({ kind: "add-owner", developerId: candidateId, name: candidates.data.candidates.find(entry => entry.developerId === candidateId)?.name ?? "this person" });
       else add(candidateId, addRole);
      }}>{PEOPLE_WORDS.addPerson}</Button></span>
     </>)}
   </Stack>}
  </>}
  {waiting !== undefined && <div role="status" data-testid="people-waiting"><Text size="sm">{PEOPLE_WORDS.waiting}</Text><Group gap={8}>{safeConfirm !== undefined && <Button onClick={() => { host.openExternal(safeConfirm); }}>{PEOPLE_WORDS.confirmTitle}</Button>}<Button variant="quiet" onClick={() => { setWaiting(undefined);setMessage("Stopped waiting here. The change is still unconfirmed. Check before making another change."); }}>{PEOPLE_WORDS.cancel}</Button></Group></div>}
  {message && <Text size="sm" role="status" data-testid="people-message"><VisibleText text={message} /></Text>}
  {error && <><Text size="sm" role="alert"><VisibleText text={error.text} /></Text><FailureRef failure={error} /></>}
  <TaskActionNotice key={action.pendingKey} pending={action.unconfirmed} recovery={action.recovery} taskHref={"/app/sessions/" + encodeURIComponent(id)} check={checkPeople} />
  {deciders !== undefined && deciders.trim() !== "" && <Stack gap={2} pt={8} style={{ borderTop: RULE }} data-testid="people-deciders"><Text component="h3" size="sm" fw={600}>{PEOPLE_WORDS.decideNow}</Text><Text size="sm"><VisibleText text={deciders} /></Text></Stack>}
 </Stack>;
}
