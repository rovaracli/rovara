// Batch 1205E: what the person sees after coming back from Slack or Linear to ANY page (the banner's "Re-approve Slack" and "Reconnect Linear" buttons return to the page they were pressed on).
// A short notice from the result the server already knows: a re-approved Slack, a reconnected Linear, or why it failed (Cloud's fixed sentences for the landing word). Then the `?slack=` / `?linear=`
// word is taken off the address, so a reload does not say it again. Company owners and admins only (they are the people who can start either). Pages that draw the outcome themselves (the setup
// page, and the project's settings tab) keep doing so and are left alone: this notice neither reads nor cleans their address.
import { useEffect, useSyncExternalStore } from "react";
import { useLocation, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useIntegrationsApi } from "../../api/integrations.js";
import { Banner } from "../../design/Banner.js";
import { Button } from "../../design/Button.js";
import { needsReapproval, LINEAR_CONNECTED_WORDS, LINEAR_RECONNECTED_WORDS, RETURN_FAILED_WORDS, SLACK_ADDED_WORDS, SLACK_MISMATCH_WORDS, SLACK_REAPPROVED_WORDS } from "./connection-words.js";
import { LINEAR_REFUSALS, useLinearConnectResult } from "./LinearConnect.js";
import { SLACK_REFUSALS, useSlackConnectResult } from "./SlackConnect.js";

type Tone = "success" | "warning" | "danger" | "info";
interface Notice { app: "slack" | "linear"; tone: Tone; text: string }
// The notices live in a small store (as the banner's cover does), so an effect can put one in without setting React state; the shell mounts one notice component and it clears the store when it goes.
let shown: readonly Notice[] = [];
const listeners = new Set<() => void>();
function put(next: readonly Notice[]): void { shown = next; for (const listener of listeners) listener(); }
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const read = (): readonly Notice[] => shown;

/** Pages that draw Slack's and Linear's outcome themselves (SlackConnectResult and LinearConnectResult): the setup page, and a project's settings tab. */
export function drawsOwnReturn(pathname: string, params: URLSearchParams): boolean {
 return pathname.startsWith("/app/onboard") || (pathname.startsWith("/app/projects/") && params.get("tab") === "settings");
}

export function ConnectReturnNotice({ admin }: { admin: boolean }) {
 const [params, setParams] = useSearchParams(), { pathname } = useLocation();
 const slackWord = params.get("slack"), linearWord = params.get("linear");
 const active = admin && !drawsOwnReturn(pathname, params);
 const slackOn = active && slackWord !== null, linearOn = active && linearWord !== null;
 const query = useQueryClient(), api = useIntegrationsApi();
 const slack = useSlackConnectResult(slackOn && slackWord === "result"), linear = useLinearConnectResult(linearOn && linearWord === "result");
 const notices = useSyncExternalStore(subscribe, read, read);
 useEffect(() => () => { put([]); }, []);
 const say = (notice: Notice | undefined, app: Notice["app"]): void => {
  put([...shown.filter(one => one.app !== app), ...(notice === undefined ? [] : [notice])]);
  // Own words and one fixed word only: the address loses just that word, never anything else on it.
  setParams(current => { const next = new URLSearchParams(current); next.delete(app); return next; }, { replace: true });
 };
 useEffect(() => {
  if (!slackOn) return;
  if (slackWord !== "result") {
   // Own words only: a crafted `?slack=toString` must not find Object.prototype's members.
   const refusal = Object.hasOwn(SLACK_REFUSALS, slackWord) ? SLACK_REFUSALS[slackWord] : undefined;
   say(refusal === undefined ? undefined : { app: "slack", tone: slackWord === "cancelled" ? "info" : "danger", text: refusal }, "slack");
   return;
  }
  if (slack.isPending) return;
  if (slack.isError) { say({ app: "slack", tone: "danger", text: RETURN_FAILED_WORDS("Slack") }, "slack"); return; }
  const value = slack.data;
  if (value.status === "connected" && value.mismatch === undefined && value.alreadyConnected) {
   // A re-approval is said to be done only when the fresh status agrees: a status that still asks for the permission (a stale read, or an approval that did not take) keeps the banner and says nothing of success.
   let cancelled = false;
   void query.fetchQuery({ queryKey: ["slack", "workspace"], queryFn: api.slackStatus, staleTime: 0 }).then(fresh => fresh.workspace?.state === "connected" && needsReapproval(fresh.workspace), () => "unread" as const).then(stillAsking => {
    // A fresh read that failed cannot show the permission was approved: say it could not be confirmed, never success.
    if (!cancelled) say(stillAsking === "unread" ? { app: "slack", tone: "danger", text: RETURN_FAILED_WORDS("Slack") } : stillAsking ? undefined : { app: "slack", tone: "success", text: SLACK_REAPPROVED_WORDS }, "slack");
   });
   return () => { cancelled = true; };
  }
  say(value.status === "none" ? undefined : value.mismatch !== undefined ? { app: "slack", tone: "warning", text: SLACK_MISMATCH_WORDS(value.workspaceName) }
   : { app: "slack", tone: "success", text: SLACK_ADDED_WORDS(value.workspaceName) }, "slack");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `say` only sets state and the address; it is rebuilt every render.
 }, [slackOn, slackWord, slack.isPending, slack.isError, slack.data]);
 useEffect(() => {
  if (!linearOn) return;
  if (linearWord !== "result") {
   const refusal = Object.hasOwn(LINEAR_REFUSALS, linearWord) ? LINEAR_REFUSALS[linearWord] : undefined;
   say(refusal === undefined ? undefined : { app: "linear", tone: linearWord === "cancelled" ? "info" : "danger", text: refusal }, "linear");
   return;
  }
  if (linear.isPending) return;
  if (linear.isError) { say({ app: "linear", tone: "danger", text: RETURN_FAILED_WORDS("Linear") }, "linear"); return; }
  const value = linear.data;
  if (value.status === "connected" && value.reconnected) {
   let cancelled = false;
   void query.fetchQuery({ queryKey: ["linear", "status"], queryFn: api.linearStatus, staleTime: 0 }).then(fresh => fresh.status === "connected" && needsReapproval(fresh), () => "unread" as const).then(stillAsking => {
    if (!cancelled) say(stillAsking === "unread" ? { app: "linear", tone: "danger", text: RETURN_FAILED_WORDS("Linear") } : stillAsking ? undefined : { app: "linear", tone: "success", text: LINEAR_RECONNECTED_WORDS }, "linear");
   });
   return () => { cancelled = true; };
  }
  say(value.status === "none" ? undefined : { app: "linear", tone: "success", text: LINEAR_CONNECTED_WORDS(value.workspaceName) }, "linear");
  // eslint-disable-next-line react-hooks/exhaustive-deps -- as above.
 }, [linearOn, linearWord, linear.isPending, linear.isError, linear.data]);
 if (notices.length === 0) return null;
 return <div style={{ marginBottom: "var(--rv-space-4)" }} data-testid="connect-return-notices">{notices.map(notice => <div key={notice.app} data-testid={`connect-return-${notice.app}`} data-tone={notice.tone} role={notice.tone === "danger" ? "alert" : "status"}>
  <Banner tone={notice.tone} title={notice.text} action={<Button onClick={() => { put(shown.filter(one => one.app !== notice.app)); }} data-testid={`connect-return-${notice.app}-dismiss`}>Dismiss</Button>} />
 </div>)}</div>;
}
