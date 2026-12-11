// Project people (mocks 12-11 frame 08): a note that owners and admins already have full access, a real table with a role picker, one row to add a person, and what each role can do.
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Anchor, Box, Flex, Group, NativeSelect, Paper, Table, Text } from "@mantine/core";
import { AppOrgMembersResponseReaderSchema, ProjectMembersResponseSchema } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { createApiClient } from "../../../api/client.js";
import { useAppHost } from "../../../host.js";
import { Button } from "../../../design/Button.js";
import { MantineAppearance } from "../../../design/MantineAppearance.js";
import { VisibleText, visibleText } from "../../../design/VisibleText.js";
import { paths } from "../../../paths.js";
import { useAdminContext } from "../admin-context.js";
import { projectRoleLabel } from "./labels.js";
import { addedOn, readPeopleExtras } from "./people-extras.js";
import { GRANTABLE_ROLE_LABEL, ROLE_MEANING, type GrantableRole } from "./people-roles.js";
import { ReadState, useAdminRead } from "./read.js";

const peopleReader = { parse(value: unknown) {
 const extras = readPeopleExtras(value);
 return { members: ProjectMembersResponseSchema.parse(value).members.map(person => ({ developerId: person.developerId, name: person.name, role: person.role, source: person.source, ...(person.grantedBy === undefined ? {} : { addedBy: person.grantedBy.name }), ...(extras.addedAt.has(person.developerId) ? { addedAt: extras.addedAt.get(person.developerId)! } : {}) })), extras };
} };
const candidatesReader = { parse(value: unknown) { return { members: AppOrgMembersResponseReaderSchema.parse(value).members.map(person => ({ developerId: person.developerId, name: person.name, role: person.role })) }; } };
type Candidates = ReturnType<typeof candidatesReader.parse>;

// Company owners and admins already act on every project, so a project role adds nothing for them.
const COMPANY_ACCESS: Readonly<Record<string, string>> = { owner: "Company owner", admin: "Company admin" };
const fullAccess = (role: string | undefined) => role === undefined ? undefined : COMPANY_ACCESS[role];
const grantReader = { parse(value: unknown) { const parsed = value as { member?: { developerId?: unknown; role?: unknown }; outcome?: unknown }; if (typeof parsed?.member?.developerId !== "string" || typeof parsed.member.role !== "string") throw new Error("invalid grant response"); return { ...parsed.member, ...(typeof parsed.outcome === "string" ? { outcome: parsed.outcome } : {}) }; } };
/** What Code did, in words: a role change says which way, a grant that was already there says so. */
const OUTCOME_WORDS: Readonly<Record<string, string>> = { promoted: "Made a maintainer.", demoted: "Made a contributor.", already_member: "They already have that role.", granted: "Access granted." };
const removeReader = { parse(value: unknown) { const parsed = value as { developerId?: unknown; removed?: unknown }; if (typeof parsed?.developerId !== "string" || typeof parsed.removed !== "boolean") throw new Error("invalid removal response"); return parsed; } };

function refusal(error: unknown) {
 // Code words two refusals of a role change itself: the last maintainer cannot be lowered (CONFIG_INVALID), and a role that changed under the person's hands (CHANGE_STALE). They are shown as sent.
 if (error instanceof ApiError && (error.code === "CONFIG_INVALID" || error.code === "CHANGE_STALE") && error.message !== "") return error.message;
 if (error instanceof ApiError && error.status === 403) return "You don't have permission to change access for this project.";
 if (error instanceof ApiError && error.status === 404) return "This project or person isn't available in your company.";
 return "Access could not be changed. Refresh the project people list and try again.";
}

type PersonRow = { developerId: string; name: string; role: keyof typeof projectRoleLabel; source: string; addedBy?: string; addedAt?: string };
type Candidate = { developerId: string; name: string };
const cell = { verticalAlign: "middle" } as const;

/** One row to add a person: who, as what, and the button. The picker lists the people the reader may add; the Add button stays off until one is chosen. */
function AddPerson({ company, candidates, roles, busy, grant }: { company: string; candidates: readonly Candidate[]; roles: readonly GrantableRole[]; busy: string | undefined; grant: (developerId: string, role: GrantableRole) => Promise<void> }) {
 const [person, setPerson] = useState(""), [role, setRole] = useState<GrantableRole>(roles[0] ?? "contributor");
 const grantable = candidates.some(candidate => candidate.developerId === person);
 function submit(event: FormEvent) { event.preventDefault();if (busy !== undefined || !grantable) return;void grant(person, role); }
 return <form onSubmit={submit} aria-label="Add a person">
  <Group gap="sm" align="center" wrap="wrap">
   <NativeSelect aria-label="Company member" flex="1 1 18rem" miw={0} value={person} onChange={event => setPerson(event.currentTarget.value)} disabled={busy !== undefined} data-testid="project-people-person">
    <option value="">{`Choose a person from ${company}`}</option>
    {candidates.map(candidate => <option key={candidate.developerId} value={candidate.developerId}>{visibleText(candidate.name)}</option>)}
   </NativeSelect>
   {/* One role to give is said, not offered: a picker with one choice would do nothing. */}
   {roles.length > 1 ? <NativeSelect aria-label="Role for the new person" w="11rem" value={role} onChange={event => setRole(event.currentTarget.value as GrantableRole)} disabled={busy !== undefined} data-testid="project-people-role">
    {roles.map(one => <option key={one} value={one}>{GRANTABLE_ROLE_LABEL[one]}</option>)}
   </NativeSelect> : <Text span size="sm" data-testid="project-people-role">{GRANTABLE_ROLE_LABEL[roles[0] ?? "contributor"]}</Text>}
   <Button variant="primary" type="submit" disabled={busy !== undefined || !grantable}>{busy === "grant" ? "Adding…" : "Add to project"}</Button>
  </Group>
 </form>;
}

function PeopleTable({ members, allowed, busy, remove, setRole, companyRoles, you, roles }: { members: PersonRow[]; allowed: boolean; busy: string | undefined; remove: (developerId: string) => Promise<void>; setRole: (developerId: string, role: GrantableRole) => Promise<void>; companyRoles: ReadonlyMap<string, string> | undefined; you: string; roles: readonly GrantableRole[] }) {
 if (members.length === 0) return <Text>No project people were returned.</Text>;
 // A person's role in the project can be changed only when Code says more than one role may be given; a company owner or admin has full access and no project role.
 const changeable = allowed && roles.length > 1;
 return <Table.ScrollContainer minWidth={560}><Table verticalSpacing="sm" aria-label="Project people" data-testid="project-people-table">
  <Table.Thead><Table.Tr><Table.Th>Person</Table.Th><Table.Th>Role in this project</Table.Th><Table.Th>How they got access</Table.Th>{allowed && <Table.Th><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>Actions</span></Table.Th>}</Table.Tr></Table.Thead>
  <Table.Tbody>{members.map(member => {
   const mark = fullAccess(companyRoles?.get(member.developerId)), viaCompany = mark !== undefined || member.source !== "grant";
   const roleCell = viaCompany ? <Text span c="dimmed">Full access</Text> : changeable && roles.includes(member.role as GrantableRole)
    ? <NativeSelect size="sm" w="11.5rem" aria-label={`Role for ${member.name}`} value={member.role} disabled={busy !== undefined} onChange={event => { void setRole(member.developerId, event.currentTarget.value as GrantableRole); }}>{roles.map(one => <option key={one} value={one}>{GRANTABLE_ROLE_LABEL[one]}</option>)}</NativeSelect>
    : <Text span>{projectRoleLabel[member.role]}</Text>;
   const how = viaCompany ? (mark ?? "Through their company role") : member.addedBy === undefined ? "Added to this project" : `Added by ${member.addedBy}${member.addedAt === undefined ? "" : ", " + addedOn(member.addedAt)}`;
   const removable = allowed && !viaCompany && member.source === "grant";
   return <Table.Tr key={member.developerId}>
    <Table.Td style={cell}><Text span><VisibleText text={member.name} /></Text>{member.developerId === you && <Text span c="dimmed" size="sm" ml={6}>you</Text>}</Table.Td>
    <Table.Td style={cell}>{roleCell}</Table.Td>
    <Table.Td style={cell}><Text span size="sm"><VisibleText text={how} /></Text></Table.Td>
    {allowed && <Table.Td style={{ ...cell, textAlign: "right" }}>{removable && <Anchor component="button" type="button" size="sm" c="var(--rv-accent-text)" disabled={busy !== undefined} aria-label={`Remove access for ${member.name}`} onClick={() => { void remove(member.developerId); }}>{busy === member.developerId ? "Removing…" : "Remove"}</Anchor>}</Table.Td>}
   </Table.Tr>;
  })}</Table.Tbody>
 </Table></Table.ScrollContainer>;
}

/** Only company owners and admins can read the company directory, so only they can mark owners and admins and list everyone to add; nobody else triggers the read. */
function WithDirectory({ name, children }: { name: string; children: (directory: Candidates["members"] | undefined, failed: unknown) => ReactNode }) {
 const read = useAdminRead("project-people-candidates", name, "/v1/app/org/members", candidatesReader);
 return <>{children(read.data?.members, read.isError ? read.error : undefined)}</>;
}

export function ProjectPeople({ name }: { name: string }) { return <MantineAppearance><ProjectPeopleView name={name} /></MantineAppearance>; }

function ProjectPeopleView({ name }: { name: string }) {
 const context = useAdminContext(), host = useAppHost(), query = useQueryClient(), api = useMemo(() => createApiClient(host), [host]);
 const read = useAdminRead("project-members", name, `/v1/app/projects/${encodeURIComponent(name)}/members`, peopleReader);
 const [busy, setBusy] = useState<string>(), [feedback, setFeedback] = useState<{ kind: "status" | "alert"; text: string }>();
 // Code applies the same live company/project permission check before GET, PUT and DELETE.
 // A browser's project role or cached navigation role is never evidence for these controls.
 const allowed = host.kind === "web" && !context.checking && read.isSuccess && !read.isFetching;
 const companyAdmin = context.role === "owner" || context.role === "admin";
 const path = (who: string) => `/v1/app/projects/${encodeURIComponent(name)}/members/${encodeURIComponent(who)}`;
 async function changed() {
  await Promise.all([query.invalidateQueries({ queryKey: ["admin", "project-members", context.orgId, context.developerId, name] }), query.invalidateQueries({ queryKey: ["nav"] })]);
 }
 async function put(target: string, role: GrantableRole, done: string) {
  if (busy !== undefined) return;
  setBusy(target); setFeedback(undefined);
  try {
   const result = await api.sendAnswer("PUT", path(target), { role }, grantReader, { retry: "never" });
   setFeedback({ kind: "status", text: OUTCOME_WORDS[result.outcome ?? ""] ?? done });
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
 const render = (data: ReturnType<typeof peopleReader.parse>, directory: Candidates["members"] | undefined, directoryFailed: unknown) => {
  const { extras } = data, roles = extras.grantable;
  const companyRoles = new Map<string, string>([[context.developerId, context.role], ...(directory?.map(member => [member.developerId, member.role] as const) ?? [])]);
  const inProject = new Set(data.members.map(member => member.developerId));
  // Company owners and admins pick from the company directory (owners and admins themselves are not listed: they already have full access);  a maintainer picks from the people Code lists for them, and only when Code says maintainers may add.
  const candidates: Candidate[] | undefined = companyAdmin ? (directory === undefined ? undefined : directory.filter(member => !inProject.has(member.developerId) && fullAccess(member.role) === undefined).map(member => ({ developerId: member.developerId, name: member.name })))
   : extras.maintainerMayAdd && extras.candidates !== undefined ? extras.candidates.filter(member => !inProject.has(member.developerId)) : undefined;
  const mayAdd = allowed && (companyAdmin || extras.maintainerMayAdd) && candidates !== undefined;
  const shownRoles = roles.filter(role => role === "contributor" || roles.length > 1 || data.members.some(member => member.role === role));
  return <Box data-testid="project-people">
   <Paper withBorder p="sm" mb="md" style={{ borderInlineStartWidth: 3, borderInlineStartColor: "var(--rv-accent, #3b5bdb)" }} data-testid="project-people-note">
    <Group justify="space-between" wrap="wrap" gap="xs"><Text size="sm">Company owners and admins already have full access to every project. You don't need to add them here.</Text>{companyAdmin && <Anchor component={Link} size="sm" c="var(--rv-accent-text)" to={paths.admin.people + "/roles"}>See company roles</Anchor>}</Group>
   </Paper>
   {feedback && <Text role={feedback.kind === "alert" ? "alert" : "status"} mb="sm"><VisibleText text={feedback.text} /></Text>}
   <PeopleTable members={data.members} allowed={allowed} busy={busy} remove={remove} setRole={(who, role) => put(who, role, "Role changed.")} companyRoles={companyRoles} you={context.developerId} roles={allowed ? roles : []} />
   {companyAdmin && directoryFailed !== undefined && <Text size="sm" c="dimmed" mt="md" role="status">{directoryFailed instanceof ApiError && directoryFailed.status === 403 ? "You don't have permission to view company members." : "Couldn't read your company's people, so nobody can be added from here right now."}</Text>}
   {mayAdd && !companyAdmin && !extras.candidatesComplete && <Text size="sm" c="dimmed" mt="md" data-testid="project-people-add-cut">Only some of your company&apos;s people are listed. Someone who is missing can be added by a company owner or admin.</Text>}
   {mayAdd && candidates.length === 0 && <Text size="sm" c="dimmed" mt="md" data-testid="project-people-add-none">Everyone you can add is already in this project.</Text>}
   {mayAdd && candidates.length > 0 && <Box mt="md" data-testid="project-people-add"><AddPerson key={candidates.length} company={context.company} candidates={candidates} roles={roles} busy={busy} grant={(who, role) => put(who, role, "Access granted.")} /></Box>}
   {/* Not SimpleGrid: its responsive columns write a style tag by innerHTML, which Cloud's page policy (Trusted Types) blocks. Side by side when there is room, all of one width. */}
   <Flex wrap="wrap" gap="md" mt="md" data-testid="project-people-roles">
    {shownRoles.map(role => <Paper key={role} p="md" bg="var(--rv-bg-subtle, var(--rv-bg))" radius="sm" flex="1 1 18rem" miw={0}><Text fw={600} size="sm">{GRANTABLE_ROLE_LABEL[role]}</Text><Text size="sm" c="dimmed">{ROLE_MEANING[role]}</Text></Paper>)}
   </Flex>
  </Box>;
 };
 return <ReadState read={read} label="project people" refresh={false}>{data => companyAdmin ? <WithDirectory name={name}>{(directory, failed) => render(data, directory, failed)}</WithDirectory> : render(data, undefined, undefined)}</ReadState>;
}
