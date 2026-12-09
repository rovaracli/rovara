// S7 "Request sent" (design 1209): the person's own join requests, and what happens next. Cancel a waiting one; after an approval, sign in again to land in the company (this sign-in
// names no company, so Cloud ends it and the person signs in once more).
import { useState } from "react";
import { Group, Stack, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { Skeleton } from "../../design/Skeleton.js";
import { VisibleText } from "../../design/VisibleText.js";
import { JOIN_REQUESTS_PATH, JOIN_SIGN_IN_AGAIN_PATH, joinRequestPath, readCancelled, readEnded, readOwnRequests, type OwnJoinRequest } from "../../api/auth-p2.js";
import { AuthStage } from "../signed-out/AuthStage.js";
import { Day, Good, Info, Problem, failureText, notOnCode, useApi } from "./parts.js";

export function JoinRequestScreen() {
  const host = useAppHost(), api = useApi(), query = useQueryClient();
  const read = useQuery({ queryKey: ["join-requests"], queryFn: () => api.get(JOIN_REQUESTS_PATH, { parse: readOwnRequests }), retry: false });
  const [busy, setBusy] = useState<string>(), [problem, setProblem] = useState<string>();

  async function cancel(request: OwnJoinRequest) {
    setBusy(request.companyId); setProblem(undefined);
    try { await api.sendAnswer("DELETE", joinRequestPath(request.companyId), undefined, { parse: readCancelled }, { retry: "never" }); await query.invalidateQueries({ queryKey: ["join-requests"] }); }
    catch (error) { setProblem(failureText(error, "Couldn't cancel that. Try again.")); }
    finally { setBusy(undefined); }
  }
  async function signInAgain() {
    setBusy("sign-in"); setProblem(undefined);
    try { await api.sendAnswer("POST", JOIN_SIGN_IN_AGAIN_PATH, {}, { parse: readEnded }, { retry: "never" }); host.signIn("/app"); }
    catch (error) { setProblem(failureText(error, "Couldn't sign you out to start again. Try again.")); setBusy(undefined); }
  }

  const requests = read.data?.requests ?? [];
  return <AuthStage testId="join-request" eyebrow="Rovara" identity>
    <Stack gap="md">
      <Title order={1} size="h2" tabIndex={-1}>{requests.some(request => request.status === "approved") ? "You're approved" : "Request sent"}</Title>
      {read.isPending && <Skeleton label="Loading your requests" />}
      {read.isError && <Problem testId="join-request-problem">{notOnCode(read.error) ? "Asking to join isn't available on this Rovara yet." : failureText(read.error, "Couldn't load your requests. Try again.")}</Problem>}
      {read.data !== undefined && requests.length === 0 && <Text data-testid="join-request-none">You have no requests waiting.</Text>}
      {requests.map(request => <Stack key={request.companyId} gap="xs" data-testid="join-request-row" data-status={request.status}>
        <Text fw={600}><VisibleText text={request.companyName} /></Text>
        {request.status === "pending" && <>
          <Info>{request.adminCount === 1 ? "1 owner or admin" : `${String(request.adminCount)} owners and admins`} can see your request. You can sign out and come back later; it waits until <Day iso={request.expiresAt} />.</Info>
          <Group><Button data-testid="join-request-cancel" busy={busy !== undefined} pending={busy === request.companyId} onClick={() => { void cancel(request); }}>Cancel request</Button></Group>
        </>}
        {request.status === "approved" && <>
          <Good>Your request was approved. Sign in again to open this company.</Good>
          <Group><Button variant="primary" data-testid="join-request-sign-in" busy={busy !== undefined} pending={busy === "sign-in"} onClick={() => { void signInAgain(); }}>Sign in again</Button></Group>
        </>}
        {request.status === "declined" && <Text size="sm" data-testid="join-request-declined">This request wasn't approved.{request.askAgainAt !== undefined && <> You can ask again after <Day iso={request.askAgainAt} />.</>}</Text>}
        {(request.status === "cancelled" || request.status === "expired") && <Text size="sm" data-testid="join-request-ended">{request.status === "cancelled" ? "You cancelled this request." : "This request expired."}{request.askAgainAt !== undefined && <> You can ask again after <Day iso={request.askAgainAt} />.</>}</Text>}
      </Stack>)}
      {problem !== undefined && <Problem testId="join-request-problem">{problem}</Problem>}
      <Group gap="sm">
        <Button data-testid="join-request-refresh" busy={read.isFetching} onClick={() => { void read.refetch(); }}>Check again</Button>
        <Button data-testid="join-request-back" onClick={() => { host.navigate("/app/no-company"); }}>Back</Button>
      </Group>
    </Stack>
  </AuthStage>;
}
