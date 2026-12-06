// The Slack link confirm page, `/app/account/slack/link/<token>`: the address a Slack DM sends a person who messaged Rovara before Rovara knew which person they are. It opens in the app, so the person is signed in
// with the app's own sign-in (a signed-out browser goes through the normal sign-in and comes back to this same path) and sees which Slack account it is before saying yes.
// The token is read once (held in memory) and then removed from the address, so it is not in the history, a reload or a Referer; the page is served with no-referrer and no-store. The preview changes nothing;
// the confirm is one POST (Cloud checks the CSRF header). Nothing is linked unless the person presses the one confirm button ("Connect Slack user X to your Rovara account in Company Y"). Every refusal is one plain sentence, from Cloud's fixed words.
import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import { Stack } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { EXPIRED_WORDS, NOT_AVAILABLE_WORDS, SLACK_LINK_PAGE, TEMPORARY_WORDS, expiresIn, isSlackLinkErrorCode, readPendingSlackLink, readSlackLinked, slackConfirmPath, slackPendingPath, type EmailMatch, type PendingSlackLink } from "../../api/slack-person-link.js";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Loading, Notice, VisibleText } from "./parts.js";
import { visibleText } from "../../design/VisibleText.js";
import { STALE_REFUSAL, useReadIdentity, useWritable } from "./read-model.js";

const TITLE = "Link this Slack account to you?";
const WARNING = "Only confirm if you just messaged Rovara from that Slack account and it sent you this link. If someone sent you this link, close this page.";
const EMAIL_LINE: Record<EmailMatch, string | undefined> = { match: "Their Slack email matches yours.", different: "Their Slack email is different from yours.", unknown: undefined };
const GO_ACCOUNT = "/app/account";

/** One refusal: what happened in a sentence, and the way back. `ok` is the already-linked case, which is not a failure. */
function Refusal({ state, tone, children, action }: { state: string; tone: "ok" | "bad"; children: ReactNode; action?: ReactNode }) {
 const navigate = useNavigate();
 return <div className="g5-card" data-testid="slack-confirm-refused" data-state={state}>
  <Notice tone={tone} testId="slack-confirm-words">{children}</Notice>
  <div className="g5-actions">{action}<Button onClick={() => { void navigate(GO_ACCOUNT); }}>Go to Account</Button></div>
 </div>;
}

export function SlackLinkConfirmPage() {
 const host = useAppHost(), api = createApiClient(host), navigate = useNavigate(), me = useReadIdentity(), writable = useWritable();
 const { token } = useParams();
 // Read once into memory, then remove from the address (before anything is drawn from it). After a reload there is no token: the page says the link is used up.
 const [held] = useState(token), [openedAt] = useState(() => Date.now());
 useEffect(() => { if (token !== undefined) void navigate(SLACK_LINK_PAGE, { replace: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
 const preview = useQuery({
  queryKey: ["slack-link", "pending", held ?? "none"], enabled: held !== undefined,
  queryFn: () => api.get(slackPendingPath(held!), { parse: readPendingSlackLink }, undefined, { retry: "never" }),
  retry: false, gcTime: 0, staleTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false, refetchOnMount: false,
 });
 const [busy, setBusy] = useState(false), [problem, setProblem] = useState<string>(), [refused, setRefused] = useState<ApiError>();
 async function confirm(pending: PendingSlackLink) {
  if (held === undefined) return;
  if (!writable) { setProblem(STALE_REFUSAL); return; }
  setBusy(true); setProblem(undefined);
  try {
   const done = await api.sendAnswer("POST", slackConfirmPath(held), {}, { parse: readSlackLinked }, { retry: "never" });
   void navigate(GO_ACCOUNT, { replace: true, state: { slackLinked: { name: done.slackDisplayName ?? pending.slackDisplayName ?? pending.slackUserMasked, workspace: done.workspaceName } } });
  } catch (error) {
   if (error instanceof ApiError && isSlackLinkErrorCode(error.code)) setRefused(error);
   else setProblem(error instanceof ApiError && error.code === "NOT_ON_CODE_YET" ? NOT_AVAILABLE_WORDS : TEMPORARY_WORDS);
   setBusy(false);
  }
 }
 const header = <PageHeader title={TITLE} breadcrumbs={[{ label: "Account", href: GO_ACCOUNT }, { label: "Link a Slack account" }]} />;
 const wrap = (body: ReactNode) => <>{header}<Stack component="section" gap="lg" miw={0} aria-label="Link a Slack account" data-testid="slack-confirm">{body}</Stack></>;
 const expired = <Refusal state="EXPIRED_OR_USED" tone="bad">{EXPIRED_WORDS}</Refusal>;
 if (held === undefined) return wrap(expired);
 const failure = refused ?? (preview.error instanceof ApiError ? preview.error : undefined);
 if (failure !== undefined && isSlackLinkErrorCode(failure.code)) {
  return wrap(<Refusal state={failure.code} tone={failure.code === "ALREADY_YOURS" ? "ok" : "bad"}><VisibleText text={failure.message} /></Refusal>);
 }
 if (preview.isError) {
  const notYet = preview.error instanceof ApiError && preview.error.code === "NOT_ON_CODE_YET";
  return wrap(<Refusal state={notYet ? "NOT_ON_CODE_YET" : "TEMPORARY"} tone="bad" action={notYet ? undefined : <Button variant="primary" busy={preview.isFetching} onClick={() => { void preview.refetch(); }}>Try again</Button>}>{notYet ? NOT_AVAILABLE_WORDS : TEMPORARY_WORDS}</Refusal>);
 }
 if (preview.data === undefined) return wrap(<Loading>Checking this link…</Loading>);
 const link = preview.data, left = expiresIn(link.expiresAt, openedAt), email = EMAIL_LINE[link.emailMatch];
 if (left === undefined) return wrap(expired);
 const who = link.slackDisplayName === undefined ? <>(<VisibleText text={link.slackUserMasked} />)</> : <><b><VisibleText text={link.slackDisplayName} /></b> (<VisibleText text={link.slackUserMasked} />)</>;
 return wrap(<div className="g5-card g5-confirm" data-testid="slack-confirm-ready" data-email={link.emailMatch}>
  <p data-testid="slack-confirm-body">Slack user {who} in <b><VisibleText text={link.workspaceName} /></b> will be linked to <b><VisibleText text={me.developer.name} /></b> in <b><VisibleText text={link.companyName} /></b>. After that, Rovara runs what that Slack user asks as you, in the projects you can use.</p>
  {email !== undefined && <p data-testid="slack-confirm-email">{email}</p>}
  <p className="g5-note" data-testid="slack-confirm-expires">This link {left}.</p>
  <Notice tone="caution" testId="slack-confirm-warning">{WARNING}</Notice>
  {problem !== undefined && <p role="alert" className="g5-dialog-alert" data-testid="slack-confirm-problem"><VisibleText text={problem} /></p>}
  <div className="g5-actions">
   <Button variant="primary" className="g5-wrap-button" busy={busy} data-testid="slack-confirm-yes" onClick={() => { void confirm(link); }}>{`Connect Slack user ${visibleText(link.slackDisplayName ?? link.slackUserMasked)} to your Rovara account in ${visibleText(link.companyName)}`}</Button>
   <Button disabled={busy} data-testid="slack-confirm-no" onClick={() => { void navigate(GO_ACCOUNT, { replace: true, state: { slackDeclined: true } }); }}>Not me</Button>
  </div>
 </div>);
}
