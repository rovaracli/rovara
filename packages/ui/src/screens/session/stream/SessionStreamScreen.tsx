import { Navigate, useLocation, useParams, useSearchParams } from "react-router";
import { MantineDesktopArea } from "../../../design/MantineDesktopArea.js";
import { ConfirmationDialogScope } from "../../../design/ConfirmationDialog.js";
import { OneTaskPage } from "../../task-view/TaskViewPage.js";
import { SessionScreen } from "../SessionScreen.js";
import { TaskPageBoundary } from "../task-page-policy.js";
import { TaskSlotsProvider } from "../task-slots.js";
import { stageOfDetailsHash } from "./stages.js";
import "../session.css";
import "../task-page.css";

const SESSION_ID = /^ses_[0-9a-z]{20}$/u;

/**
 * The task page of a session: Code's task view, the only task page (W1211 D1: Cloud's earlier task page and its fallback are deleted). `?view=details` (an older link) goes to it with the stage the link named open (`#plan`, `#tests`,
 * `#changes`, ...). `&legacy=1` keeps the old details page for the checks that still drive it until it is removed (milestone 6); nothing links to it. A task address with no session is still the old page.
 */
export function SessionStreamScreen() {
 const id = useParams().id ?? "", [search] = useSearchParams(), location = useLocation();
 if (!SESSION_ID.test(id) || (search.get("view") === "details" && search.get("legacy") === "1")) return <SessionScreen />;
 if (search.get("view") === "details") { const rest = new URLSearchParams(search);rest.delete("view");const stage = stageOfDetailsHash(location.hash);return <Navigate replace to={{ pathname: location.pathname, search: rest.size === 0 ? "" : "?" + rest.toString(), hash: stage === undefined ? "" : "#" + stage }} />; }
 return <MantineDesktopArea><ConfirmationDialogScope key={id}><TaskPageBoundary><TaskSlotsProvider><OneTaskPage sessionId={id} /></TaskSlotsProvider></TaskPageBoundary></ConfirmationDialogScope></MantineDesktopArea>;
}
