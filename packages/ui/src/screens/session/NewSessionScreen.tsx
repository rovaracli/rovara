import { useMemo, useRef, useState } from "react";
import { ActionIcon, Button, Flex, Paper, Stack, Text, Textarea } from "@mantine/core";
import { useFocusWithin } from "@mantine/hooks";
import { ArrowUp, FolderGit2, Server, Workflow } from "lucide-react";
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
import { visibleText } from "../../design/VisibleText.js";
import { useAppHost } from "../../host.js";
import { paths } from "../../paths.js";
import { agentAllows } from "../agents/agent-access.js";
import { SessionOptionMenu } from "./SessionOptionMenu.js";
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
 const { ref: promptRef, focused: promptFocused } = useFocusWithin<HTMLDivElement>();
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
 return <Flex align="center" justify="center" mih="calc(100dvh - var(--rv-shell-header, 0px) - 2 * var(--mantine-spacing-xl))">
  <Stack component="form" gap="xs" w="100%" maw={672} aria-label="New session"
   onSubmit={event => { event.preventDefault();void start(); }}>
   <h1 tabIndex={-1} className="rv-visually-hidden">New session</h1>
   <Flex gap={4} wrap="wrap" align="center">
    <SessionOptionMenu label="Project" emptyLabel={projects.isPending ? "Loading projects" : "Choose project"} icon={<FolderGit2 {...icon} />}
     options={projectOptions} value={project ?? null} onChange={changeProject} searchable
     disabled={locked || !projects.isSuccess || projectOptions.length === 0} />
    <SessionOptionMenu label="Machine" emptyLabel="Remote machine" icon={<Server {...icon} />}
     options={MACHINE_OPTIONS} value="remote" disabled={locked} />
   </Flex>
   <Paper ref={promptRef} bd={promptFocused ? "1px solid var(--rv-focus)" : "1px solid var(--rv-border)"}
    radius="md" px="sm" pt="xs" pb="sm" bg="var(--rv-bg-raised)">
    <Stack gap="xs">
     <Textarea data-page-focus="" variant="unstyled" px="xs" styles={{ input: { outline: "none" } }}
      aria-label={workflow === undefined ? "What should this session do?" : "What should " + workflow.label + " do?"}
      placeholder="Describe what you want to build, investigate, or fix" rows={3} resize="vertical"
      disabled={locked} value={text} onChange={event => setText(event.currentTarget.value)}
      maxLength={CODE_TEXT_MAX} aria-invalid={text.length > CODE_TEXT_MAX || undefined} />
     <Flex align="center" justify="flex-end" wrap="wrap" gap="sm">
      {projectAllowsStart && (workflows.length > 1 || agent !== ROVARA_CODE_AGENT_ID) &&
       <SessionOptionMenu label="Workflow" emptyLabel="Choose workflow" icon={<Workflow {...icon} />} options={workflows}
        value={workflow?.value ?? null} disabled={locked} onChange={value => { setAgent(value);setSendError(undefined); }} />}
      {text.length >= CODE_TEXT_MAX * 0.9 && <Text size="xs" c="var(--rv-text-muted)">{text.length} / {CODE_TEXT_MAX}</Text>}
      <ActionIcon type="submit" variant="filled" size={34} loading={busy} disabled={blocked} aria-label="Start session" title="Start session">
       <ArrowUp size={18} aria-hidden="true" />
      </ActionIcon>
     </Flex>
    </Stack>
   </Paper>
   {projects.isError && <Text size="sm" role="alert">Couldn't load your projects. <Button variant="subtle" size="compact-sm" onClick={() => { void projects.refetch(); }}>Retry</Button></Text>}
   {projects.isSuccess && projectOptions.length === 0 && <Text size="sm">No projects where you can start work are available.</Text>}
   {projectError && <Text size="sm" role="alert">Couldn't check whether you can start work on this project. <Button variant="subtle" size="compact-sm" onClick={() => { void overview.refetch(); }}>Retry</Button></Text>}
   {cantStartHere && <Text size="sm" role="alert">You can't start a session on this project. Choose another project.</Text>}
   {projectAllowsStart && agent !== ROVARA_CODE_AGENT_ID && roster.isError && <Text size="sm" role="alert">Couldn't check workflow availability. <Button variant="subtle" size="compact-sm" onClick={() => { void roster.refetch(); }}>Retry</Button></Text>}
   {workflowUnavailable && <Text size="sm" role="alert">This workflow isn't available on this project. Choose a different project or workflow.</Text>}
   {sendError !== undefined && <Text component="p" size="sm" role="alert" c="var(--rv-danger)">{visibleText(sendError)}</Text>}
   {opened !== undefined && <OpenedInTab sessionId={opened} />}
   {accepted && <Text size="sm" role="status">Work was accepted. <Link to={paths.live}>Open Live</Link> to find its session.</Text>}
   {pending !== undefined && <ConfirmInBrowser result={pending.result} subjectKey={["project", pending.project, "overview"]} isApplied={() => false} />}
  </Stack>
 </Flex>;
}
