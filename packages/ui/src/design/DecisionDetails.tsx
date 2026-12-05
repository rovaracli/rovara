import { useState } from "react";
import { Drawer, List, Loader, Stack, Text } from "@mantine/core";
import { ApiError } from "../api/errors.js";
import type { ReadDecision } from "../api/decisions.js";
import { useTaskDocument } from "../api/work.js";
import { PlanSections } from "../screens/session/stream/PlanSections.js";
import { sectionsOfPlan } from "../screens/session/stream/plan-sections.js";
import { Button } from "./Button.js";
import { ALWAYS_LOOK } from "./DecisionProblems.js";
import { VisibleText } from "./VisibleText.js";

type DocumentName = "requirements" | "design" | "plan";
const DOCUMENT_OF_KIND: Readonly<Record<string, DocumentName | undefined>> = { approve_requirements: "requirements", approve_design: "design", approve_plan: "plan" };
/** Code counts "claims"; the drawer says "Requirements: 4" the way a person reads it (G1204-132). */
export const requirementsLine = (line: string): string => line.replace(/^(Requirements): (\d+) claims?$/iu, (_all, label: string, count: string) => label + ": " + count);
const DOCUMENT_WORDS: Record<DocumentName, { title: string; claims: string }> = {
 requirements: { title: "The requirements", claims: "What it must do" },
 design: { title: "The design", claims: "What it covers and how it works" },
 plan: { title: "The coding plan", claims: "What it will do" },
};
/** The documents a card asks about: its tabs (a Full task's requirements and design), else the one its kind approves. */
export function documentsOfDecision(decision: ReadDecision): DocumentName[] {
 if (decision.tabs !== undefined) return decision.tabs.map(tab => tab.id);
 const one = DOCUMENT_OF_KIND[decision.card.kind];
 return one === undefined ? [] : [one];
}

const same = (a: string | undefined, b: string): boolean => a !== undefined && a.replace(/\s+/gu, " ").trim().toLowerCase() === b.replace(/\s+/gu, " ").trim().toLowerCase();
/** The drawer's own header already names the task, so the document's headline is not said a second time when it is the same words. */
function DocumentSection({ taskId, name, cardTitle }: { taskId: string; name: DocumentName; cardTitle: string }) {
 const read = useTaskDocument(taskId, name), words = DOCUMENT_WORDS[name];
 const missing = read.isError && read.error instanceof ApiError && (read.error.status === 404 || read.error.status === 501);
 return <Stack gap="xs" data-testid={"decision-document-" + name}>
  <Text size="sm" fw={600}>{words.title}</Text>
  {read.isPending && <Stack gap={0} role="status"><Loader size="xs" /><Text size="xs" c="dimmed">Loading</Text></Stack>}
  {missing && <Text size="sm" c="dimmed">Rovara hasn't saved this document yet.</Text>}
  {read.isError && !missing && <Text size="sm" c="dimmed" role="alert">Rovara couldn't read this document. <Button variant="quiet" onClick={() => { void read.refetch(); }}>Try again</Button></Text>}
  {read.data !== undefined && <PlanSections data={((data) => (same(data.title, cardTitle) ? { ...data, title: undefined } : data))(sectionsOfPlan(read.data))} claimsTitle={words.claims} />}
 </Stack>;
}

/**
 * The full design or plan behind an approval card, the checks and evidence Code served with the card, and why it needs a look. The document is read when this opens, and read as sections, never as data.
 * A detail group Code serves is shown once: "Files that change" is left to the document when the document lists the files.
 */
export function DecisionDetailsBody({ decision }: { decision: ReadDecision }) {
 const { card, details } = decision, taskId = typeof card.taskId === "string" ? card.taskId : undefined, names = documentsOfDecision(decision);
 // The document lists the files it changes; Code's card group of the same name is shown only when the document names none (the same read, so no second request).
 const last = names[names.length - 1], document = useTaskDocument(last === undefined ? undefined : taskId, last ?? "plan");
 // Code words one line on every card ("It is a kind of decision that always gets a look first."): it says nothing, so it is not repeated here (the card's face leaves it out too).
 // Code's "Files named: 1 file" chip says the same as the document's own file list, so it is left out when the document lists the files.
 const documentNamesFiles = (document.data?.files?.length ?? 0) > 0;
 const groups = details.flatMap(group => {
  const lines = group.lines.filter(line => line !== ALWAYS_LOOK);
  return lines.length === 0 || (group.title === "Files that change" && documentNamesFiles) ? [] : [{ ...group, lines }];
 });
 const chips = card.evidence.filter(chip => !(documentNamesFiles && /^files named$/iu.test(chip.label.trim())));
 return <Stack gap="lg" data-testid="decision-details">
  {taskId !== undefined && names.map(name => <DocumentSection key={name} taskId={taskId} name={name} cardTitle={card.title} />)}
  {chips.length > 0 && <Stack gap={2}><Text size="sm" fw={600}>Checks and evidence</Text>
   <List size="sm" spacing={2} aria-label="Checks and evidence">{chips.map((chip, index) => <List.Item key={index}><VisibleText text={chip.label + ": " + chip.value} /></List.Item>)}</List></Stack>}
  {groups.map((group, index) => <Stack key={index} gap={2} data-testid="decision-detail-group"><Text size="sm" fw={600}><VisibleText text={group.title} /></Text>
   <List size="sm" spacing={2} aria-label={group.title}>{group.lines.map((line, at) => <List.Item key={at}><VisibleText text={requirementsLine(line)} /></List.Item>)}</List></Stack>)}
  {taskId === undefined && groups.length === 0 && chips.length === 0 && <Text size="sm" c="dimmed">Rovara has nothing more to show for this decision.</Text>}
 </Stack>;
}

/** The details beside the card, as a drawer. Mount it only while open: a card drawn without the app's theme around it (a list, a test) never needs it. */
export function DecisionDetailsDrawer({ decision, onClose }: { decision: ReadDecision; onClose: () => void }) {
 return <Drawer opened onClose={onClose} position="right" size="lg" closeButtonProps={{ "aria-label": "Close the details" }} title={<VisibleText text={decision.card.title} />}>
  <DecisionDetailsBody decision={decision} />
 </Drawer>;
}

/** "Open the details" on the task page (`className` is the card's own link style, so this file draws no legacy class of its own): the page the card's own link names is this page, so it opens the details here, beside the card, and nothing reloads. */
export function DecisionDetailsButton({ decision, label, className }: { decision: ReadDecision; label: string; className?: string | undefined }) {
 const [open, setOpen] = useState(false);
 return <>
  <Button variant="quiet" className={className} aria-haspopup="dialog" aria-expanded={open} onClick={() => { setOpen(true); }}>{label}</Button>
  {open && <DecisionDetailsDrawer decision={decision} onClose={() => { setOpen(false); }} />}
 </>;
}
