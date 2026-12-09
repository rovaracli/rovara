// S3 "Found for you" (design 1209), on the page for a person in no company: the companies Rovara Code says this person may ask to join (their Slack workspace's, by its own rules).
// Empty is an answer, and any failure draws nothing: the page around it keeps working. It also moves a person Code has a link offer for to the offer first (S4), because two people
// who are the same person must connect before anyone joins anything.
import { useEffect, useState } from "react";
import { Group, Stack, Text, Title } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useAppHost } from "../../host.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { IDENTITY_LINK_PAGE, IDENTITY_LINK_PATH, JOIN_FOUND_PATH, JOIN_PATH, JOIN_REQUEST_PAGE, readFound, readIdentityLink, readJoinAnswer, type FoundCompany } from "../../api/auth-p2.js";
import { Day, Good, Problem, failureText, useApi } from "./parts.js";

export function FoundForYou() {
  const host = useAppHost(), api = useApi();
  const offer = useQuery({ queryKey: ["identity-link"], queryFn: () => api.get(IDENTITY_LINK_PATH, { parse: readIdentityLink }), retry: false });
  const offered = offer.data?.state === "offered" || offer.data?.state === "started";
  useEffect(() => { if (offered) host.navigate(IDENTITY_LINK_PAGE); }, [host, offered]);
  const found = useQuery({ queryKey: ["join-found"], queryFn: () => api.get(JOIN_FOUND_PATH, { parse: readFound }), retry: false, enabled: offer.isFetched && !offered });
  const [busy, setBusy] = useState<string>(), [problem, setProblem] = useState<string>(), [joined, setJoined] = useState<string>();

  async function ask(company: FoundCompany) {
    setBusy(company.companyId); setProblem(undefined);
    try {
      const answer = await api.sendAnswer("POST", JOIN_PATH, { companyId: company.companyId }, { parse: readJoinAnswer }, { retry: "never" });
      if (answer.outcome === "requested") host.navigate(JOIN_REQUEST_PAGE);
      else setJoined(answer.companyName);
    } catch (error) { setProblem(failureText(error, "Couldn't send that. Try again.")); }
    finally { setBusy(undefined); }
  }

  if (joined !== undefined) {
    return <Stack gap="sm" data-testid="found-joined">
      <Good>{`You've joined ${joined}. Sign in again to open it.`}</Good>
      <Group><Button variant="primary" data-testid="found-sign-in-again" onClick={() => { host.signIn("/app"); }}>Sign in again</Button></Group>
    </Stack>;
  }
  const companies = found.data?.companies ?? [];
  if (companies.length === 0) return null;
  return <Stack gap="sm" data-testid="found-for-you">
    <Title order={2} size="h4">Found for you</Title>
    {companies.map(company => <Group key={company.companyId} justify="space-between" wrap="nowrap" data-testid="found-company">
      <Text><VisibleText text={company.companyName} /></Text>
      {company.status === "pending"
        ? <Button data-testid="found-see-request" onClick={() => { host.navigate(JOIN_REQUEST_PAGE); }}>See your request</Button>
        : company.status === "wait"
          ? <Text size="sm" c="dimmed" data-testid="found-wait">{company.askAgainAt === undefined ? "You asked recently." : <>You can ask again after <Day iso={company.askAgainAt} />.</>}</Text>
          : <Button variant="primary" data-testid="found-ask" busy={busy !== undefined} pending={busy === company.companyId} onClick={() => { void ask(company); }}>{company.status === "can_join" ? "Join" : "Ask to join"}</Button>}
    </Group>)}
    {problem !== undefined && <Problem testId="found-problem">{problem}</Problem>}
  </Stack>;
}
