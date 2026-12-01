import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { createSessionApi } from "../../../api/sessions.js";
import { useAppHost } from "../../../host.js";
import { NotFound } from "../../../shell/NotFound.js";
import { Skeleton } from "../../../design/Skeleton.js";
import { Button } from "../../../design/Button.js";
import { ApiError } from "../../../api/errors.js";
import { focusSearchOf } from "../OpenTaskScreen.js";

/**
 * A page address that names a session Cloud does not have. Code builds a task's address on its own session id (`ses_` and hex of the task id), which an old Slack message, email or notification still carries
 * (`/app/sessions/ses_<hex>?decision=<card>`). Cloud finds or makes the signed-in person's session for that task (after Code lets them read it) and the page goes there, keeping the decision card;
 * anything it cannot place reads as not found.
 */
export function CodeSessionRedirect({ id }: { id: string }) {
 const host = useAppHost(), [search] = useSearchParams(), focus = focusSearchOf(search), api = useMemo(() => createSessionApi(host), [host]);
 // Only Cloud's own "no such session" is not found; a sign-in that ended and Rovara being unreachable say so, so the person is never told a task is missing when it is not.
 const [state, setState] = useState<"opening" | "missing" | "signin" | "unreachable">("opening"), [attempt, setAttempt] = useState(0);
 useEffect(() => {
  let current = true;
  api.openCodeSession(id).then(sessionId => { if (!current) return;if (sessionId === undefined) setState("missing");else host.navigate("/s/" + sessionId + focus); }, (failure: unknown) => {
   if (!current) return;
   setState(failure instanceof ApiError && failure.status === 404 ? "missing" : failure instanceof ApiError && failure.status === 401 ? "signin" : "unreachable");
  });
  return () => { current = false; };
 }, [api, host, id, focus, attempt]);
 if (state === "missing") return <NotFound />;
 if (state === "signin") return <section role="alert" data-testid="open-code-session-signin"><h1 tabIndex={-1}>Sign in again</h1><p>Your sign-in ended before Rovara could open this task. Sign in again, then open the link again.</p></section>;
 if (state === "unreachable") return <section role="alert" data-testid="open-code-session-unreachable"><h1 tabIndex={-1}>Rovara is unreachable</h1><p>Rovara couldn't open this task just now. Nothing is lost.</p><Button onClick={() => { setState("opening");setAttempt(count => count + 1); }}>Try again</Button></section>;
 return <section data-testid="open-code-session" aria-busy="true"><h1 tabIndex={-1}>Opening the task</h1><Skeleton /></section>;
}
