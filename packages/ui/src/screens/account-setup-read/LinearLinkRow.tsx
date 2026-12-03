// Account's "Your Linear account" row: link the Linear account that is yours, so a ticket you label rovara or assign to Rovara can start work as you (without a link it just waits).
// Connect sends you to Linear and back to this page; Cloud's server keeps the state and the code, the browser only gets Linear's address. Same read and write rules as the rest of Account
// (useScopedRead, useWritable: Connect and Unlink are offered and sent only while who you are and the Linear link are fresh reads).
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { MY_LINEAR_LINK_PATH, MY_LINEAR_PATH, linearLinkNotice, readLinearUnlinked, readMyLinear } from "../../api/linear-link.js";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { Dialog } from "../../design/Dialog.js";
import { isLinearLinkUrl } from "../../text/links.js";
import { Notice, Pill, RowBody, Stamp, VisibleText } from "./parts.js";
import { ReadState } from "./ReadState.js";
import { COULDNT_REFRESH, STALE_REFUSAL, rereadFailed, useNoteWrite, useScopedRead, useWritable } from "./read-model.js";

const NOT_CONNECTED = "Your company hasn't connected Linear yet.";
const WHY = "Link it so a ticket you label rovara, or assign to Rovara, can start work as you. Without a link that ticket waits.";

export function LinearLinkRow() {
 const host = useAppHost(), api = createApiClient(host), query = useQueryClient(), [params, setParams] = useSearchParams();
 const [notice, setNotice] = useState(() => linearLinkNotice(params.get("linear_link")));
 const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>(), [unlinking, setUnlinking] = useState(false);
 const read = useScopedRead(MY_LINEAR_PATH, { parse: readMyLinear });
 const writable = useWritable(read), noteWrite = useNoteWrite();
 // The landing word is read once, then the address is cleaned so a reload never says it again.
 useEffect(() => {
  if (params.get("linear_link") === null) return;
  const next = new URLSearchParams(params); next.delete("linear_link"); setParams(next, { replace: true });
 }, []); // eslint-disable-line react-hooks/exhaustive-deps
 const failed = (error: unknown, fallback: string) => { setProblem(error instanceof ApiError && error.code !== "NOT_ON_CODE_YET" ? error.message : fallback); };
 async function start() {
  if (!writable) { setProblem(STALE_REFUSAL); return; }
  setBusy(true); setProblem(undefined); setNotice(undefined);
  try {
   const { authorizeUrl } = await api.sendAnswer("POST", MY_LINEAR_LINK_PATH, {}, { parse: body => { const value = typeof body === "object" && body !== null ? (body as Record<string, unknown>)["authorizeUrl"] : undefined; if (typeof value === "string" && isLinearLinkUrl(value, host.origin)) return { authorizeUrl: value }; throw new Error("not Linear's address"); } }, { retry: "never" });
   host.navigate(authorizeUrl);
  } catch (error) { failed(error, "Couldn't start linking Linear. Try again."); setBusy(false); }
 }
 async function remove() {
  if (!writable) { setProblem(STALE_REFUSAL); return; }
  setBusy(true); setProblem(undefined);
  try {
   await api.sendAnswer("DELETE", MY_LINEAR_PATH, undefined, { parse: readLinearUnlinked }, { retry: "never" });
   noteWrite(); setUnlinking(false); setNotice({ tone: "ok", text: "Your Linear account is unlinked." });
   if (await rereadFailed(query, { predicate: entry => entry.queryKey.includes(MY_LINEAR_PATH) })) setNotice({ tone: "ok", text: `Your Linear account is unlinked. ${COULDNT_REFRESH}` });
  } catch (error) { failed(error, "Couldn't unlink your Linear account. Try again."); }
  finally { setBusy(false); }
 }
 return <>
  {notice !== undefined && <li className="g5-row"><Notice tone={notice.tone} testId="linear-link-notice">{notice.text}</Notice></li>}
  <ReadState query={read} label="your Linear link" rowLabel="Your Linear account">{data => {
   const stateless = !data.connected && !data.linked;
   return <>
    {data.linked
     ? <RowBody title="Your Linear account" detail={<>Linked as <b data-testid="linear-display"><VisibleText text={data.display} /></b>{data.linkedAt !== undefined && <> since <Stamp iso={data.linkedAt} /></>} · tickets you label or assign to Rovara start work as you</>} chip={<Pill tone="ok">Linked</Pill>}
       aside={writable ? <Button aria-label="Unlink your Linear account" onClick={() => { setProblem(undefined); setNotice(undefined); setUnlinking(true); }}>Unlink</Button> : undefined} />
     : stateless
      ? <RowBody title="Your Linear account" detail={NOT_CONNECTED} />
      : <RowBody title="Your Linear account" detail={<>Not linked. {WHY}</>} aside={writable ? <Button variant="primary" busy={busy} onClick={() => { void start(); }}>Connect your Linear account</Button> : undefined} />}
    {problem !== undefined && !unlinking && <p role="alert" className="g5-dialog-alert" data-testid="linear-link-problem"><VisibleText text={problem} /></p>}
   </>;
  }}</ReadState>
  <Dialog className="g5-dialog" title="Unlink your Linear account?" description="Tickets you label or assign to Rovara will wait until a project admin starts them. You can link it again later." open={unlinking} onOpenChange={next => { if (!next) { setUnlinking(false); setProblem(undefined); } }}>
   <div className="g5-dialog-actions"><Button variant="danger" busy={busy} onClick={() => { void remove(); }}>Unlink Linear</Button><Button disabled={busy} onClick={() => { setUnlinking(false); setProblem(undefined); }}>Keep it linked</Button></div>
   {problem !== undefined && <p role="alert" className="g5-dialog-alert"><VisibleText text={problem} /></p>}
  </Dialog>
 </>;
}
