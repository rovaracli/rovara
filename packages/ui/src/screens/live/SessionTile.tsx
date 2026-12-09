import { Link } from "react-router";
import { useAppHost } from "../../host.js";
import type { ReadLiveTile } from "../../api/live.js";
import { AvatarStack } from "../../design/AvatarStack.js";
import { Button } from "../../design/Button.js";
import { TaskMoney } from "../../design/TaskMoney.js";
import { taskMoneyWords } from "@agentx/contracts/web";
import { StatusDot } from "../../design/StatusDot.js";
import { VisibleText } from "../../design/VisibleText.js";
import { isConfirmUrl } from "../../text/links.js";
import { stripTerminalEscapes } from "../../text/terminal.js";
import { SessionControls } from "../session/SessionControls.js";
import { CancelQueuedButton, NOTHING_SPENT_WHILE_WAITING, isQueuedTile } from "../session/QueuedTask.js";
import { placeInLine } from "@agentx/contracts/web";
const RUNNING_NOW: ReadonlySet<string> = new Set(["running", "starting"]);
/** The cost line of a project task card. While a task runs and Code has not measured its spend yet, it says the figure is on its way; a task that is no longer running and has no figure shows no cost line (there is nothing to wait for). */
function projectCardCost(tile: ReadLiveTile): { show: boolean; words?: string } {
 const words = taskMoneyWords(tile.money);
 if (words !== "Cost unavailable") return { show: true };
 return RUNNING_NOW.has(tile.status) ? { show: true, words: "Cost so far: updating\u2026" } : { show: false };
}
/** `projectCard`: the card on a project's page. Its running task offers Stop alone (Close task comes once it has stopped or finished) and says its cost is updating, not unavailable, until Code has a figure. Elsewhere the tile is unchanged. */
/** Code's short line for a task that started under a lowered limit: a plain muted line (inline, so the tile adds no legacy class). */
const LOWERED_STYLE = { margin: 0, fontSize: "var(--rv-font-sm)", color: "var(--rv-text-muted)", overflowWrap: "anywhere" } as const;
export function SessionTile({ tile, onChanged, onClosed, projectCard = false }: { tile: ReadLiveTile; onChanged: () => Promise<unknown>; /** The task on this card was closed: the list drops the card at once. */ onClosed?: (sessionId: string) => void; projectCard?: boolean }) {
 const host = useAppHost();
 const cost = projectCard && !isQueuedTile(tile) ? projectCardCost(tile) : { show: true };
 const actions = projectCard && RUNNING_NOW.has(tile.status) ? tile.actions.filter((action) => action !== "close") : tile.actions;
 // A task that waits in its person's line (Code 1.21): nothing runs and nothing is spent, so its tile says so and offers Cancel (the cancel is the task's Stop) in place of Stop.
 const queued = isQueuedTile(tile) && tile.actions.includes("stop");
 // A tile has no displayed consent pins. Retry opens the task's current review.
 return <article className="rv-live-tile"><div className="rv-live-context">{tile.agent && <span><VisibleText text={tile.agent.name} /></span>}{tile.project && <Link to={"/app/projects/" + encodeURIComponent(tile.project)}><VisibleText text={tile.project} /></Link>}</div><h2><Link to={"/s/" + tile.sessionId}><VisibleText text={tile.title} /></Link></h2><div className="rv-live-progress"><StatusDot status={tile.status === "failed" && tile.statusWords === "Stopped" ? "stopped" : tile.status} words={tile.statusWords} />{queued && tile.queuePosition !== undefined && <strong>{placeInLine(tile.queuePosition)} in line</strong>}{tile.step && <strong><VisibleText text={tile.step} /></strong>}</div>{tile.limitLoweredWords !== undefined && <p style={LOWERED_STYLE} data-testid="tile-limit-lowered"><VisibleText text={tile.limitLoweredWords} /></p>}{tile.peek && <p className="rv-live-peek"><VisibleText text={stripTerminalEscapes(tile.peek)} /></p>}<div className="rv-live-facts"><span>Owner: <VisibleText text={tile.owner.name} /></span><span>{tile.where.kind === "cloud" ? "Cloud" : tile.where.kind === "mac" ? <VisibleText text={"on " + tile.where.label} /> : "Location unavailable"}</span>{tile.where.kind === "mac" && tile.where.offline && <span>offline</span>}{queued ? <span>{NOTHING_SPENT_WHILE_WAITING}</span> : cost.show ? <TaskMoney money={tile.money} {...(cost.words === undefined ? {} : { words: cost.words })} /> : null}</div><div className="rv-live-participants"><AvatarStack people={tile.viewingNow} total={tile.viewingNowCount} />{tile.approvalUrl !== undefined && isConfirmUrl(tile.approvalUrl, host.origin) && <Button onClick={() => host.openExternal(tile.approvalUrl!)}>Approve</Button>}</div>{!queued && <SessionControls id={tile.sessionId} {...(onClosed === undefined ? {} : { onClosedTask: () => { onClosed(tile.sessionId); } })} agent={tile.agent?.name ?? "The agent"} actions={actions.filter(action => action !== "retry")} following={tile.following} where={tile.where} status={tile.status} onChanged={onChanged} />}{queued && <CancelQueuedButton sessionId={tile.sessionId} onCancelled={() => { void onChanged(); }} />}{tile.actions.includes("retry") && <Button onClick={() => host.navigate("/s/" + tile.sessionId)}>Retry</Button>}</article>;
}
