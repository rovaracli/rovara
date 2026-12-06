// "People linked: N" on the Connections page's Slack card: the members who linked their own Slack account (so Rovara knows their Slack messages are them), each with the Slack name and the date, and Remove for a
// company owner or admin (for someone who left, or a mistake). Nobody can link anyone else's account; an admin can only remove a link. Read and removed through Cloud's `/v1/app/company/slack/people` routes
// (Code decides who may ask). Same shape as LinearPeople.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntegrationsApi } from "../../api/integrations.js";
import { ApiError } from "../../api/errors.js";
import type { SlackPerson } from "../../api/slack-person-link.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { viewerTime } from "../../design/viewer-time.js";

const READ_FAILED = "The company's Slack links could not be read just now; try again.";
const REMOVE_FAILED = "That Slack link could not be removed just now; try again.";
const day = (at: string) => { const date = new Date(at); return Number.isNaN(date.getTime()) ? "an unknown date" : viewerTime(date, { dateStyle: "medium" }); };
const removeWords = (error: unknown) => error instanceof ApiError && error.code === "FORBIDDEN" ? "Only a company owner or admin can remove Slack links." : error instanceof ApiError && error.code === "NOT_FOUND" ? "That person's link is already gone." : REMOVE_FAILED;

function Person({ person, onRemoved }: { person: SlackPerson; onRemoved: () => void }) {
 const api = useIntegrationsApi(), [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 const who = person.name ?? "A teammate";
 async function remove() {
  setBusy(true); setError(undefined);
  try { await api.slackRemovePerson(person.personId); onRemoved(); }
  catch (caught) { setError(removeWords(caught)); setBusy(false); }
 }
 return <li data-testid="slack-person">
  <p><strong><VisibleText text={who} /></strong> · Slack account {person.slackDisplayName !== undefined && <><VisibleText text={person.slackDisplayName} /> </>}(<VisibleText text={person.slackUserMasked} />) · linked {day(person.linkedAt)}</p>
  {!confirming ? <Button aria-label={`Remove ${who}'s Slack link`} data-testid="slack-person-remove" onClick={() => { setConfirming(true); setError(undefined); }}>Remove</Button> : <div data-testid="slack-person-confirm">
   <p>Remove this link? Rovara will stop running that Slack account's messages as this person. They can link again at any time.</p>
   <Button variant="danger" busy={busy} data-testid="slack-person-remove-confirm" onClick={() => { void remove(); }}>Remove link</Button> <Button disabled={busy} onClick={() => setConfirming(false)}>Keep it</Button>
  </div>}
  {error !== undefined && <p role="alert" data-testid="slack-person-error"><VisibleText text={error} /></p>}
 </li>;
}

/** Shown on the Slack card while Rovara is in the workspace, to a company owner or admin only. */
export function SlackPeople({ role }: { role: "owner" | "admin" | "member" }) {
 const api = useIntegrationsApi(), query = useQueryClient();
 const read = useQuery({ queryKey: ["slack", "people"], queryFn: api.slackPeople, retry: false, enabled: role !== "member" });
 if (role === "member") return null;
 if (read.isPending) return <p>Checking who linked Slack…</p>;
 if (read.isError) return <><p data-testid="slack-people-error"><VisibleText text={read.error instanceof ApiError && read.error.code === "NOT_ON_CODE_YET" ? "Linking Slack accounts isn't available yet." : READ_FAILED} /></p><Button onClick={() => { void read.refetch(); }}>Try again</Button></>;
 const { people } = read.data;
 return <div data-testid="slack-people">
  <h4>People linked: <span data-testid="slack-people-count">{people.length}</span></h4>
  <p>Members who linked their own Slack account. Messages from a linked Slack account count as that person in Rovara.</p>
  {people.length === 0 ? <p>No one has linked a Slack account yet.</p> : <ul>{people.map(person => <Person key={person.personId} person={person} onRemoved={() => { void query.invalidateQueries({ queryKey: ["slack", "people"] }); }} />)}</ul>}
 </div>;
}
