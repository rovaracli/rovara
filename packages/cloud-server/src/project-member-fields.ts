// A project's people through Cloud (`GET` and `PUT /v1/app/projects/{p}/members...`, Code's client members routes), the parts Code API 1.47 added (MB-FIELDS):
//   GET: `grantableRoles` (the roles this reader may give), `canAdd` (this reader may add people), `candidates` ([{ developerId, name }]: the company's plain members not yet on the project) with `candidatesComplete`
//        (false when the list was cut), and each member's `grantedAt`. Only a project maintainer or a company owner or admin reads the list, so these are the same for every reader.
//   PUT: with no body adds a contributor, as it always did; with `{ role: "contributor" | "maintainer" }` sets the person's role. A project always keeps one maintainer (Code refuses lowering the last one in its own words)
//        and a role that changed under the person's hands is `CHANGE_STALE`.
// Every field is read tolerantly: one that is absent or does not read is left out (the page then offers less, never more), and a name is plain display text (engine-text.ts).
import { CodeError } from "./code-client.js";
import { engineRefusal, engineText } from "./engine-text.js";
import type { RouteAnswer } from "./routes.js";
import { plain } from "./wiki-routes.js";

export const PROJECT_ROLE_WORDS = ["contributor", "maintainer"] as const;
export type ProjectRoleWord = (typeof PROJECT_ROLE_WORDS)[number];
/** The most candidates one answer carries (Code cuts its own list and says so; this is a ceiling against a body that does not). */
const CANDIDATES_MAX = 500;
const DEVELOPER_ID = /^[a-f0-9]{64}$/u;
const isRole = (value: unknown): value is ProjectRoleWord => typeof value === "string" && (PROJECT_ROLE_WORDS as readonly string[]).includes(value);

export const MEMBER_ROLE_INVALID: RouteAnswer = Object.freeze({ status: 400, body: Object.freeze({ error: Object.freeze({ code: "CONFIG_INVALID", message: "Choose Contributor or Maintainer." }) }) });

/** The fields Code added to the members list, only the ones that read. */
export function memberListExtras(body: unknown): Record<string, unknown> {
  if (!plain(body)) return {};
  const roles = Array.isArray(body["grantableRoles"]) ? [...new Set((body["grantableRoles"] as unknown[]).filter(isRole))] : [];
  const candidates = Array.isArray(body["candidates"]) ? (body["candidates"] as unknown[]).slice(0, CANDIDATES_MAX).flatMap((row) => {
    const name = plain(row) ? engineText(row["name"], 200) : undefined;
    return plain(row) && typeof row["developerId"] === "string" && DEVELOPER_ID.test(row["developerId"]) && name !== undefined ? [{ developerId: row["developerId"], name }] : [];
  }) : undefined;
  return {
    ...(roles.length > 0 ? { grantableRoles: roles } : {}),
    ...(typeof body["canAdd"] === "boolean" ? { canAdd: body["canAdd"] } : {}),
    ...(candidates !== undefined ? { candidates, ...(typeof body["candidatesComplete"] === "boolean" ? { candidatesComplete: body["candidatesComplete"] } : {}) } : {}),
  };
}
/** When a grant was made, as Code gave it: an ISO time that reads, else none. */
export function grantedAtOf(member: unknown): string | undefined {
  const at = plain(member) ? member["grantedAt"] : undefined;
  return typeof at === "string" && /^\d{4}-\d{2}-\d{2}T/u.test(at) && !Number.isNaN(Date.parse(at)) ? at : undefined;
}

/** The role a PUT names: undefined for no body (add a contributor), the word for `{ role }`, null for anything else (refused without asking Code). */
export function memberRoleOf(body: unknown): ProjectRoleWord | undefined | null {
  if (body === undefined || body === null || (plain(body) && Object.keys(body).length === 0)) return undefined;
  if (!plain(body) || !Object.keys(body).every((key) => key === "role" || key === "requestId")) return null;
  return body["role"] === undefined ? undefined : isRole(body["role"]) ? body["role"] : null;
}

/** Code's refusal of a role change: its own sentence for the 400 (the last maintainer) and the 409 (a stale change), as plain text; anything else is for the generic handler. */
export function memberRoleRefusal(error: unknown): RouteAnswer | undefined {
  return error instanceof CodeError && (error.status === 400 || error.status === 409) ? engineRefusal(error) : undefined;
}
