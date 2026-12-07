import { Anchor, Stack, Text, Title } from "@mantine/core";
import { Link } from "react-router";
import { MantineAppearance } from "../../design/MantineAppearance.js";
import { paths } from "../../paths.js";

/** The decisions that approve a document written before the plan (the requirements, the design). At these the task has no plan to read, so the preview must never ask for one. */
export type DocumentDecisionKind = "approve_requirements" | "approve_design";
export const documentDecisionKind = (kind: string | undefined): DocumentDecisionKind | undefined => kind === "approve_requirements" || kind === "approve_design" ? kind : undefined;

const WORDS: Record<DocumentDecisionKind, { title: string; body: string }> = {
 approve_requirements: { title: "Requirements ready for review", body: "Rovara wrote the requirements for this task. Open the task to read them in full, then approve them or ask for changes." },
 approve_design: { title: "Design ready for review", body: "Rovara wrote the design for this task. Open the task to read it in full, then approve it or ask for changes." },
};

/** What the short preview shows at a requirements or design approval: a true summary and Open, never a plan read (there is no plan yet, so a failed one is not a state this card can have). */
export function DocumentReadyNote({ kind, sessionId }: { kind: DocumentDecisionKind; sessionId: string }) {
 // The compact preview draws this note outside the task pane's own Mantine area, so it brings its own.
 return <MantineAppearance><Stack component="section" gap="xs" aria-label={WORDS[kind].title} data-testid="document-ready-note">
  <Title order={3} size="h4">{WORDS[kind].title}</Title>
  <Text size="sm" c="dimmed">{WORDS[kind].body}</Text>
  <Anchor component={Link} to={paths.session(sessionId)} size="sm" fw={600} w="fit-content">Open</Anchor>
 </Stack></MantineAppearance>;
}
