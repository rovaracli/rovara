// S14 People, Joining (design 1209; item #23): who may join the company, and the requests waiting for an owner or admin. The "Found for you" side is FoundForYou.tsx. The
// Slack message about a request links to /app/people, which lands here. Rules live in Rovara Code; Cloud checks the caller is an owner or admin before it asks (a member is refused
// and sees nothing), and shows Code's fixed sentences as given. A person's role is never chosen here: an approved person joins as a member.
import { useState } from "react";
import { Group, SegmentedControl, Stack, Table, Text, Title } from "@mantine/core";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "../../design/Button.js";
import { PageHeader } from "../../design/PageHeader.js";
import { Skeleton } from "../../design/Skeleton.js";
import { Switch } from "../../design/Switch.js";
import { VisibleText } from "../../design/VisibleText.js";
import { COMPANY_JOIN_PATH, COMPANY_JOIN_POLICY_PATH, JOIN_POLICIES, JOIN_POLICY_LABELS, companyJoinDecisionPath, readCompanyJoin, readDecided, type CompanyJoinView, type JoinPolicy, type WaitingRequest } from "../../api/auth-p2.js";
import { ApiError } from "../../api/errors.js";
import { useAdminContext } from "../admin/admin-context.js";
import { Day, Good, Info, Problem, failureText, notOnCode, useApi } from "./parts.js";

export function JoiningScreen() {
  const api = useApi(), query = useQueryClient(), { orgId, developerId } = useAdminContext();
  const key = ["admin", "joining", orgId, developerId];
  const read = useQuery({ queryKey: key, queryFn: () => api.get(COMPANY_JOIN_PATH, { parse: readCompanyJoin }), retry: false });
  const [busy, setBusy] = useState<string>(), [problem, setProblem] = useState<{ on: string; text: string }>(), [done, setDone] = useState<string>();
  const [draft, setDraft] = useState<{ policy?: JoinPolicy; discoverable?: boolean }>({});
  const forbidden = read.error instanceof ApiError && read.error.status === 403;
  const view: CompanyJoinView | undefined = read.data;
  const policy = draft.policy ?? view?.policy, discoverable = draft.discoverable ?? view?.discoverable;
  const dirty = view !== undefined && (policy !== view.policy || discoverable !== view.discoverable);

  async function savePolicy() {
    if (view === undefined || policy === undefined || discoverable === undefined) return;
    setBusy("policy"); setProblem(undefined); setDone(undefined);
    try {
      const saved = await api.sendAnswer("PUT", COMPANY_JOIN_POLICY_PATH, { ...(policy !== view.policy ? { policy } : {}), ...(discoverable !== view.discoverable ? { discoverable } : {}) }, { parse: readCompanyJoin }, { retry: "never" });
      query.setQueryData(key, saved); setDraft({}); setDone("Saved.");
    } catch (error) { setProblem({ on: "policy", text: failureText(error, "Couldn't save that. Nothing was changed.") }); }
    finally { setBusy(undefined); }
  }
  async function decide(request: WaitingRequest, decision: "approve" | "decline") {
    setBusy(`${decision}:${request.personId}`); setProblem(undefined); setDone(undefined);
    try {
      await api.sendAnswer("POST", companyJoinDecisionPath(request.personId, decision), {}, { parse: readDecided }, { retry: "never" });
      setDone(decision === "approve" ? `${request.name} can now sign in as a member.` : `You declined ${request.name}.`);
    } catch (error) { setProblem({ on: request.personId, text: failureText(error, "Couldn't save that decision. Nothing was changed.") }); }
    finally { setBusy(undefined); await query.invalidateQueries({ queryKey: key }); }
  }

  return <Stack gap="lg" data-testid="joining">
    <PageHeader focusOnMount title="Joining" description="Who in your Slack workspace can join this company, and who is waiting." />
    {read.isPending && <Skeleton label="Loading who can join" />}
    {forbidden && <Info testId="joining-forbidden">Only a company owner or admin can see who may join.</Info>}
    {read.isError && !forbidden && <Problem testId="joining-problem">{notOnCode(read.error) ? "Joining isn't available on this Rovara yet." : failureText(read.error, "Couldn't load this. Try again.")}</Problem>}
    {done !== undefined && <Good testId="joining-done">{done}</Good>}
    {view !== undefined && <>
      <Stack component="section" gap="sm" aria-label="Who can join">
        <Title order={2} size="h4">Who can join</Title>
        <SegmentedControl aria-label="Who can join" data-testid="join-policy" value={policy ?? view.policy} onChange={value => { setDraft({ ...draft, policy: value }); }}
          data={JOIN_POLICIES.map(value => ({ value, label: JOIN_POLICY_LABELS[value].label }))} />
        <Text size="sm" data-testid="join-policy-detail">{JOIN_POLICY_LABELS[policy ?? view.policy].detail}{view.policyIsDefault && draft.policy === undefined ? " (This is the default; nobody has changed it.)" : ""}</Text>
        {!view.slackConnected && <Info testId="join-no-slack">Slack isn't connected for this company, so nobody can ask to join or join automatically yet. Connect Slack under Connections.</Info>}
        <Switch label="Let people in your Slack workspace find this company" checked={discoverable ?? view.discoverable} onCheckedChange={checked => { setDraft({ ...draft, discoverable: checked }); }} />
        <Group><Button variant="primary" data-testid="join-policy-save" disabled={!dirty} busy={busy !== undefined} pending={busy === "policy"} onClick={() => { void savePolicy(); }}>Save</Button></Group>
        {problem?.on === "policy" && <Problem testId="join-policy-problem">{problem.text}</Problem>}
      </Stack>
      <Stack component="section" gap="sm" aria-label="Waiting for you">
        <Title order={2} size="h4">Waiting for you ({String(view.pendingCount)})</Title>
        {problem !== undefined && problem.on !== "policy" && <Problem testId="join-request-problem">{problem.text}</Problem>}
        {view.requests.length === 0 && <Text c="dimmed" data-testid="join-none">Nobody is waiting to join.</Text>}
        {view.requests.length > 0 && <Table aria-label="Requests to join" data-testid="join-requests">
          <Table.Thead><Table.Tr><Table.Th>Person</Table.Th><Table.Th>How we know</Table.Th><Table.Th>Asked</Table.Th><Table.Th>Waits until</Table.Th><Table.Th><span style={{ position: "absolute", left: -9999 }}>Decide</span></Table.Th></Table.Tr></Table.Thead>
          <Table.Tbody>{view.requests.map(request => <Table.Tr key={request.personId} data-testid="join-request">
            <Table.Td><VisibleText text={request.name} />{request.email !== undefined && <Text size="xs" c="dimmed"><VisibleText text={request.email} /></Text>}</Table.Td>
            <Table.Td>In your Slack workspace</Table.Td>
            <Table.Td><Day iso={request.requestedAt} /></Table.Td>
            <Table.Td><Day iso={request.expiresAt} /></Table.Td>
            <Table.Td>
              <Group gap="xs" wrap="nowrap">
                <Button variant="primary" data-testid="join-approve" aria-label={`Approve ${request.name}`} busy={busy !== undefined} pending={busy === `approve:${request.personId}`} onClick={() => { void decide(request, "approve"); }}>Approve</Button>
                <Button data-testid="join-decline" aria-label={`Decline ${request.name}`} busy={busy !== undefined} pending={busy === `decline:${request.personId}`} onClick={() => { void decide(request, "decline"); }}>Decline</Button>
              </Group>
            </Table.Td>
          </Table.Tr>)}</Table.Tbody>
        </Table>}
        <Text size="sm" c="dimmed">An approved person joins as a member. You can change their role under Members.</Text>
      </Stack>
    </>}
  </Stack>;
}
