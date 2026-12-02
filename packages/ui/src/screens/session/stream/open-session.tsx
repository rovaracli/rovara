import type { AppHost } from "../../../host.js";

/** What the page says from the moment a task is accepted until its page has opened. */
export const OPENING_TASK = "Opening your task...";

/** A task just started opens its live page in this same tab: one tab, and the back button returns to where it was started. */
export function openStartedSession(host: AppHost, sessionId: string): void {
 host.navigate("/s/" + sessionId);
}
