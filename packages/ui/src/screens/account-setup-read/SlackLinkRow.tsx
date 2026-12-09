// Account's "Your Slack account" row: the Slack account that is yours, so Rovara knows your Slack messages are you. There is no Connect button on purpose: you link it from Slack. Message Rovara there and tap the
// link it sends you; it opens the confirm page (SlackLinkConfirmPage). One Slack account per person per workspace: when one is linked the row shows it, with Unlink after a confirm. After a confirm the page
// lands here with the notice (carried in the history state, never in the address). Same read and write rules as the rest of Account (useScopedRead, useWritable).
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { MY_SLACK_LINKS_PATH, SLACK_DECLINED_NOTICE, mySlackLinkPath, readMySlackLinks, readSlackDeclinedState, readSlackLinkedState, readSlackUnlinked, slackLinkedNotice, type SlackLink } from "../../api/slack-person-link.js";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { Dialog } from "../../design/Dialog.js";
import { Notice, Pill, RowBody, Stamp, VisibleText } from "./parts.js";
import { ReadState } from "./ReadState.js";
import { COULDNT_REFRESH, STALE_REFUSAL, rereadFailed, useNoteWrite, useScopedRead, useWritable } from "./read-model.js";

const ROW = "Your Slack account";
const HOW = "Use Connect Slack under How you sign in: it signs you in with Slack and links it to you. Or message Rovara in Slack and tap the link it sends you. Either way it is the same one link.";

export function SlackLinkRow() {
 const host = useAppHost(), api = createApiClient(host), query = useQueryClient(), location = useLocation(), navigate = useNavigate();
 const [notice, setNotice] = useState<{ tone: "ok" | "bad"; text: string } | undefined>(() => {
  const linked = readSlackLinkedState(location.state);
  if (linked !== undefined) return { tone: "ok", text: slackLinkedNotice(linked) };
  return readSlackDeclinedState(location.state) ? { tone: "ok", text: SLACK_DECLINED_NOTICE } : undefined;
 });
 const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>(), [unlinking, setUnlinking] = useState<SlackLink>();
 const read = useScopedRead(MY_SLACK_LINKS_PATH, { parse: readMySlackLinks });
 const writable = useWritable(read), noteWrite = useNoteWrite();
 // The notice is read once, then the history state is cleared so a reload never says it again.
 useEffect(() => {
  if (readSlackLinkedState(location.state) === undefined && !readSlackDeclinedState(location.state)) return;
  void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
 }, []); // eslint-disable-line react-hooks/exhaustive-deps
 async function remove(link: SlackLink) {
  if (!writable) { setProblem(STALE_REFUSAL); return; }
  setBusy(true); setProblem(undefined);
  try {
   await api.sendAnswer("DELETE", mySlackLinkPath(link.teamId, link.linkId), undefined, { parse: readSlackUnlinked }, { retry: "never" });
   noteWrite(); setUnlinking(undefined); setNotice({ tone: "ok", text: "Your Slack account is unlinked." });
   if (await rereadFailed(query, { predicate: entry => entry.queryKey.includes(MY_SLACK_LINKS_PATH) })) setNotice({ tone: "ok", text: `Your Slack account is unlinked. ${COULDNT_REFRESH}` });
  } catch (error) { setProblem(error instanceof ApiError && error.code !== "NOT_ON_CODE_YET" ? error.message : "Couldn't unlink your Slack account. Try again."); }
  finally { setBusy(false); }
 }
 return <>
  {notice !== undefined && <li className="g5-row"><Notice tone={notice.tone} testId="slack-link-notice">{notice.text}</Notice></li>}
  <ReadState query={read} label="your Slack link" unknownTitle={ROW} shell={node => <li className="g5-row" aria-label={ROW}>{node}</li>}>{data => <>
   {data.links.length === 0
    ? <li className="g5-row" aria-label={ROW}><RowBody title={ROW} detail={<>Not linked. {HOW}</>} /></li>
    : data.links.map(link => <li className="g5-row" aria-label={ROW} key={link.linkId} data-testid="slack-link">
     <RowBody title={ROW} detail={<>Linked as <b data-testid="slack-display"><VisibleText text={link.slackDisplayName ?? link.slackUserMasked} /></b>{link.slackDisplayName !== undefined && <> (<VisibleText text={link.slackUserMasked} />)</>} in <VisibleText text={link.workspaceName} /> since <Stamp iso={link.linkedAt} /> · Rovara runs what you ask from this Slack account as you</>} chip={<Pill tone="ok">Linked</Pill>}
      aside={writable ? <Button aria-label={`Unlink your Slack account in ${link.workspaceName}`} onClick={() => { setProblem(undefined); setNotice(undefined); setUnlinking(link); }}>Unlink</Button> : undefined} />
    </li>)}
  </>}</ReadState>
  <Dialog className="g5-dialog" title="Unlink this Slack account?" description="Rovara will stop running Slack messages from it as you. You can link it again any time." open={unlinking !== undefined} onOpenChange={next => { if (!next) { setUnlinking(undefined); setProblem(undefined); } }}>
   <div className="g5-dialog-actions"><Button variant="danger" busy={busy} onClick={() => { if (unlinking !== undefined) void remove(unlinking); }}>Unlink Slack account</Button><Button disabled={busy} onClick={() => { setUnlinking(undefined); setProblem(undefined); }}>Keep it linked</Button></div>
   {problem !== undefined && <p role="alert" className="g5-dialog-alert" data-testid="slack-link-problem"><VisibleText text={problem} /></p>}
  </Dialog>
 </>;
}
