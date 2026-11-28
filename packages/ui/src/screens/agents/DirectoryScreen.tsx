import { useEffect, useRef, useState } from "react";
import { Anchor, Button as MantineButton, Flex, Group, Paper, Stack, Tabs, Text, TextInput, ThemeIcon } from "@mantine/core";
import { Plus, Search, Workflow } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { AgentIdSchema, AgentScopeSchema } from "@agentx/contracts/web";
import { useAgents, useAgent, type AgentScope } from "../../api/agents.js";
import { ApiError } from "../../api/errors.js";
import { paths } from "../../paths.js";
import { PageHeader } from "../../design/PageHeader.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { Dialog } from "../../design/Dialog.js";
import { Skeleton } from "../../design/Skeleton.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { LargerScreen } from "../../shell/LargerScreen.js";
import { useAgentMembers } from "./agent-context.js";
import { AgentProfileScreen } from "./AgentProfileScreen.js";
import "./agents.css";
const scopes = [{ value: "all", label: "All" }, { value: "mine", label: "Mine" }, { value: "shared", label: "Shared with me" }, { value: "builtin", label: "Built in" }] as const;
export function DirectoryScreen() {
 const { id } = useParams(), location = useLocation();
 const state: unknown = location.state;
 const contextual = typeof state === "object" && state !== null && "fromDirectory" in state && state.fromDirectory === true;
 return <MantineDesktopArea><LargerScreen>{id !== undefined && !contextual ? <AgentProfileScreen key={id} id={id} /> : <DirectoryList selected={id} />}</LargerScreen></MantineDesktopArea>;
}
function DirectoryList({ selected }: { selected: string | undefined }) {
 const [params, setParams] = useSearchParams(), scope = AgentScopeSchema.safeParse(params.get("scope") ?? "all"), currentScope: AgentScope = scope.success ? scope.data : "all", project = params.get("project") ?? undefined, search = params.get("q") ?? "";
 const [denied, setDenied] = useState<ReadonlySet<string>>(() => new Set()), query = useQueryClient(), root = useRef<HTMLElement>(null);
 useEffect(() => query.getQueryCache().subscribe(event => {
  if (event.type !== "updated" || event.action.type !== "error") return;
  const key: unknown = event.query.queryKey;
  if (!Array.isArray(key) || key.length !== 2 || key[0] !== "agent") return;
  const error: unknown = event.query.state.error, id: unknown = key[1];
  if (typeof id !== "string" || !(error instanceof ApiError) || (error.status !== 403 && error.status !== 404)) return;
  setDenied(old => old.has(id) ? old : new Set([...old, id]));void query.invalidateQueries({ queryKey: ["agents"] });
 }), [query]);
 async function refresh() { const result = await read.refetch();if (!result.isError) setDenied(new Set()); }
 const read = useAgents(currentScope, project), profile = useAgent(selected), location = useLocation(), navigate = useNavigate(), opener = useRef<HTMLAnchorElement | null>(null);
 const members = useAgentMembers(read.data !== undefined && !read.isError), memberNames = new Map(members.isError ? [] : members.data?.members.map(member => [member.developerId, member.name]));
 const agents = (read.isError ? [] : read.data?.agents ?? []).filter(agent => !denied.has(agent.agentId)), agentNames = new Map(agents.map(agent => [agent.agentId, agent.name])), filtered = agents.filter(agent => (agent.name + " " + agent.description).toLocaleLowerCase().includes(search.toLocaleLowerCase()));
 function update(key: string, value: string) { const next = new URLSearchParams(params);if (value) next.set(key, value);else next.delete(key);setParams(next, { replace: true }); }
 return <Stack renderRoot={props => <section {...props} ref={root} />} maw={1160} mx="auto" gap="md" className="rv-agent-directory">
  <PageHeader title="Agent directory" description="Find a method your team can use, inspect it, and put it to work."
   actions={<MantineButton className="rv-agent-new" component={Link} to={paths.newAgent} leftSection={<Plus size={16} aria-hidden="true" />}>New agent</MantineButton>} />
  <Paper withBorder px="sm" py="xs" className="rv-agent-toolbar">
   <Group justify="space-between" align="center" gap="sm">
    {/* A project roster already has a scope. */}
    {project === undefined && <Tabs value={currentScope} onChange={value => { if (value !== null) update("scope", value); }}>
     <Tabs.List aria-label="Agent scope">{scopes.map(item => <Tabs.Tab key={item.value} value={item.value}>{item.label}</Tabs.Tab>)}</Tabs.List>
     {scopes.map(item => <Tabs.Panel key={item.value} value={item.value}>{null}</Tabs.Panel>)}
    </Tabs>}
    <TextInput label="Find in these workflows" labelProps={{ className: "rv-visually-hidden" }} type="search"
     placeholder="Search workflows" leftSection={<Search size={15} aria-hidden="true" />} w={250} maw="100%"
     value={search} onChange={event => update("q", event.target.value)} />
   </Group>
  </Paper>
  {denied.size > 0 && <p>Some workflows are no longer available. <Button variant="quiet" busy={read.isFetching} onClick={() => { void refresh(); }}>Refresh workflows</Button></p>}
  {project && <p>On <VisibleText text={project} /></p>}
  {read.isPending ? <Skeleton label="Loading shared workflows" /> : read.isError ? <>
   <p role="alert" data-testid="load-error"><VisibleText text={read.error instanceof ApiError ? read.error.message : "Couldn't load workflows. Try again."} /></p>
   <Button onClick={() => { void read.refetch(); }}>Try again</Button>
  </> : <>
   <Text size="sm" className="rv-muted">{agents.length} available{search ? "; searching only this loaded list" : ""}</Text>
   <Flex component="ul" className="rv-agent-list" aria-label="Shared workflows" wrap="wrap" gap="md" m={0} p={0}>
    {filtered.map(agent => <Paper key={agent.agentId} component="li" withBorder p="lg" flex="1 1 270px" miw={0} maw={400}>
     <Stack gap={9}>
      <Group gap={10} wrap="nowrap">
       <ThemeIcon variant="light" size={34}><Workflow size={17} aria-hidden="true" /></ThemeIcon>
       <h2>{AgentIdSchema.safeParse(agent.agentId).success ? <Anchor component={Link} inherit c="var(--mantine-color-indigo-light-color)" underline="always" to={paths.agent(agent.agentId) + location.search}
        state={{ fromDirectory: true }} onClick={event => { opener.current = event.currentTarget; }}><VisibleText text={agent.name} /></Anchor>
        : <VisibleText text={agent.name} />}</h2>
      </Group>
      <p><VisibleText text={agent.description} /></p>
      <Text size="sm" className="rv-muted">
       {agent.builtin ? "Built in" : agent.owner?.kind === "project" ? <>Owned by <VisibleText text={String(agent.owner.project)} /></>
        : agent.owner?.kind === "member" ? <>Owned by <VisibleText text={memberNames.get(String(agent.owner.developerId)) ?? "Team member"} /></> : "Owner unavailable"}
       {agent.extends && <> · Built on <VisibleText text={agentNames.get(agent.extends.agentId) ?? agent.extends.agentId} /> v{agent.extends.version}</>}
       {agent.updateAvailable && " · Update available"}
      </Text>
      {agent.disabled && <p>Turned off in your company</p>}
      {agent.status === "archived" && <p>Archived</p>}
      {agent.needsLaterConnectors && <p><VisibleText text={agent.needsLaterConnectors} /></p>}
     </Stack>
    </Paper>)}
   </Flex>
   {filtered.length === 0 && <Paper withBorder p="lg">{search ? "No loaded workflows match your search." : "No workflows in this view yet."}</Paper>}
  </>}
  <Dialog title={profile.isError ? "Workflow details" : profile.data?.agent.name ?? "Workflow details"} className="rv-agent-profile-tray"
   modal={false} open={selected !== undefined} onOpenChange={open => { if (!open) void navigate(-1); }} onCloseAutoFocus={event => {
    event.preventDefault();if (opener.current?.isConnected) opener.current.focus();else root.current?.querySelector<HTMLElement>("h1")?.focus();
   }}>
   {selected && <AgentProfileScreen key={selected} id={selected} contextual />}
  </Dialog>
 </Stack>;
}
