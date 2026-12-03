// "People linked: N" on the Connections page's Linear card: the members who linked their own Linear account (so a ticket they label rovara or assign to Rovara starts work as them), each with
// the name Linear shows and the date, and Remove for a company owner or admin (for someone who left, or a mistake). Nobody can link anyone else's account; an admin can only remove a link.
// Read and removed through Cloud's `/v1/app/company/linear/people` routes (Code decides who may ask).
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIntegrationsApi } from "../../api/integrations.js";
import { ApiError } from "../../api/errors.js";
import type { LinearPerson } from "../../api/linear-link.js";
import { Button } from "../../design/Button.js";
import { VisibleText } from "../../design/VisibleText.js";
import { viewerTime } from "../../design/viewer-time.js";

const READ_FAILED = "The company's Linear links could not be read just now; try again.";
const REMOVE_FAILED = "That Linear link could not be removed just now; try again.";
const day = (at: string) => { const date = new Date(at); return Number.isNaN(date.getTime()) ? "an unknown date" : viewerTime(date, { dateStyle: "medium" }); };
const removeWords = (error: unknown) => error instanceof ApiError && error.code === "FORBIDDEN" ? "Only a company owner or admin can remove Linear links." : error instanceof ApiError && error.code === "NOT_FOUND" ? "That person's link is already gone." : REMOVE_FAILED;

function Person({ person, onRemoved }: { person: LinearPerson; onRemoved: () => void }) {
 const api = useIntegrationsApi(), [confirming, setConfirming] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 const who = person.name ?? "A teammate";
 async function remove() {
  setBusy(true); setError(undefined);
  try { await api.linearRemovePerson(person.personId); onRemoved(); }
  catch (caught) { setError(removeWords(caught)); setBusy(false); }
 }
 return <li data-testid="linear-person">
  <p><strong><VisibleText text={who} /></strong> · Linear name <VisibleText text={person.display} /> · linked {day(person.linkedAt)}</p>
  {!confirming ? <Button aria-label={`Remove ${who}'s Linear link`} data-testid="linear-person-remove" onClick={() => { setConfirming(true); setError(undefined); }}>Remove</Button> : <div data-testid="linear-person-confirm">
   <p>Remove this link? Tickets that person labels or assigns to Rovara will wait until they link again. They can link again at any time.</p>
   <Button variant="danger" busy={busy} data-testid="linear-person-remove-confirm" onClick={() => { void remove(); }}>Remove link</Button> <Button disabled={busy} onClick={() => setConfirming(false)}>Keep it</Button>
  </div>}
  {error !== undefined && <p role="alert" data-testid="linear-person-error"><VisibleText text={error} /></p>}
 </li>;
}

/** Shown on the Linear card while Linear is connected, to a company owner or admin only. */
export function LinearPeople({ role }: { role: "owner" | "admin" | "member" }) {
 const api = useIntegrationsApi(), query = useQueryClient();
 const read = useQuery({ queryKey: ["linear", "people"], queryFn: api.linearPeople, retry: false, enabled: role !== "member" });
 if (role === "member") return null;
 if (read.isPending) return <p>Checking who linked Linear…</p>;
 if (read.isError) return <><p data-testid="linear-people-error"><VisibleText text={read.error instanceof ApiError && read.error.code === "NOT_ON_CODE_YET" ? "Linking Linear accounts isn't available yet." : READ_FAILED} /></p><Button onClick={() => { void read.refetch(); }}>Try again</Button></>;
 const { people } = read.data;
 return <div data-testid="linear-people">
  <h4>People linked: <span data-testid="linear-people-count">{people.length}</span></h4>
  <p>Members who linked their own Linear account. A ticket they label rovara, or assign to Rovara, starts work as them.</p>
  {people.length === 0 ? <p>No one has linked a Linear account yet.</p> : <ul>{people.map(person => <Person key={person.personId} person={person} onRemoved={() => { void query.invalidateQueries({ queryKey: ["linear", "people"] }); }} />)}</ul>}
 </div>;
}
