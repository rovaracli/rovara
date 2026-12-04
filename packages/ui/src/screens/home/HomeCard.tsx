import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { SessionIdSchema } from "@agentx/contracts/web";
import { useAppHost } from "../../host.js";
import { createHomeApi, homeAction, type HomeAction, type ReadHomeCard } from "../../api/home.js";
import { ApiError } from "../../api/errors.js";
import { useDesktopControls } from "../../design/desktop-controls.js";
import { Button } from "../../design/Button.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import { RelativeTime } from "../../design/RelativeTime.js";
import { Text } from "@mantine/core";
import { useWorkTasks } from "../../api/work-read.js";
import { plainEngineText } from "../../text/engine-words.js";
import { cutAtWord } from "../../text/title-words.js";
export function HomeCard({ card }: { card: ReadHomeCard }) {
 const { Article } = useDesktopControls();
 const host = useAppHost(), api = useMemo(() => createHomeApi(host), [host]), query = useQueryClient();
 // Where the work is, said the same way on every card: the project, then the repository its pull request is in (Code names one in the title and the other in the reason).
 const task = useWorkTasks().data?.find(entry => card.sessionId !== undefined && entry.sessionId === card.sessionId), where = task === undefined ? undefined : [task.project, task.pullRequests.find(pull => pull.repository !== undefined)?.repository].filter((part): part is string => part !== undefined && part !== "").join(" \u00b7 ");
 const [busy, setBusy] = useState(false), [error, setError] = useState<string>(), sending = useRef(false);
 const actions = card.buttons.flatMap(button => { const action = homeAction(card, button, host.origin);return action === undefined ? [] : [action]; });
 async function run(action: HomeAction) {
  if (sending.current) return;
  if (action.kind === "external" || action.kind === "confirm") { host.openExternal(action.href);return; }
  if (action.kind !== "dismiss" && action.kind !== "retry") return;
  sending.current = true;setBusy(true);setError(undefined);
  try {
   if (action.kind === "dismiss") {
    const result = await api.dismissCard(card, action);
    if (result.kind !== "done" || result.value.cardId !== card.cardId) throw new ApiError(409, "PENDING", "This item hasn't been dismissed. Refresh to check its status.");
   } else {
    const result = await api.retry(card, action);
    if (result.kind !== "done") throw new ApiError(409, "PENDING", "This retry is waiting for confirmation. Open the task to continue.");
    await query.invalidateQueries({ queryKey: ["home"] });host.navigate("/s/" + SessionIdSchema.parse(result.value.session.sessionId));return;
   }
   await query.invalidateQueries({ queryKey: ["home"] });
  } catch (failure) { setError(failure instanceof ApiError ? failure.message : "Couldn't complete this action. Try again."); }
  finally { sending.current = false;setBusy(false); }
 }
 return <li className="rv-attention-row"><Article><div className="rv-attention-content"><h2 title={visibleText(card.title)}><Text component="span" display="block" lineClamp={2} inherit><VisibleText text={cutAtWord(card.title)} /></Text></h2>{where !== undefined && where !== "" && <Text size="sm" c="dimmed"><VisibleText text={where} /></Text>}<p className="rv-attention-reason"><VisibleText text={plainEngineText(card.reason)} /></p><RelativeTime at={card.at} /></div><div className="rv-attention-actions">{actions.map((action, index) => action.kind === "internal" ? <Link key={index} className="rv-attention-open" to={action.href}><VisibleText text={plainEngineText(action.label)} /><span aria-hidden="true"> →</span></Link> : <Button key={index} disabled={busy} onClick={() => { void run(action); }}><VisibleText text={plainEngineText(action.label)} /></Button>)}{SessionIdSchema.safeParse(card.sessionId).success && !actions.some(action => action.kind === "internal" && action.href.split("#")[0] === "/s/" + card.sessionId) && <Link className="rv-attention-open" to={"/s/" + card.sessionId} aria-label={"Open task: " + visibleText(card.title)}>Open task<span aria-hidden="true"> →</span></Link>}</div></Article>{error && <p role="alert"><VisibleText text={error} /></p>}</li>;
}
