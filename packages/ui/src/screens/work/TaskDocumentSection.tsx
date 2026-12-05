import { useState, type ReactNode, type SyntheticEvent } from "react";
import { Alert, Button, Group, Loader, Text } from "@mantine/core";
import { useLocation } from "react-router";
import { useTaskDocument } from "../../api/work.js";
import { ApiError } from "../../api/errors.js";
import { PlanView } from "../session/stream/PlanPanel.js";
import { usePlanCommenter } from "../session/plan-comment.js";

export type TaskDocumentName = "requirements" | "design";
const WORDS = {
 requirements: { label: "Requirements", summary: "What was asked for, as you approved it", empty: "Rovara has not saved the requirements for this task." },
 design: { label: "Design", summary: "How it will be built, as you approved it", empty: "Rovara has not saved the design for this task." },
} as const;
/** The address a link to one of these sections uses (`#doc-design`); the section opens when the address names it. The Plan, Design and Evidence tabs under "More about this task" keep the bare names. */
export const documentAnchor = (name: TaskDocumentName): string => "doc-" + name;

function Body({ taskId, name, canComment, taskHref, waiting }: { taskId: string; name: TaskDocumentName; canComment: boolean; taskHref: string; waiting: boolean | undefined }) {
 const read = useTaskDocument(taskId, name), commenter = usePlanCommenter(taskId, name, taskHref);
 if (read.isPending) return <Group gap="xs" role="status"><Loader size="xs" /><Text size="sm" c="dimmed">{"Loading the " + WORDS[name].label.toLowerCase()}</Text></Group>;
 if (read.isError) {
  if (read.error instanceof ApiError && (read.error.status === 404 || read.error.status === 501)) return <Text size="sm" c="dimmed">{WORDS[name].empty}</Text>;
  return <Alert color="red" variant="light" role="alert" p="xs"><Text size="sm">{"Rovara couldn't read the " + WORDS[name].label.toLowerCase() + "."}</Text><Button variant="subtle" size="compact-xs" onClick={() => { void read.refetch(); }}>Try again</Button></Alert>;
 }
 return <PlanView taskId={taskId} plan={read.data} label={WORDS[name].label} document={name} onComment={canComment ? commenter.comment : undefined} notice={commenter.notice} requirementHash={id => documentAnchor("requirements") + "/" + encodeURIComponent(id)} waiting={waiting} />;
}

/**
 * The task's approved requirements or design on the full task page (G1204-145): one section each, closed until opened or linked to from "Where this task is". It reads the task's stored document, the same read
 * the approval card makes, and only once it is open.
 */
export function TaskDocumentSection({ taskId, name, canComment, taskHref, frame, waiting }: { taskId: string; name: TaskDocumentName; canComment: boolean; taskHref: string; /** The task's word that its review is waiting, when the page has it. */ waiting?: boolean | undefined; /** The page's own section frame, so these look like the other sections. */ frame: (label: string, summary: ReactNode, body: ReactNode, open: boolean, attrs: { id: string; "data-testid": string; onToggle: (event: SyntheticEvent<HTMLDetailsElement>) => void }) => ReactNode }) {
 const location = useLocation(), anchor = documentAnchor(name), linked = location.hash.split("/")[0] === "#" + anchor, [toggled, setOpen] = useState<boolean>(), open = toggled ?? linked;
 return frame(WORDS[name].label, WORDS[name].summary, open ? <Body taskId={taskId} name={name} canComment={canComment} taskHref={taskHref} waiting={waiting} /> : null, open, { id: anchor, "data-testid": "section-" + name, onToggle: event => { setOpen(event.currentTarget.open); } });
}
