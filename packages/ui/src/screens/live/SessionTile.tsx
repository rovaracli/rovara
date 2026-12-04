import { Link } from "react-router";
import { useAppHost } from "../../host.js";
import type { ReadLiveTile } from "../../api/live.js";
import { AvatarStack } from "../../design/AvatarStack.js";
import { Button } from "../../design/Button.js";
import { TaskMoney } from "../../design/TaskMoney.js";
import { StatusDot } from "../../design/StatusDot.js";
import { VisibleText } from "../../design/VisibleText.js";
import { isConfirmUrl } from "../../text/links.js";
import { stripTerminalEscapes } from "../../text/terminal.js";
import { SessionControls } from "../session/SessionControls.js";
import { CancelQueuedButton, NOTHING_SPENT_WHILE_WAITING, isQueuedTile } from "../session/QueuedTask.js";
import { placeInLine } from "@agentx/contracts/web";
export function SessionTile({ tile, onChanged }: { tile: ReadLiveTile; onChanged: () => Promise<unknown> }) {
 const host = useAppHost();
 // A task that waits in its person's line (Code 1.22): nothing runs and nothing is spent, so its tile says so and offers Cancel (the cancel is the task's Stop) in place of Stop.
 const queued = isQueuedTile(tile) && tile.actions.includes("stop");
 // A tile has no displayed consent pins. Retry opens the task's current review.
 return <article className="rv-live-tile"><div className="rv-live-context">{tile.agent && <span><VisibleText text={tile.agent.name} /></span>}{tile.project && <Link to={"/app/projects/" + encodeURIComponent(tile.project)}><VisibleText text={tile.project} /></Link>}</div><h2><Link to={"/s/" + tile.sessionId}><VisibleText text={tile.title} /></Link></h2><div className="rv-live-progress"><StatusDot status={tile.status} words={tile.statusWords} />{queued && tile.queuePosition !== undefined && <strong>{placeInLine(tile.queuePosition)} in line</strong>}{tile.step && <strong><VisibleText text={tile.step} /></strong>}</div>{tile.peek && <p className="rv-live-peek"><VisibleText text={stripTerminalEscapes(tile.peek)} /></p>}<div className="rv-live-facts"><span>Owner: <VisibleText text={tile.owner.name} /></span><span>{tile.where.kind === "cloud" ? "Cloud" : tile.where.kind === "mac" ? <VisibleText text={"on " + tile.where.label} /> : "Location unavailable"}</span>{tile.where.kind === "mac" && tile.where.offline && <span>offline</span>}{queued ? <span>{NOTHING_SPENT_WHILE_WAITING}</span> : <TaskMoney money={tile.money} />}</div><div className="rv-live-participants"><AvatarStack people={tile.viewingNow} total={tile.viewingNowCount} />{tile.approvalUrl !== undefined && isConfirmUrl(tile.approvalUrl, host.origin) && <Button onClick={() => host.openExternal(tile.approvalUrl!)}>Approve</Button>}</div>{!queued && <SessionControls id={tile.sessionId} agent={tile.agent?.name ?? "The agent"} actions={tile.actions.filter(action => action !== "retry")} following={tile.following} where={tile.where} status={tile.status} onChanged={onChanged} />}{queued && <CancelQueuedButton sessionId={tile.sessionId} onCancelled={() => { void onChanged(); }} />}{tile.actions.includes("retry") && <Button onClick={() => host.navigate("/s/" + tile.sessionId)}>Retry</Button>}</article>;
}
