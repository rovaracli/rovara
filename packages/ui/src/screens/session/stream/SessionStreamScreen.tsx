import { Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { MantineDesktopArea } from "../../../design/MantineDesktopArea.js";
import { ConfirmationDialogScope } from "../../../design/ConfirmationDialog.js";
import { OneTaskPage } from "../../task-view/TaskViewPage.js";
import { SessionScreen } from "../SessionScreen.js";
import { OpenTaskScreen } from "../OpenTaskScreen.js";
import { NotFound } from "../../../shell/NotFound.js";
import { TaskPageBoundary } from "../task-page-policy.js";
import { TaskSlotsProvider } from "../task-slots.js";
import { stageOfDetailsHash } from "./stages.js";
import "../session.css";
import "../task-page.css";

const SESSION_ID = /^ses_[0-9a-z]{20}$/u, TASK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

/**
 * The task page of a session: Code's task view, the only task page (W1211 D1: Cloud's earlier task page and its fallback are deleted). `?view=details` (an older link) goes to it with the stage the link named open (`#plan`, `#tests`,
 * `#changes`, ...). `&legacy=1` keeps the old details page for the checks that still drive it until it is removed (milestone 6); nothing links to it. A task address (`/app/sessions/<taskId>`) opens the task's session, as `/t/<taskId>` does.
 */
export function SessionStreamScreen() {
 const id = useParams().id ?? "", [search] = useSearchParams(), location = useLocation();
 if (search.get("view") === "details" && search.get("legacy") === "1") return <SessionScreen />;
 // An older address names the task itself (`/app/sessions/<taskId>`): Cloud finds or makes the task's session and the page goes to it, as `/t/<taskId>` does (12-12: never the old details page).
 if (TASK_ID.test(id)) return <OpenTaskScreen taskId={id} />;
 if (!SESSION_ID.test(id)) return <NotFound />;
 if (search.get("view") === "details") { const rest = new URLSearchParams(search);rest.delete("view");const stage = stageOfDetailsHash(location.hash);return <Navigate replace to={{ pathname: location.pathname, search: rest.size === 0 ? "" : "?" + rest.toString(), hash: stage === undefined ? "" : "#" + stage }} />; }
 const action = search.get("action"), answer = search.get("answer"), deepLink = action === null || action === "" ? undefined : { action, ...(answer === null || answer === "" ? {} : { answer }) };
 return <MantineDesktopArea><ConfirmationDialogScope key={id}><TaskPageBoundary><TaskSlotsProvider><OneTaskPage sessionId={id} open={deepLink} /></TaskSlotsProvider></TaskPageBoundary></ConfirmationDialogScope></MantineDesktopArea>;
}
