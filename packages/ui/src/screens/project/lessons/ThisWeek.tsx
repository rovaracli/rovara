import { Link } from "react-router";
import { tidyTitle } from "../../../api/graduation.js";
import { useGraduation, lessonsOff, notServed } from "../../../api/learned.js";
import { ApiError } from "../../../api/errors.js";
import { useWeeklyLessons } from "../../../api/lessons-extras.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { DraftTasks } from "./DraftTasks.js";
import { Fold } from "./Fold.js";
import { KeepCard } from "./KeepCard.js";
import { TidyCardView } from "./TidyCardView.js";
import { useBandState, useWeekRead } from "./band-state.js";
import { needLookWords } from "./lessons-text.js";
import { WriteRegion } from "../write-freeze.js";

/**
 * What waits for a decision, placed where it belongs in the learning band (lessons phase 4), for people who decide only (Code says who). Everyone else sees nothing here.
 *  - "Make permanent?" is a button on the lesson's own card in In use (LearnedLesson); "N used least: review" is a link in the In use header (`TidyLink`) that opens the checklist in place (`TidyPanel`);
 *  - the lessons that need a look sit at the top of Proposed (`WeekNeedLook`), and the draft tasks are one quiet fold under it (`WeekDrafts`).
 * While there is nothing to decide, nothing is drawn.
 */
export function TidyLink({ project }: { project: string }) {
  const { tidy } = useWeekRead(project), band = useBandState();
  if (tidy === undefined) return null;
  return <button type="button" className="hww-link hww-need-link" aria-expanded={band.tidyOpen} aria-controls="hww-tidy" aria-label={tidyTitle(tidy.lessons.length) + " Review"} onClick={() => { band.setTidyOpen(!band.tidyOpen); }}>{tidy.lessons.length} used least: review</button>;
}
export function TidyPanel({ project }: { project: string }) {
  const { tidy } = useWeekRead(project), band = useBandState();
  if (tidy === undefined || !band.tidyOpen) return null;
  return <div id="hww-tidy" className="hww-slot"><WriteRegion><TidyCardView project={project} tidy={tidy} /></WriteRegion></div>;
}
/** The week's read failing for a reason other than "lessons off", "not served" or "not allowed" is said where the decisions would be. */
export function WeekFailure({ project }: { project: string }) {
  const { canDecide } = useWeekRead(project), read = useGraduation(project, canDecide);
  if (!canDecide || !read.isError || lessonsOff(read.error) || notServed(read.error) || (read.error instanceof ApiError && read.error.status === 403)) return null;
  return <p role="alert" className="rv-lesson-failed"><VisibleText text={read.error instanceof ApiError ? read.error.message : "Couldn't load this week's lessons."} /></p>;
}
/** At the top of Proposed: lessons Code says need a look this week (asked to keep, or another cause). */
export function WeekNeedLook({ project }: { project: string }) {
  const { canDecide } = useWeekRead(project), extras = useWeeklyLessons(project, canDecide), needLook = extras.data?.weekly.needLook ?? [];
  if (!canDecide || needLook.length === 0) return null;
  return <div className="hww-slot"><WriteRegion>
    {needLook.map((lesson, index) => { const id = typeof lesson["lessonId"] === "string" ? lesson["lessonId"] : typeof lesson["id"] === "string" ? lesson["id"] : String(index), title = typeof lesson["title"] === "string" ? lesson["title"] : "Lesson";return lesson["cause"] === "asked_to_keep" ? <KeepCard key={id} project={project} lesson={lesson} /> : <p key={id} className="hww-warn" data-testid="needs-a-look">Needs a look: <Link to={`/app/projects/${encodeURIComponent(project)}?tab=how-we-work`}><strong><VisibleText text={title} /></strong></Link>{/[.!?…]$/u.test(title) ? "" : "."} {needLookWords(lesson["cause"])}</p>; })}
  </WriteRegion></div>;
}
/** Under Proposed: the draft tasks Rovara wrote, as one quiet fold. Copy, I started it and Drop are the same as before. */
export function WeekDrafts({ project }: { project: string }) {
  const { drafts } = useWeekRead(project);
  if (drafts.length === 0) return null;
  return <Fold summary={`Draft tasks Rovara wrote (${String(drafts.length)})`}><WriteRegion><DraftTasks project={project} drafts={drafts} bare /></WriteRegion></Fold>;
}
