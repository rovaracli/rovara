import { useMemo, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AppOrgMembersResponseReaderSchema, ProjectMembersResponseSchema } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { createApiClient } from "../../../api/client.js";
import { useAppHost } from "../../../host.js";
import { Button } from "../../../design/Button.js";
import { DataTable } from "../../../design/DataTable.js";
import { Select } from "../../../design/Select.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { useAdminContext } from "../admin-context.js";
import { projectRoleLabel } from "./labels.js";
import { ReadState, useAdminRead } from "./read.js";

const peopleReader = { parse(value: unknown) { return { members: ProjectMembersResponseSchema.parse(value).members.map(person => ({ developerId: person.developerId, name: person.name, role: person.role, source: person.source })) }; } };
const candidatesReader = { parse(value: unknown) { return { members: AppOrgMembersResponseReaderSchema.parse(value).members.map(person => ({ developerId: person.developerId, name: person.name, role: person.role })) }; } };
type Candidates = ReturnType<typeof candidatesReader.parse>;

// Company owners and admins already act on every project, so a project role adds nothing for them.
const COMPANY_ACCESS: Record<string, string> = { owner: "Company owner – full access to every project", admin: "Company admin – full access to every project" };
const fullAccess = (role: string | undefined) => role === undefined ? undefined : COMPANY_ACCESS[role];
const grantReader = { parse(value: unknown) { const parsed = value as { member?: { developerId?: unknown; role?: unknown } }; if (typeof parsed?.member?.developerId !== "string" || parsed.member.role !== "contributor") throw new Error("invalid grant response"); return parsed.member; } };
const removeReader = { parse(value: unknown) { const parsed = value as { developerId?: unknown; removed?: unknown }; if (typeof parsed?.developerId !== "string" || typeof parsed.removed !== "boolean") throw new Error("invalid removal response"); return parsed; } };

function refusal(error: unknown) {
 if (error instanceof ApiError && error.status === 403) return "You don't have permission to change access for this project.";
 if (error instanceof ApiError && error.status === 404) return "This project or person isn't available in your company.";
 return "Access could not be changed. Refresh the project people list and try again.";
}

// Step 1: only company owners/admins use the existing company directory. A project's admins
// can remove now; their candidate read and Add picker belong to DEC 254zzz198 step 2.
function CompanyGrant({ busy, grant, read }: { busy: string | undefined; grant: (developerId: string) => Promise<void>; read: ReturnType<typeof useAdminRead<Candidates>> }) {
 const [person, setPerson] = useState("");
 const ready = read.isSuccess && !read.isFetching;
 const grantable = (developerId: string) => read.data?.members.some(member => member.developerId === developerId && fullAccess(member.role) === undefined) === true;
 function submit(event: FormEvent) {
  event.preventDefault();
  if (!ready || busy !== undefined || !grantable(person)) return;
  void grant(person);
 }
 return <ReadState read={read} label="company members">{data => ready && <form className="rv-project-people-grant" onSubmit={submit}>
  <Select label="Company member" value={person} onValueChange={setPerson} disabled={busy !== undefined} placeholder="Choose a person" options={data.members.map(member => { const mark = fullAccess(member.role); return { value: member.developerId, label: mark === undefined ? member.name : `${member.name} (${mark})`, disabled: mark !== undefined }; })} />
  <Button variant="primary" type="submit" disabled={busy !== undefined || !grantable(person)}>{busy === "grant" ? "Granting access…" : "Grant access"}</Button>
 </form>}</ReadState>;
}

type PersonRow = { developerId: string; name: string; role: keyof typeof projectRoleLabel; source: string };
function PeopleTable({ members, allowed, busy, remove, companyRoles }: { members: PersonRow[]; allowed: boolean; busy: string | undefined; remove: (developerId: string) => Promise<void>; companyRoles: Map<string, string> | undefined }) {
 if (members.length === 0) return <p>No project people were returned.</p>;
 const companyRole = (member: PersonRow) => companyRoles?.get(member.developerId);
 return <div className="rv-project-people-table"><DataTable caption="Project people" rows={members} rowKey={member => member.developerId} columns={[
  { key: "name", title: "Person", render: member => <VisibleText text={member.name} /> },
  { key: "role", title: "Project role", render: member => { const mark = fullAccess(companyRole(member)); return mark === undefined ? projectRoleLabel[member.role] : <>{mark}{member.source === "grant" && <><br /><span className="rv-muted">Also added to this project directly as {projectRoleLabel[member.role].toLowerCase()}: not needed</span></>}</>; } },
  { key: "source", title: "How they got access", render: member => fullAccess(companyRole(member)) !== undefined || member.source !== "grant" ? "Through their company role" : "Added to this project" },
  ...(allowed ? [{ key: "actions", title: "Actions", render: (member: PersonRow) => member.source === "grant" && member.role === "contributor" ? <Button variant="danger" disabled={busy !== undefined} onClick={() => { void remove(member.developerId); }}>{busy === member.developerId ? "Removing access…" : `Remove access for ${member.name}`}</Button> : <span className="rv-muted">None</span> }] : []),
 ]} /></div>;
}

// Only company owners/admins can read the company directory, so only they can mark owners and admins.
function CompanyPeople({ name, members, busy, grant, remove, self }: { self: ReadonlyMap<string, string>; name: string; members: PersonRow[]; busy: string | undefined; grant: (developerId: string) => Promise<void>; remove: (developerId: string) => Promise<void> }) {
 const read = useAdminRead("project-people-candidates", name, "/v1/app/org/members", candidatesReader);
 // The person looking at the page is known from their own sign-in even when the company list could not be read.
 const roles = useMemo(() => new Map<string, string>([...self, ...(read.data?.members.map(member => [member.developerId, member.role] as const) ?? [])]), [read.data, self]);
 return <><CompanyGrant busy={busy} grant={grant} read={read} /><PeopleTable members={members} allowed busy={busy} remove={remove} companyRoles={roles} /></>;
}

export function ProjectPeople({ name }: { name: string }) {
 const context = useAdminContext(), host = useAppHost(), query = useQueryClient(), api = useMemo(() => createApiClient(host), [host]);
 const read = useAdminRead("project-members", name, `/v1/app/projects/${encodeURIComponent(name)}/members`, peopleReader);
 const [busy, setBusy] = useState<string>(), [feedback, setFeedback] = useState<{ kind: "status" | "alert"; text: string }>();
 // Code applies the same live company/project permission check before GET, PUT and DELETE.
 // A browser's project role or cached navigation role is never evidence for these controls.
 const allowed = host.kind === "web" && !context.checking && read.isSuccess && !read.isFetching;
 const companyAdmin = context.role === "owner" || context.role === "admin";
 const self = useMemo(() => new Map<string, string>([[context.developerId, context.role]]), [context.developerId, context.role]);
 const path = (who: string) => `/v1/app/projects/${encodeURIComponent(name)}/members/${encodeURIComponent(who)}`;
 async function changed() {
  await Promise.all([query.invalidateQueries({ queryKey: ["admin", "project-members", context.orgId, context.developerId, name] }), query.invalidateQueries({ queryKey: ["nav"] })]);
 }
 async function grant(target: string) {
  if (!allowed || !companyAdmin || busy !== undefined) return;
  setBusy("grant"); setFeedback(undefined);
  try {
   await api.sendAnswer("PUT", path(target), {}, grantReader, { retry: "never" });
   setFeedback({ kind: "status", text: "Access granted." });
   await changed();
  } catch (error) { setFeedback({ kind: "alert", text: refusal(error) }); }
  finally { setBusy(undefined); }
 }
 async function remove(developerId: string) {
  if (!allowed || busy !== undefined) return;
  setBusy(developerId); setFeedback(undefined);
  try {
   const result = await api.sendAnswer("DELETE", path(developerId), {}, removeReader, { retry: "never" });
   if (!result.removed) { setFeedback({ kind: "alert", text: "Access was not removed. Refresh the project people list and try again." });return; }
   setFeedback({ kind: "status", text: "Access removed." });
   await changed();
  } catch (error) { setFeedback({ kind: "alert", text: refusal(error) }); }
  finally { setBusy(undefined); }
 }
 return <section className="rv-project-section" aria-labelledby={`project-people-${name}`}><h2 id={`project-people-${name}`}>Project people</h2><p>Company owners and admins can grant access. They and this project's administrators can remove direct project access.</p>
  {feedback && <p role={feedback.kind === "alert" ? "alert" : "status"}>{feedback.text}</p>}
  <ReadState read={read} label="project people">{data => <>
   {allowed && companyAdmin ? <CompanyPeople name={name} members={data.members} busy={busy} grant={grant} remove={remove} self={self} /> : <PeopleTable members={data.members} allowed={allowed} busy={busy} remove={remove} companyRoles={self} />}
  </>}</ReadState></section>;
}
