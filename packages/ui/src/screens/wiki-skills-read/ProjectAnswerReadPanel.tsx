import { useContext } from "react";
import { useProject } from "../../api/projects.js";
import { AnswerBox } from "../answers/AnswerBox.js";
import "../answers/answers.css";
import { ReadSurfaceContext } from "./ReadState.js";
import { Card, Header, StaleLine, readClock } from "./parts.js";
import { useScope } from "./read-model.js";
/** Current answers API has no GET history, so no earlier answer is drawn and none is invented. Once the project is read, the question card is the Ask box itself (same question, same answer view, same one "Start a Quick task" button); until then the card keeps one Unknown line. */
export function ProjectAnswerReadPanel() {
 const { project } = useScope(), staleSince = useContext(ReadSurfaceContext)?.staleSince, overview = useProject(project);
 return <>
  <Header trail={["Wiki", "Ask"]} meta="Ask · answers come from this project's wiki and repo" />
  {staleSince !== undefined && <StaleLine at={readClock(staleSince)} />}
  <div className="rv-wsr-page"><Card title={"Ask about " + project}>{overview.data !== undefined ? <AnswerBox project={project} repositories={overview.data.project.repositories} canStart={overview.data.you.canStartWork} /> : <><p className="rv-wsr-body">Questions about this project are answered from its wiki and its code, and each answer names the files it rests on.</p><p className="rv-wsr-quiet">Existing answer: Can&apos;t tell yet.</p></>}</Card></div>
 </>;
}
