import { useTaskAction } from "../../api/task-action.js";
import { TaskActionNotice } from "./TaskActionNotice.js";
import { useMemo, useRef, useState, type ReactElement } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppOrgMembersResponseReaderSchema, AppProjectsResponseSchema, LEVEL_WORDS, principalKey, AgentPrincipalSchema, SessionSharePutResponseReaderSchema, SessionSharesResponseReaderSchema } from "@agentx/contracts/web";
import { createApiClient, type SendResult } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { isCurrentSessionRead, readSessionIdentity } from "../../api/session-safety.js";
import { createSessionApi, createTaskSessionApi } from "../../api/sessions.js";
import { useAppHost } from "../../host.js";
import { ConfirmInBrowser } from "../../confirm/ConfirmInBrowser.js";
import { Button } from "../../design/Button.js";
import { Dialog } from "../../design/Dialog.js";
import { TextField } from "../../design/TextField.js";
import { Select } from "../../design/Select.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
type Principal = ReturnType<typeof AgentPrincipalSchema.parse>;
type Shares = ReturnType<typeof SessionSharesResponseReaderSchema.parse>;
function knownPrincipalKey(value: Record<string, unknown>): string | undefined {
 const parsed = AgentPrincipalSchema.safeParse(value);
 return parsed.success ? principalKey(parsed.data) : undefined;
}
export function ShareDialog({ id, orgName, open: controlledOpen, onOpenChange, trigger, onCloseAutoFocus }: { id: string; orgName: string; open?: boolean; onOpenChange?: (open: boolean) => void; trigger?: ReactElement; onCloseAutoFocus?: (event: Event) => void }) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]), sessions = useMemo(() => createSessionApi(host), [host]), permissions = useMemo(() => createTaskSessionApi(host), [host]), query = useQueryClient();
 const [localOpen, setOpen] = useState(false), [search, setSearch] = useState(""), [kind, setKind] = useState("member"), [principal, setPrincipal] = useState<Principal>(), [level, setLevel] = useState<"view" | "use" | "edit">("view"), [busy, setBusy] = useState(false), [message, setMessage] = useState<string>(), [error, setError] = useState<string>();
 const open = controlledOpen ?? localOpen;
 const action = useTaskAction(host, "shares:" + id, open);
 const [confirmed, setConfirmed] = useState(false);
 const [pending, setPending] = useState<{ result: Exclude<SendResult<unknown>, { kind: "done" }>; key: string; level: string }>();
 const inFlight = useRef(false), sharesKey = ["session", id, "shares"];
 const shares = useQuery({ queryKey: sharesKey, queryFn: () => api.get("/v1/app/sessions/" + encodeURIComponent(id) + "/shares", SessionSharesResponseReaderSchema, undefined, { retry: "never" }), enabled: open, retry: false });
 const sessionKey = ["session", id], session = useQuery({ queryKey: sessionKey, queryFn: () => permissions.read(id), enabled: false, retry: false });
 const authorityUnread = shares.isError || shares.failureCount > 0 || session.isError || session.failureCount > 0 || session.data !== undefined && !session.data.you.actions.includes("share");
 const members = useQuery({ queryKey: ["session", id, "share-people"], queryFn: async () => { const answer = await api.get("/v1/app/org/members", AppOrgMembersResponseReaderSchema);return { members: answer.members.map(({ developerId, name, role, email }) => ({ developerId, name, role, email: email?.trim().toLocaleLowerCase() })) }; }, enabled: open, gcTime: 0, staleTime: 0 });
 const projects = useQuery({ queryKey: ["projects"], queryFn: () => api.get("/v1/app/projects", AppProjectsResponseSchema), enabled: open && kind === "project" });
 async function checkShare(): Promise<boolean> {
  return action.check(() => sessions.listShares(id), (value, request) => {
   const body = request.body, key = typeof body.principalKey === "string" ? body.principalKey : typeof body.principal === "object" && body.principal !== null ? knownPrincipalKey(body.principal as Record<string, unknown>) : undefined;
   return key !== undefined && (request.action === "unshare" ? !value.shares.some(share => knownPrincipalKey(share.principal) === key) : value.shares.some(share => knownPrincipalKey(share.principal) === key && share.level === body.level));
  });
 }
 function requireAuthority(): never { throw new ApiError(403, "FORBIDDEN", "Sharing or your permissions changed. Check the current sharing list."); }
 async function readAuthority(): Promise<() => void> {
  const person = await readSessionIdentity(host);
  const [currentShares, currentSession] = await Promise.all([shares.refetch(), session.refetch()]);
  const sharesBasis = query.getQueryState(sharesKey), sessionBasis = query.getQueryState(sessionKey);
  const check = () => {
   const latestShares = query.getQueryState(sharesKey), latestSession = query.getQueryState(sessionKey);
   if (!isCurrentSessionRead(host, person, id) || currentShares.isError || currentShares.isFetching || currentShares.failureCount > 0 || currentShares.data === undefined || sharesBasis === undefined || latestShares !== sharesBasis || latestShares.status !== "success" || latestShares.fetchFailureCount > 0 || latestShares.fetchStatus !== "idle" || latestShares.data !== currentShares.data ||
    currentSession.isError || currentSession.isFetching || currentSession.failureCount > 0 || currentSession.data === undefined || sessionBasis === undefined || latestSession !== sessionBasis || latestSession.status !== "success" || latestSession.fetchFailureCount > 0 || latestSession.fetchStatus !== "idle" || latestSession.data !== currentSession.data || !currentSession.data.you.actions.includes("share")) requireAuthority();
  };
  check();return check;
 }
 async function add() {
 if (action.locked || authorityUnread || principal === undefined || inFlight.current || pending !== undefined) return;inFlight.current = true;setBusy(true);setError(undefined);setMessage(undefined);
 try { let checkAuthority: () => void = requireAuthority;const result = await action.run("share", { requestId: crypto.randomUUID(), principal, level }, body => { checkAuthority();return api.send("PUT", "/v1/app/sessions/" + encodeURIComponent(id) + "/shares", body, SessionSharePutResponseReaderSchema, { retry: "never" }); }, async () => { checkAuthority = await readAuthority(); });if (result.kind === "done") { setMessage("Shared");void query.invalidateQueries({ queryKey: sharesKey }).catch(() => undefined); } else { setPending({ result, key: knownPrincipalKey(principal)!, level }); } } catch (failure) { setError(failure instanceof ApiError ? failure.message : "Couldn't change sharing. Try again."); } finally { inFlight.current = false;setBusy(false); }
 }
 async function remove(value: Record<string, unknown>) {
 const key = knownPrincipalKey(value);if (action.locked || authorityUnread || key === undefined || inFlight.current || pending !== undefined) return;
 inFlight.current = true;setBusy(true);setError(undefined);setMessage(undefined);
 try { let checkAuthority: () => void = requireAuthority;const result = await action.run("unshare", { requestId: crypto.randomUUID(), principalKey: key }, () => { checkAuthority();return sessions.unshare(id, key); }, async () => { checkAuthority = await readAuthority(); });if (result.kind !== "done") { setPending({ result, key, level: "removed" });return; }void query.invalidateQueries({ queryKey: sharesKey }).catch(() => undefined); }
 catch (failure) { setError(failure instanceof ApiError ? failure.message : "Couldn't remove sharing. Try again."); }
 finally { inFlight.current = false;setBusy(false); }
 }
 function changeOpen(value: boolean) {
 setOpen(value);onOpenChange?.(value);if (!value) { setSearch("");setPrincipal(undefined);query.removeQueries({ queryKey: ["session", id, "share-people"] }); }if (!value && confirmed) { setPending(undefined);setConfirmed(false);setMessage(undefined);setPrincipal(undefined); }
 }
 // DEC 254zzz84 (3): no separate email lookup. The company's member list (owners and admins only) already carries each member's email, so an email
 // typed here matches one member exactly (whole address, any case), never a part of one.
 const emailSearch = search.includes("@"), wanted = search.trim().toLocaleLowerCase();
 const filtered = members.isError ? [] : emailSearch ? members.data?.members.filter(member => member.email !== undefined && member.email === wanted) ?? [] : members.data?.members.filter(member => member.name.toLocaleLowerCase().includes(search.toLocaleLowerCase())) ?? [];
 function nameOf(value: Record<string, unknown>): string { if (value.kind === "org") return "Everyone in " + orgName;if (value.kind === "project" && typeof value.project === "string") return value.project;return members.data?.members.find(member => member.developerId === value.developerId)?.name ?? "Person"; }
 return <Dialog className="rv-action-dialog" title="Share this session" open={open} onOpenChange={changeOpen} onCloseAutoFocus={onCloseAutoFocus} trigger={trigger ?? <Button>Share</Button>}><p className="rv-muted">Work together here. Sharing this session doesn't change the agent's instructions.</p>{shares.isPending ? <Skeleton label="Loading sharing" /> : shares.isError ? <p role="alert"><VisibleText text={shares.error instanceof ApiError ? shares.error.message : "Couldn't load sharing. Try again."} /></p> : <ul className="rv-share-list">{shares.data.shares.map((share, index) => <li key={knownPrincipalKey(share.principal) ?? index}><VisibleText text={nameOf(share.principal)} /> <span className="rv-muted">{share.level in LEVEL_WORDS ? LEVEL_WORDS[share.level as keyof typeof LEVEL_WORDS] : "Access unavailable"}</span>{knownPrincipalKey(share.principal) !== undefined && <Button variant="quiet" disabled={action.locked || authorityUnread || busy || pending !== undefined} aria-label={"Remove " + nameOf(share.principal)} onClick={() => { void remove(share.principal); }}>Remove</Button>}</li>)}</ul>}
 <Select label="Share with" disabled={action.locked || authorityUnread || busy || pending !== undefined} value={kind} onValueChange={value => { setKind(value);setPrincipal(value === "org" ? { kind: "org" } : undefined);setMessage(undefined); }} options={[{ value: "member", label: "A person" }, { value: "project", label: "A project" }, { value: "org", label: "Everyone in " + orgName }]} />
 {kind === "member" && <><TextField label="Find a person" disabled={action.locked || authorityUnread || busy || pending !== undefined} value={search} maxLength={254} onChange={event => { setSearch(event.target.value);setPrincipal(undefined); }} />{emailSearch && members.data !== undefined && filtered.length === 0 && <p role="status">No matching colleague.</p>}<div className="rv-share-people">{filtered.map(member => <Button key={member.developerId} disabled={action.locked || authorityUnread || busy || pending !== undefined} aria-pressed={principal?.kind === "member" && principal.developerId === member.developerId} onClick={() => { setPrincipal({ kind: "member", developerId: member.developerId });setMessage(undefined); }}><VisibleText text={member.name} /></Button>)}</div>{members.isError && <p role="alert"><VisibleText text={members.error instanceof ApiError ? members.error.message : "Couldn't load people."} /></p>}</>}
 {kind === "project" && <>{projects.isPending && <Skeleton label="Loading projects" />}{projects.isError && <p role="alert"><VisibleText text={projects.error instanceof ApiError ? projects.error.message : "Couldn't load projects. Try again."} /></p>}<Select label="Project" disabled={projects.isPending || projects.isError || busy || pending !== undefined} onValueChange={project => setPrincipal({ kind: "project", project })} options={(projects.isError ? [] : projects.data?.projects ?? []).map(project => ({ value: project.name, label: project.name }))} /></>}
 <Select label="Access level" value={level} onValueChange={value => { if (value === "view" || value === "use" || value === "edit") setLevel(value); }} options={Object.entries(LEVEL_WORDS).map(([value, label]) => ({ value, label }))} disabled={action.locked || authorityUnread || busy || pending !== undefined} />
 <Button variant="primary" busy={busy} disabled={action.locked || authorityUnread || principal === undefined || pending !== undefined || shares.data === undefined || shares.isError || (kind === "member" && (members.isPending || members.isError)) || (kind === "project" && (projects.isPending || projects.isError))} onClick={() => { void add(); }}>Add share</Button><TaskActionNotice key={action.pendingKey} pending={action.unconfirmed} recovery={action.recovery} taskHref={"/app/sessions/" + encodeURIComponent(id)} check={checkShare} />{authorityUnread && <p role="alert">Current sharing or permissions are unavailable. Check the task before changing sharing.</p>}{message && <p><VisibleText text={message} /></p>}{error && <p role="alert"><VisibleText text={error} /></p>}{pending && <ConfirmInBrowser<Shares> onApplied={() => { void checkShare().then(resolved => { if (resolved) setConfirmed(true); }).catch(() => undefined); }} result={pending.result} subjectKey={sharesKey} isApplied={value => pending.level === "removed" ? !value.shares.some(share => knownPrincipalKey(share.principal) === pending.key) : value.shares.some(share => knownPrincipalKey(share.principal) === pending.key && share.level === pending.level)} />}</Dialog>;
}
