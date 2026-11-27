import { Link } from "react-router";
import type { AppHost } from "../../../host.js";

/**
 * A task just started opens its session in a new browser tab, so the page it was started from stays as it was. True when the tab opened; when the browser
 * blocks it (or the host has no tabs) the session opens here instead, as before.
 */
export function openStartedSession(host: AppHost, sessionId: string): boolean {
 const path = "/s/" + sessionId;
 if (host.openTab?.(path) === true) return true;
 host.navigate(path);
 return false;
}

/** Said where the task was started, once its session opened in another tab: the same session is one click away here too. */
export function OpenedInTab({ sessionId }: { sessionId: string }) {
 return <p role="status" data-testid="session-opened-in-tab">Your task is running in a new tab. <Link to={"/s/" + sessionId}>Open it here</Link></p>;
}
