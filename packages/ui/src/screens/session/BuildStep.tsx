import { List, Text } from "@mantine/core";
import type { ReadEvent, ReadPlan, ReadSpecTask } from "../../api/work.js";
import { StatusPill } from "../../design/StatusDot.js";
import { VisibleText } from "../../design/VisibleText.js";
import { SteerBox, type Steer } from "./SteerBox.js";
import { viewerTime } from "../../design/viewer-time.js";
import { plainEventText } from "./stream/rail-words.js";
import { stripTerminalEscapes } from "../../text/terminal.js";

const STATE_WORDS = { todo: "Planned", running: "Running", done: "Done", blocked: "Stopped" } as const;
const LIVE_LINES = 3;
const time = (iso: string): string => viewerTime(iso, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

/** One plan task: planned, running (the last three lines of what it is doing), done or stopped, with the criteria it builds. */
export function TaskRow({ task, events, steer }: { task: ReadSpecTask; events: readonly ReadEvent[]; /** The steer box, drawn under the running task only. */ steer?: Steer | undefined }) {
 const lines = task.status === "running" ? events.slice(-LIVE_LINES) : [];
 return <li className={`rv-task-row ${task.status}`} data-task={task.id}>
  <span className="rv-task-box" aria-hidden="true">{task.status === "done" ? "✓" : task.status === "running" ? "●" : task.status === "blocked" ? "!" : ""}</span>
  <div className="rv-task-main"><b>{task.id} · <VisibleText text={task.title} /></b><span className="rv-visually-hidden">, {STATE_WORDS[task.status]}</span>
   {lines.length > 0 && <div className="rv-live" role="log" aria-label={"What " + task.id + " is doing"}>{lines.map(line => <div key={line.seq}><b><time dateTime={line.at}>{time(line.at)}</time></b> <VisibleText text={plainEventText(stripTerminalEscapes(line.text ?? line.kind))} /></div>)}</div>}{task.status === "running" && steer !== undefined && <SteerBox steer={steer} label={task.id} />}</div>
  {task.criterionIds.length > 0 && <span className="rv-id-chip link">{task.criterionIds.join(" · ")}</span>}
 </li>;
}

/** The plan's tasks with what each is doing now. Events are grouped under the task they name (`taskItemId`); a Code that names none shows the latest lines together. */
export function BuildStep({ tasks, events, heading = "Build", steer, steps, finished = false, summary = [] }: { tasks: readonly ReadSpecTask[]; events: readonly ReadEvent[]; heading?: string; steer?: Steer | undefined; /** The plan's own ordered steps, when its tasks carry no progress (Cloud's plan read has none). */ steps?: ReadPlan["steps"] | undefined; /** The build is over (the task is past it): the tab says what it made instead of waiting for tasks. */ finished?: boolean; /** What the build made, one plain line each (the pull request it opened, the checks recorded). */ summary?: readonly string[] }) {
 const running = tasks.findIndex(task => task.status === "running");
 const named = events.some(event => event.taskItemId !== undefined);
 return <section aria-label={heading} className="rv-build">
  <div className="rv-section-head"><h3>{heading}</h3><span>{tasks.length === 0 ? (finished ? "Finished" : steps !== undefined ? String(steps.length) + (steps.length === 1 ? " planned step" : " planned steps") : "In progress") : running >= 0 ? <StatusPill tone="run" label={`Task ${running + 1} of ${tasks.length}`} /> : `${tasks.filter(task => task.status === "done").length} of ${tasks.length} done`}</span></div>
  {tasks.length > 0 && <ol className="rv-task-list">{tasks.map(task => <TaskRow key={task.id} task={task} events={named ? events.filter(event => event.taskItemId === task.id) : events} steer={steer} />)}</ol>}
  {tasks.length === 0 && finished && <List size="sm" spacing={2} aria-label="What the build made" data-testid="build-summary">{summary.length === 0 ? <List.Item>Rovara finished the build.</List.Item> : summary.map((line, index) => <List.Item key={index}><VisibleText text={line} /></List.Item>)}</List>}
  {tasks.length === 0 && steps !== undefined && <List type="ordered" size="sm" spacing={4} aria-label="Planned steps" data-testid="build-steps">{steps.map((step, index) => <List.Item key={index}><b><VisibleText text={step.title} /></b>{step.description !== undefined && <Text span size="sm" c="dimmed"> <VisibleText text={step.description} /></Text>}</List.Item>)}</List>}
  {tasks.length === 0 && !finished && events.length > 0 && <div className="rv-live" role="log" aria-label="What Rovara is doing">{events.slice(-LIVE_LINES).map(line => <div key={line.seq}><b><time dateTime={line.at}>{time(line.at)}</time></b> <VisibleText text={plainEventText(stripTerminalEscapes(line.text ?? line.kind))} /></div>)}</div>}
  {tasks.length === 0 && !finished && steer !== undefined && <SteerBox steer={steer} label="task" />}
 </section>;
}
