import { useMemo, useRef, useState } from "react";
import { Button, Flex, Paper, Select, Stack, Text, Textarea } from "@mantine/core";
import { FolderGit2, Server, Workflow } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { AgentIdSchema, ProjectOverviewProjectSchema, ROVARA_CODE_AGENT_ID, SessionIdSchema, projectAllows } from "@agentx/contracts/web";
import { useAgents } from "../../api/agents.js";
import type { SendResult } from "../../api/client.js";
import { CODE_TEXT_MAX } from "../../api/code.js";
import { ApiError } from "../../api/errors.js";
import { useProject, useProjects } from "../../api/projects.js";
import { createRunApi } from "../../api/runs.js";
import { ConfirmInBrowser } from "../../confirm/ConfirmInBrowser.js";
import { MantineDesktopArea } from "../../design/MantineDesktopArea.js";
import { PageHeader } from "../../design/PageHeader.js";
import { visibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import { paths } from "../../paths.js";
import { agentAllows } from "../agents/agent-access.js";
import { OpenedInTab, openStartedSession } from "./stream/open-session.js";

const MACHINE_OPTIONS = [
 { value: "remote", label: "Remote machine" },
 { value: "local", label: "Local machine", disabled: true },
];
const icon = { size: 16, "aria-hidden": true } as const;

export function NewSessionScreen() {
 const [params] = useSearchParams();
 const project = ProjectOverviewProjectSchema.shape.name.safeParse(params.get("project")).data ?? null;
 const agent = AgentIdSchema.safeParse(params.get("agent")).data ?? ROVARA_CODE_AGENT_ID;
 return <MantineDesktopArea><SessionComposer key={params.toString()} initialProject={project} initialAgent={agent} /></MantineDesktopArea>;
}

function SessionComposer({ initialProject, initialAgent }: { initialProject: string | null; initialAgent: string }) {
 const host = useAppHost(), api = useMemo(() => createRunApi(host), [host]);
 const projects = useProjects();
 const [selection, setSelection] = useState(initialProject);
 const [agent, setAgent] = useState(initialAgent);
 const [text, setText] = useState("");
 const [busy, setBusy] = useState(false);
 const [opened, setOpened] = useState<string>();
 const [accepted, setAccepted] = useState(false);
 const [sendError, setSendError] = useState<string>();
 const [pending, setPending] = useState<{ project: string; result: Exclude<SendResult<unknown>, { kind: "done" }> }>();
 const sending = useRef(false);
 const intent = useRef<{ project: string; agent: string; text: string; id: string } | undefined>(undefined);

 const projectOptions = projects.isSuccess ? projects.data.projects
  .filter(item => item.status === "active" && projectAllows(item.myRole, "start_tasks") && ProjectOverviewProjectSchema.shape.name.safeParse(item.name).success)
  .map(item => ({ value: item.name, label: visibleText(item.name) })) : [];
 const project = projectOptions.some(item => item.value === selection) ? selection ?? undefined : undefined;
 const overview = useProject(project);
 const projectAllowsStart = overview.isSuccess && overview.data.project.name === project && overview.data.project.status === "active" && overview.data.you.canStartWork;
 const roster = useAgents("all", project, projectAllowsStart);
 const workflows = [
  { value: ROVARA_CODE_AGENT_ID, label: "Rovara Code" },
  ...(projectAllowsStart && roster.isSuccess ? roster.data.agents
   .filter(item => item.agentId !== ROVARA_CODE_AGENT_ID && item.status === "active" && !item.disabled && agentAllows(item, "use"))
   .map(item => ({ value: item.agentId, label: visibleText(item.name) })) : []),
 ];
 const workflow = workflows.find(option => option.value === agent);
 const locked = busy || accepted || pending !== undefined;
 const blocked = locked || project === undefined || !projectAllowsStart || workflow === undefined || !text.trim() || text.length > CODE_TEXT_MAX;

 function changeProject(value: string | null) {
  setSelection(value);
  setAgent(initialAgent);
  setSendError(undefined);
 }

 async function start() {
  if (sending.current || blocked || project === undefined) return;
  sending.current = true;
  setBusy(true);
  setSendError(undefined);
  setOpened(undefined);
  if (intent.current?.project !== project || intent.current.agent !== agent || intent.current.text !== text) {
   intent.current = { project, agent, text, id: crypto.randomUUID() };
  }
  try {
   const result = await api.startWork(agent, { project, text, requestId: intent.current.id });
   if (result.kind !== "done") {
    setPending({ project, result });
    return;
   }
   setAccepted(true);
   const session = SessionIdSchema.safeParse(("sessionId" in result.value ? result.value.sessionId : undefined) ?? result.value.task.sessionId);
   if (session.success && openStartedSession(host, session.data)) {
    setOpened(session.data);
    setAccepted(false);
    setText("");
    intent.current = undefined;
   }
  } catch (failure) {
   setSendError(failure instanceof ApiError ? failure.message : "Couldn't start this session. Try again.");
  } finally {
   sending.current = false;
   setBusy(false);
  }
 }

 const projectError = project !== undefined && overview.isError;
 const cantStartHere = project !== undefined && overview.isSuccess && !projectAllowsStart;
 const workflowUnavailable = projectAllowsStart && roster.isSuccess && workflow === undefined;
 return <Stack gap={0} maw={820} mx="auto">
  <PageHeader title="New session" focusOnMount />
  <Paper withBorder p="lg" component="form" aria-label="New session" onSubmit={event => { event.preventDefault();void start(); }}>
   <Stack>
    <Flex wrap="wrap" align="flex-start" gap="sm">
     <Select label="Project" placeholder={projects.isPending ? "Loading projects" : "Choose a project"}
      leftSection={<FolderGit2 {...icon} />} data={projectOptions} value={project ?? null} onChange={changeProject}
      flex="1 1 220px" miw={0} searchable allowDeselect={false} nothingFoundMessage="No matching projects"
      disabled={locked || projects.isPending || projects.isError || projectOptions.length === 0} />
     <Select label="Machine" leftSection={<Server {...icon} />} data={MACHINE_OPTIONS} value="remote"
      flex="1 1 180px" miw={0} allowDeselect={false} disabled={locked} />
    </Flex>
    {projects.isError && <Text size="sm" role="alert">Couldn't load your projects. <Button variant="subtle" size="compact-sm" onClick={() => { void projects.refetch(); }}>Retry</Button></Text>}
    {projects.isSuccess && projectOptions.length === 0 && <Text size="sm">No projects where you can start work are available.</Text>}
    {projectError && <Text size="sm" role="alert">Couldn't check whether you can start work on this project. <Button variant="subtle" size="compact-sm" onClick={() => { void overview.refetch(); }}>Retry</Button></Text>}
    {cantStartHere && <Text size="sm" role="alert">You can't start a session on this project. Choose another project.</Text>}
    {projectAllowsStart && (workflows.length > 1 || agent !== ROVARA_CODE_AGENT_ID) &&
     <Select label="Workflow" placeholder="Choose a workflow" leftSection={<Workflow {...icon} />}
      data={workflows} value={workflow?.value ?? null} allowDeselect={false} disabled={locked}
      onChange={value => { if (value !== null) { setAgent(value);setSendError(undefined); } }} />}
    {projectAllowsStart && agent !== ROVARA_CODE_AGENT_ID && roster.isError && <Text size="sm" role="alert">Couldn't check workflow availability. <Button variant="subtle" size="compact-sm" onClick={() => { void roster.refetch(); }}>Retry</Button></Text>}
    {workflowUnavailable && <Text size="sm" role="alert">This workflow isn't available on this project. Choose a different project or workflow.</Text>}
    <Textarea label={workflow === undefined ? "What should this session do?" : "What should " + workflow.label + " do?"}
     placeholder="Describe what you want to build, investigate, or fix" rows={5} resize="vertical"
     disabled={locked} value={text} onChange={event => setText(event.currentTarget.value)}
     maxLength={CODE_TEXT_MAX} aria-invalid={text.length > CODE_TEXT_MAX || undefined} />
    <Flex align="center" justify="space-between" wrap="wrap" gap="sm">
     <Text size="xs" c="var(--rv-text-muted)">{text.length} / {CODE_TEXT_MAX}</Text>
     <Button type="submit" loading={busy} disabled={blocked}>Start session</Button>
    </Flex>
    {sendError !== undefined && <Text component="p" size="sm" role="alert" c="var(--rv-danger)">{visibleText(sendError)}</Text>}
    {opened !== undefined && <OpenedInTab sessionId={opened} />}
    {accepted && <Text size="sm" role="status">Work was accepted. <Link to={paths.live}>Open Live</Link> to find its session.</Text>}
    {pending !== undefined && <ConfirmInBrowser result={pending.result} subjectKey={["project", pending.project, "overview"]} isApplied={() => false} />}
   </Stack>
  </Paper>
 </Stack>;
}
