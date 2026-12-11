// Project people (mocks 12-11 frames 08, G1204-24 and G1203-40): the parts of the members read that Code API 1.47 added, as Cloud passes them on (cloud-server project-member-fields.ts). Each part is read only when it is present
// and well formed: nothing is made up, and a part that is absent is not drawn.
//   members[].grantedBy.name   "Added by <name>"
//   members[].grantedAt        an ISO time: the date after "Added by <name>"
//   grantableRoles             the project roles this reader may give, e.g. ["contributor", "maintainer"]; absent (an older Code): only Contributor is offered and a role cannot be changed here
//   canAdd                     true when this reader may add people to the project (a maintainer may); absent: only company owners and admins add
//   candidates                 [{ developerId, name }] the company's plain members not yet on the project, for a maintainer who cannot read the company directory
//   candidatesComplete         false when `candidates` was cut short
import { PROJECT_ROLES_GRANTABLE_BY_DEFAULT, type GrantableRole } from "./people-roles.js";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const GRANTABLE = new Set<string>(["contributor", "maintainer"]);

export interface PeopleExtras {
 /** What this reader may give. */
 grantable: readonly GrantableRole[];
 /** True only when Code said so: the project's own maintainers may add people. */
 maintainerMayAdd: boolean;
 /** The people a maintainer may add, as Code listed them; undefined when Code sent none. */
 candidates: ReadonlyArray<{ developerId: string; name: string }> | undefined;
 /** False only when Code said the candidates were cut short. */
 candidatesComplete: boolean;
 /** When each grant was made, by person. */
 addedAt: ReadonlyMap<string, string>;
}

export function readPeopleExtras(value: unknown): PeopleExtras {
 const body = isRecord(value) ? value : {};
 const roles = Array.isArray(body["grantableRoles"]) ? (body["grantableRoles"] as unknown[]).filter((role): role is GrantableRole => typeof role === "string" && GRANTABLE.has(role)) : [];
 const candidates = Array.isArray(body["candidates"]) ? (body["candidates"] as unknown[]).flatMap(row => isRecord(row) && typeof row["developerId"] === "string" && typeof row["name"] === "string" ? [{ developerId: row["developerId"], name: row["name"] }] : []) : undefined;
 const addedAt = new Map<string, string>();
 for (const member of Array.isArray(body["members"]) ? (body["members"] as unknown[]) : []) {
  if (isRecord(member) && typeof member["developerId"] === "string" && typeof member["grantedAt"] === "string" && Number.isFinite(Date.parse(member["grantedAt"]))) addedAt.set(member["developerId"], member["grantedAt"]);
 }
 return { grantable: roles.length > 0 ? [...new Set(roles)] : PROJECT_ROLES_GRANTABLE_BY_DEFAULT, maintainerMayAdd: body["canAdd"] === true, candidates, candidatesComplete: body["candidatesComplete"] !== false, addedAt };
}

/** "3 Nov": the day a grant was made. */
export const addedOn = (iso: string): string => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(iso));
