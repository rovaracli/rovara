import { Link } from "react-router";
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
 return <section className="rv-plan-decision-state" aria-label={WORDS[kind].title} data-testid="document-ready-note">
  <h3>{WORDS[kind].title}</h3>
  <p className="rv-muted">{WORDS[kind].body}</p>
  <Link to={paths.session(sessionId)}>Open</Link>
 </section>;
}
