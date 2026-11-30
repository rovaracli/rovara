// The addresses a Get ready run could not reach (ALLOW-ON-GET-READY, owner 2026-11-30): each one in place on the Environment tab with Allow and Don't allow, for the people Code says may decide it (`canDecide` on THIS read:
// a company owner or admin, or the project's administrator); everyone else sees who can. The press sends once, bound to the ask the journal offered (never shown); an outcome nobody can tell is checked through a read, never
// sent again blind. After a decision the journal and the run are read again. Words are Cloud's fixed ones (HOST_ASK), the address and where it was asked for are Code's. Mantine only; no times shown.
import { useRef, useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text, Title } from "@mantine/core";
import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { serves2, type RunView, type SetupHostAskView, type SetupJournalReply } from "@agentx/contracts/web";
import { ApiError } from "../../../api/errors.js";
import { saveOutcomeUnknown, runKey, environmentKey, type StartMore } from "../../../api/environment.js";
import { hostAsksKey, useSetupAgentApi } from "../../../api/setup-agent.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { HOST_ASK } from "./environment-text.js";

type Outcome = "approve" | "reject";
/** A refusal that says nothing was changed. Any other failure of a send leaves the outcome unknown. */
const REFUSED_CODES: ReadonlySet<string> = new Set(["FORBIDDEN", "CHANGE_STALE", "CONFIG_INVALID", "IDEMPOTENCY_CONFLICT", "NOT_ON_CODE_YET", "NOT_FOUND", "AUDIT_UNAVAILABLE"]);
/** An international (`xn--`) label: it may look like another name. */
export const isInternational = (host: string): boolean => host.split(".").some(label => label.startsWith("xn--"));
/** The repositories whose run asked for this address (Code's own rows, `asks` of kind address). */
export const askedByRepos = (view: RunView | undefined, host: string): string[] => (view?.repos ?? []).filter(repo => repo.asks.some(ask => ask.kind === "address" && ask.host === host)).map(repo => repo.repo);

export function HostAsks({ project, read, view, canEdit, continuing, continuingRepo, onContinue }: {
  project: string; read: UseQueryResult<SetupJournalReply>; view: RunView | undefined; canEdit: boolean;
  continuing: boolean; /** The repository a press in flight (or the last press) was for. */ continuingRepo?: string | undefined; onContinue: (more: StartMore) => void;
}) {
  const api = useSetupAgentApi(), client = useQueryClient(), sending = useRef(false);
  const [done, setDone] = useState<Readonly<Record<string, Outcome>>>({}), [busy, setBusy] = useState<{ host: string; outcome: Outcome } | "check">();
  const [unknown, setUnknown] = useState<Readonly<Record<string, true>>>({}), [problem, setProblem] = useState<Readonly<Record<string, string>>>({});
  const asks = read.data?.hostAsks ?? [];
  // Open asks, and the ones decided or answered with a problem from this page (so the answer stays in view after the re-read).
  const shown = asks.filter(ask => ask.status === "open" || done[ask.host] !== undefined || (problem[ask.host] ?? "") !== "" || unknown[ask.host] !== undefined);
  if (shown.length === 0) return null;
  // The buttons need a current read: a failed re-read takes them away (the last facts stay).
  const fresh = !read.isError;
  const open = shown.filter(ask => ask.status === "open" && done[ask.host] === undefined && unknown[ask.host] === undefined).length;
  const running = view?.status === "running";

  async function decide(ask: SetupHostAskView, outcome: Outcome) {
    if (sending.current) return;
    // Refused again at send time: the cache's latest read must be a success that still holds this ask open and says this person may decide it.
    const state = client.getQueryState(hostAsksKey(project)), latest = client.getQueryData<SetupJournalReply>(hostAsksKey(project));
    const now = latest?.hostAsks.find(one => one.host === ask.host);
    if (state === undefined || state.status !== "success" || state.fetchFailureCount > 0 || now === undefined || now.status !== "open" || now.canDecide !== true || now.approval === undefined) {
      setProblem(earlier => ({ ...earlier, [ask.host]: HOST_ASK.stale })); return;
    }
    sending.current = true; setBusy({ host: ask.host, outcome }); setProblem(earlier => { const next = { ...earlier }; delete next[ask.host]; return next; });
    try {
      await api.hostDecide(project, { requestId: now.approval.requestId, host: ask.host, outcome, seen: { revision: now.approval.revision, artifactDigest: now.approval.artifactDigest } });
      setDone(earlier => ({ ...earlier, [ask.host]: outcome }));
    } catch (caught) {
      if (caught instanceof ApiError && !saveOutcomeUnknown(caught) && REFUSED_CODES.has(caught.code)) setProblem(earlier => ({ ...earlier, [ask.host]: caught.code === "CHANGE_STALE" || caught.code === "IDEMPOTENCY_CONFLICT" ? HOST_ASK.moved : caught.message }));
      else setUnknown(earlier => ({ ...earlier, [ask.host]: true }));
    } finally {
      sending.current = false; setBusy(undefined);
      void client.invalidateQueries({ queryKey: hostAsksKey(project) }); void client.invalidateQueries({ queryKey: runKey(project) }); void client.invalidateQueries({ queryKey: environmentKey(project) });
    }
  }
  /** A read says where the ask stands (decided, or still open), so deciding again is then safe. A read that fails changes nothing. */
  async function check(host: string) {
    if (sending.current) return;
    sending.current = true; setBusy("check");
    try {
      await client.fetchQuery({ queryKey: hostAsksKey(project), queryFn: () => api.journal(project, { retry: "never" }), staleTime: 0 });
      setUnknown(earlier => { const next = { ...earlier }; delete next[host]; return next; }); setProblem(earlier => { const next = { ...earlier }; delete next[host]; return next; });
    } catch { setProblem(earlier => ({ ...earlier, [host]: HOST_ASK.checkFailed })); }
    finally { sending.current = false; setBusy(undefined); }
  }

  return <Paper withBorder p="md" component="section" aria-label={HOST_ASK.title(open)} data-testid="host-asks">
   <Stack gap="md">
    <Title order={3}>{HOST_ASK.title(open)}</Title>
    {shown.map(ask => {
     const mark = done[ask.host], held = unknown[ask.host] === true, shownProblem = problem[ask.host], repos = askedByRepos(view, ask.host);
     const decidedAllow = mark === "approve" || (mark === undefined && ask.status === "approved"), decidedRefuse = mark === "reject" || (mark === undefined && ask.status === "refused");
     const mayAct = ask.status === "open" && ask.canDecide === true && ask.approval !== undefined && mark === undefined && !held;
     const words = mark === "approve" ? HOST_ASK.youAllowed : mark === "reject" ? HOST_ASK.youRefused : decidedAllow ? HOST_ASK.allowed : decidedRefuse ? HOST_ASK.refused : ask.canDecide === true ? undefined : HOST_ASK.waiting;
     return <Paper key={ask.host} withBorder p="sm" data-testid="host-ask" data-host={ask.host} data-status={mark === undefined ? ask.status : mark === "approve" ? "approved" : "refused"}>
      <Stack gap="xs">
       <Text fw={600} ff="monospace" data-testid="host-ask-name" style={{ overflowWrap: "anywhere" }}><VisibleText text={ask.host} /></Text>
       {ask.from !== undefined && <Text size="sm" c="dimmed" data-testid="host-ask-from"><VisibleText text={HOST_ASK.from(ask.from.path, ask.from.line)} /></Text>}
       {ask.status === "open" && mark === undefined && <>
        <Text size="sm" data-testid="host-ask-why">{HOST_ASK.why}</Text>
        <Text size="sm" data-testid="host-ask-allow-means"><VisibleText text={HOST_ASK.allowMeans(ask.host)} /></Text>
        <Text size="sm" c="dimmed" data-testid="host-ask-refuse-means">{HOST_ASK.refuseMeans}</Text>
       </>}
       {isInternational(ask.host) && <Text size="sm" data-testid="host-ask-international">{HOST_ASK.international}</Text>}
       {words !== undefined && !held && <Text size="sm" role="status" data-testid="host-ask-state">{words}</Text>}
       {decidedAllow && mark === "approve" && (repos.length === 0 || view === undefined ? <Text size="sm" c="dimmed">{HOST_ASK.laterMachines}</Text>
        : <Stack gap="xs"><Text size="sm" c="dimmed">{HOST_ASK.tryAgainHint}</Text>{canEdit && !running && serves2(view) && view.taskId !== undefined && <Group>{repos.map(repo => <Button key={repo} size="xs" variant="default" loading={continuing && continuingRepo === repo} disabled={continuing} data-testid={`host-ask-try-again-${repo}`}
          onClick={() => { onContinue({ continueOf: view.taskId!, repos: [repo] }); }}><VisibleText text={`Try again: ${repo}`} /></Button>)}</Group>}</Stack>)}
       {held && <Alert color="yellow" role="alert" data-testid="host-ask-unknown"><Group gap="sm"><Text size="sm">{HOST_ASK.noReply}</Text><Button size="xs" variant="default" loading={busy === "check"} disabled={busy !== undefined} onClick={() => { void check(ask.host); }} data-testid="host-check">{busy === "check" ? HOST_ASK.checking : HOST_ASK.check}</Button></Group></Alert>}
       {shownProblem !== undefined && shownProblem !== "" && <Text size="sm" c="red" role="alert" data-testid="host-ask-problem"><VisibleText text={shownProblem} /></Text>}
       {mayAct && <Group>
        <Button size="xs" disabled={busy !== undefined || !fresh} loading={typeof busy === "object" && busy.host === ask.host && busy.outcome === "approve"} aria-label={`${HOST_ASK.allow} ${ask.host}`} data-testid="host-allow" onClick={() => { void decide(ask, "approve"); }}>{HOST_ASK.allow}</Button>
        <Button size="xs" variant="default" disabled={busy !== undefined || !fresh} loading={typeof busy === "object" && busy.host === ask.host && busy.outcome === "reject"} aria-label={`${HOST_ASK.refuse} ${ask.host}`} data-testid="host-refuse" onClick={() => { void decide(ask, "reject"); }}>{HOST_ASK.refuse}</Button>
       </Group>}
      </Stack>
     </Paper>;
    })}
   </Stack>
  </Paper>;
}
