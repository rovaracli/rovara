// The People confirmation page, `/app/people/confirm/<token>`: a role or ownership change proposed from an AI tool or a script waits for a person to confirm it, and the link opens here (it used to open a bare
// page on Code's own address). The app's own sign-in and styling; a signed-out browser goes through the normal sign-in and comes back to this path. The page says what the change would do, when it expires, and
// has a Confirm button that does nothing until it is pressed (one POST, Cloud checks the CSRF header) and a Cancel button that goes Home and sends nothing. Served with no-referrer and no-store; the token (`<task id>.<request id>`) is
// read once and removed from the address. Every refusal is one plain sentence from Cloud's fixed words.
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import { Stack } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { PEOPLE_CONFIRM_PAGE, peopleConfirmPath, readPeopleConfirm, readPeopleConfirmed } from "../../api/people-confirm.js";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Fact, Facts, Loading, Notice, Stamp, VisibleText } from "./parts.js";
import { STALE_REFUSAL, useReadIdentity, useWritable } from "./read-model.js";

const TITLE = "Review People change";
const HOME = "/app";
const COMPLETE_WORDS = "This People change is already complete.";
const DONE_WORDS = "Done. You can close this page.";
const GONE_WORDS = "This link is not one Rovara can read. Ask for a new one.";
const UNAVAILABLE_WORDS = "Rovara couldn't load this right now. Try again shortly.";
const SEND_FAILED_WORDS = "That did not go through. Try again shortly.";
const NOT_YET_WORDS = "Confirming a People change here isn't available yet.";
/** Cloud's refusal codes for the confirm, each a fixed sentence from Cloud. */
const REFUSALS = ["REQUEST_NOT_YOURS", "REQUEST_CHANGED", "REQUEST_REFUSED"] as const;
const isRefusal = (code: string) => (REFUSALS as readonly string[]).includes(code);

export function PeopleConfirmPage() {
 const host = useAppHost(), api = createApiClient(host), navigate = useNavigate(), writable = useWritable(), me = useReadIdentity();
 const { token } = useParams();
 const [held] = useState(token);
 useEffect(() => { if (token !== undefined) void navigate(PEOPLE_CONFIRM_PAGE, { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
 const read = useQuery({
  queryKey: ["people-confirm", held ?? "none"], enabled: held !== undefined,
  queryFn: () => api.get(peopleConfirmPath(held!), { parse: readPeopleConfirm }, undefined, { retry: "never" }),
  retry: false, gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false, refetchOnMount: false,
 });
 const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>(), [done, setDone] = useState(false), [refused, setRefused] = useState<ApiError>();
 async function confirm() {
  if (held === undefined) return;
  if (!writable) { setProblem(STALE_REFUSAL); return; }
  setBusy(true); setProblem(undefined);
  try { await api.sendAnswer("POST", peopleConfirmPath(held), {}, { parse: readPeopleConfirmed }, { retry: "never" }); setDone(true); }
  catch (error) {
   if (error instanceof ApiError && isRefusal(error.code)) setRefused(error);
   else { setProblem(error instanceof ApiError && error.code === "NOT_ON_CODE_YET" ? NOT_YET_WORDS : SEND_FAILED_WORDS); setBusy(false); }
  }
 }
 const wrap = (body: ReactNode) => <><PageHeader title={TITLE} /><Stack component="section" gap="lg" miw={0} aria-label="Review People change" data-testid="people-confirm">{body}</Stack></>;
 const say = (state: string, tone: "ok" | "bad", words: ReactNode, action?: ReactNode) => wrap(<div className="g5-card" data-testid="people-confirm-words" data-state={state}><Notice tone={tone}>{words}</Notice>{action !== undefined && <div className="g5-actions">{action}</div>}</div>);
 if (held === undefined) return say("gone", "bad", GONE_WORDS);
 if (done) return say("done", "ok", DONE_WORDS);
 const failure = refused ?? (read.error instanceof ApiError ? read.error : undefined);
 if (failure !== undefined && isRefusal(failure.code)) return say(failure.code, "bad", <VisibleText text={failure.message} />);
 if (read.isError) {
  const notYet = failure?.code === "NOT_ON_CODE_YET";
  return say(notYet ? "NOT_ON_CODE_YET" : "unavailable", "bad", notYet ? NOT_YET_WORDS : UNAVAILABLE_WORDS, notYet ? undefined : <Button variant="primary" busy={read.isFetching} onClick={() => { void read.refetch(); }}>Try again</Button>);
 }
 if (read.data === undefined) return wrap(<Loading>Checking this request…</Loading>);
 if (read.data.status === "complete") return say("complete", "ok", COMPLETE_WORDS);
 const pending = read.data;
 return wrap(<div className="g5-card g5-confirm" data-testid="people-confirm-ready">
  <p className="g5-lede">Review this change to who can work on a task. Nothing changes until you confirm.</p>
  <Facts>
   <Fact label="Change"><strong data-testid="people-confirm-effect"><VisibleText text={pending.effect} /></strong></Fact>
   {pending.requestedBy !== undefined && <Fact label="Asked by"><span data-testid="people-confirm-by"><VisibleText text={pending.requestedBy} /></span></Fact>}
   <Fact label="Company"><span data-testid="people-confirm-company"><VisibleText text={pending.companyName ?? me.org.name} /></span></Fact>
   <Fact label="Expires"><span data-testid="people-confirm-expires"><Stamp iso={pending.expiresAt} withTime /></span></Fact>
  </Facts>
  {problem !== undefined && <p role="alert" className="g5-dialog-alert" data-testid="people-confirm-problem"><VisibleText text={problem} /></p>}
  <div className="g5-actions">
   <Button variant="primary" busy={busy} data-testid="people-confirm-yes" onClick={() => { void confirm(); }}>Confirm</Button>
   <Button disabled={busy} data-testid="people-confirm-cancel" onClick={() => { void navigate(HOME); }}>Cancel</Button>
  </div>
 </div>);
}
