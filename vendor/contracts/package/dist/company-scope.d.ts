import { z } from "zod";
import { OrgIdSchema, type OrgId } from "./browser-ids.js";
export { OrgIdSchema, type OrgId };
/**
 * A person's role in the company, the closed list: Code has one implicit company and its owner; the roles are kept so the keys and wire shapes match Cloud's. Cloud adds an enterprise-only `auditor` role in its own org file.
 * Code code that SELECTS or AUTHORISES by role parses with this schema: a name outside the list is refused, so a new role never passes a check by being unknown. Shapes that must carry a role they do not act on use
 * `OrgRoleNameSchema` (lane P3, item I3).
 */
export declare const OrgRoleSchema: z.ZodEnum<{
    member: "member";
    owner: "owner";
    admin: "admin";
}>;
export type OrgRole = z.infer<typeof OrgRoleSchema>;
/**
 * An open role name for a shared answer about a person (lane P3, item I3): the company defines its roles, so Code and Cloud need no second schema for an answer about an `auditor`. The core ACTS only on `KNOWN_ORG_ROLES`
 * (`isKnownOrgRole`) and gives any other name no power. A name that is also a property of every object (`constructor`, `toString`) is refused, so a role never becomes a key into a table's prototype; look roles up with `ownRoleEntry`.
 */
export declare const OrgRoleNameSchema: z.ZodString;
export type OrgRoleName = z.infer<typeof OrgRoleNameSchema>;
/** The role names the core knows how to act on. */
export declare const KNOWN_ORG_ROLES: readonly ["owner", "admin", "member"];
export type KnownOrgRole = (typeof KNOWN_ORG_ROLES)[number];
/** Whether the core knows this role name. An unknown name (`auditor`, a company's own) is valid data and carries no power in the core. */
export declare function isKnownOrgRole(role: string): role is KnownOrgRole;
/** A table's entry for a role, by the table's OWN keys only: `undefined` for a name the table does not list, including `constructor` and `__proto__`. */
export declare function ownRoleEntry<T>(table: Readonly<Record<string, T>>, role: string): T | undefined;
/** The deterministic company id for a single-company environment (ruling R3): base36 of SHA-256(env). Code uses it for its one implicit company. */
export declare function singleOrgIdForEnv(env: string): OrgId;
export interface OrgKey {
    pk: string;
    sk: string;
}
/** `ORG#<orgId>`: the partition of one company's own record. Uses the one prefix W0's `companyScoped` uses. */
export declare function orgPk(orgId: OrgId): string;
/**
 * `ORG#<orgId>#<key>`. The same function as W0's `companyScoped` (ports/company-scope.ts): there is one implementation, and new code uses `companyScoped`. This name stays
 * because Cloud's key builders (org-scoped-keys.ts and others) call it; an org id always matches `org_[0-9a-z]{20}`, so W0's check for '#' and white space never fires.
 */
export declare const orgScoped: (orgId: OrgId, key: string) => string;
