import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { createSessionApi } from "../../../api/sessions.js";
import { useAppHost } from "../../../host.js";
import { NotFound } from "../../../shell/NotFound.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { focusSearchOf } from "../OpenTaskScreen.js";

/**
 * A page address that names a session Cloud does not have. Code builds a task's address on its own session id (`ses_` and hex of the task id), which an old Slack message, email or notification still carries
 * (`/app/sessions/ses_<hex>?decision=<card>`). Cloud finds or makes the signed-in person's session for that task (after Code lets them read it) and the page goes there, keeping the decision card;
 * anything it cannot place reads as not found.
 */
export function CodeSessionRedirect({ id }: { id: string }) {
 const host = useAppHost(), [search] = useSearchParams(), focus = focusSearchOf(search), api = useMemo(() => createSessionApi(host), [host]), [missing, setMissing] = useState(false);
 useEffect(() => {
  let current = true;
  api.openCodeSession(id).then(sessionId => { if (!current) return;if (sessionId === undefined) setMissing(true);else host.navigate("/s/" + sessionId + focus); }, () => { if (current) setMissing(true); });
  return () => { current = false; };
 }, [api, host, id, focus]);
 return missing ? <NotFound /> : <section data-testid="open-code-session" aria-busy="true"><h1 tabIndex={-1}>Opening the task</h1><Skeleton /></section>;
}
