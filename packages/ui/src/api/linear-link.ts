// "Your Linear account": the Linear account a person links to themselves, so a ticket they label `rovara` or assign to Rovara can start work as them (without a link such a ticket just waits).
// Read and changed through Cloud's `/v1/app/me/linear` routes (Cloud passes them to Rovara Code as the person); the admin's list of who linked is `/v1/app/company/linear/people`.
//   GET    /v1/app/me/linear                          -> { connected, linked: false } | { connected, linked: true, display, linkedAt? }   (`connected`: the company has a Linear connection)
//   POST   /v1/app/me/linear/link                     -> { authorizeUrl } (Linear's page); Linear then sends the person back to Account with `?linear_link=<word>`
//   DELETE /v1/app/me/linear                          -> { unlinked: boolean }
//   GET    /v1/app/company/linear/people              -> { connected, people: [{ personId, name?, display, linkedAt }] }   (company owner or admin)
//   DELETE /v1/app/company/linear/people/{personId}   -> { unlinked: boolean }                                          (company owner or admin)
// Every reader is total over untrusted data. Words shown come from this file, never from the server or Linear.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export const MY_LINEAR_PATH = "/v1/app/me/linear";
export const MY_LINEAR_LINK_PATH = MY_LINEAR_PATH + "/link";
export const LINEAR_PEOPLE_PATH = "/v1/app/company/linear/people";
export const linearPersonPath = (personId: string) => `${LINEAR_PEOPLE_PATH}/${encodeURIComponent(personId)}`;

const PERSON_ID = /^[a-f0-9]{64}$/u;
const text = (value: unknown, max = 200): string | undefined => typeof value === "string" && value.length > 0 && Array.from(value).length <= max && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : undefined;
const instant = (value: unknown): string | undefined => typeof value === "string" && value.length <= 40 && Number.isFinite(Date.parse(value)) ? value : undefined;

export type MyLinear = { connected: boolean; linked: false } | { connected: boolean; linked: true; display: string; linkedAt?: string };
export function readMyLinear(body: unknown): MyLinear {
 if (isRecord(body) && typeof body["connected"] === "boolean") {
  if (body["linked"] === false) return { connected: body["connected"], linked: false };
  const display = text(body["display"]), at = instant(body["linkedAt"]);
  if (body["linked"] === true && display !== undefined) return { connected: body["connected"], linked: true, display, ...(at === undefined ? {} : { linkedAt: at }) };
 }
 throw new Error("not a Linear link");
}

export interface LinearPerson { personId: string; name?: string; display: string; linkedAt: string }
export type LinearPeople = { connected: boolean; people: LinearPerson[] };
export function readLinearPeople(body: unknown): LinearPeople {
 if (isRecord(body) && typeof body["connected"] === "boolean" && Array.isArray(body["people"]) && body["people"].length <= 500) {
  const people: LinearPerson[] = [];
  for (const row of body["people"] as unknown[]) {
   const id = isRecord(row) ? row["personId"] : undefined, display = isRecord(row) ? text(row["display"]) : undefined, at = isRecord(row) ? instant(row["linkedAt"]) : undefined;
   if (!isRecord(row) || typeof id !== "string" || !PERSON_ID.test(id) || display === undefined || at === undefined) throw new Error("not a Linear people list");
   const name = text(row["name"]);
   people.push({ personId: id, ...(name === undefined ? {} : { name }), display, linkedAt: at });
  }
  return { connected: body["connected"], people };
 }
 throw new Error("not a Linear people list");
}

export function readLinearUnlinked(body: unknown): { unlinked: boolean } {
 if (isRecord(body) && typeof body["unlinked"] === "boolean") return { unlinked: body["unlinked"] };
 throw new Error("not an unlink answer");
}

/** What the landing address says (`?linear_link=<word>`), as one fixed sentence; anything else is nothing. */
export function linearLinkNotice(word: string | null): { tone: "ok" | "bad"; text: string } | undefined {
 switch (word) {
  case "linked": return { tone: "ok", text: "Your Linear account is linked. A ticket you label rovara or assign to Rovara can now start work as you." };
  case "cancelled": return { tone: "bad", text: "Linking Linear was cancelled. Nothing changed." };
  case "taken": return { tone: "bad", text: "That Linear account is already linked to another member of your company." };
  case "exists": return { tone: "bad", text: "You already have a Linear account linked. Unlink it first." };
  case "other_workspace": return { tone: "bad", text: "That Linear account is in a different workspace than your company's. Sign in to your company's Linear workspace and try again." };
  case "not_connected": return { tone: "bad", text: "Your company hasn't connected Linear yet." };
  case "not_set_up": return { tone: "bad", text: "Linking your Linear account isn't set up on this Rovara yet. Ask the Rovara team." };
  case "not_available": return { tone: "bad", text: "Linking your Linear account isn't available yet." };
  case "start_again": return { tone: "bad", text: "That didn't work. Start again from here." };
  case "unavailable": return { tone: "bad", text: "Your Linear account couldn't be linked just now. Try again." };
  default: return undefined;
 }
}
