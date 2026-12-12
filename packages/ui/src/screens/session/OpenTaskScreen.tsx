import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { DECISION_FOCUS_PARAM, DecisionCardIdSchema } from "@agentx/contracts/web";
import { createSessionApi } from "../../api/sessions.js";
import { useAppHost } from "../../host.js";
import { NotFound } from "../../shell/NotFound.js";
import { Skeleton } from "../../design/Skeleton.js";
/**
 * `/t/<taskId>` (K2): a link to a task by its Code id, which is how a person Code lets read a task they did not start (a People co-owner, commenter or
 * viewer) is sent to it. Cloud finds the task's session or makes it, only after Code lets this person read the task; the page then goes to `/s/<session>`.
 * A refusal, an unreadable answer and a task that is not there all read the same: "not found". A decision link (`/t/<task>?decision=<card>`) keeps its card: the session page scrolls to it and marks it;
 * nothing else of the address is carried over.
 */
export const focusSearchOf = (search: URLSearchParams): string => {
 const card = search.get(DECISION_FOCUS_PARAM);
 return card !== null && DecisionCardIdSchema.safeParse(card).success ? "?" + DECISION_FOCUS_PARAM + "=" + encodeURIComponent(card) : "";
};

/** `taskId`: the task an older page address names (`/app/sessions/<taskId>`); otherwise the address's own `/t/<taskId>`. */
export function OpenTaskScreen({ taskId: named }: { taskId?: string } = {}) {
 const param = useParams().taskId, taskId = named ?? param ?? "", host = useAppHost(), [search] = useSearchParams(), focus = focusSearchOf(search), api = useMemo(() => createSessionApi(host), [host]), [missing, setMissing] = useState(false);
 useEffect(() => {
  let current = true;
  api.openTask(taskId).then(sessionId => { if (!current) return;if (sessionId === undefined) setMissing(true);else host.navigate("/s/" + sessionId + focus); }, () => { if (current) setMissing(true); });
  return () => { current = false; };
 }, [api, host, taskId, focus]);
 return missing ? <NotFound /> : <section data-testid="open-task" aria-busy="true"><h1 tabIndex={-1}>Opening the task</h1><Skeleton /></section>;
}
