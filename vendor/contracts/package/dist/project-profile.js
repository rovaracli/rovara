// ONE-PLAN 1210 (PLAN.md section 6.2, Appendix B.1): capabilities, not levels. A project is profiled per unit (a repo, or a unit of a monorepo) on first touch; each capability is
// verified, missing or not needed, with where it came from and the evidence. A missing capability LOWERS PROOF, it never blocks the task (P7): it carries the reason and one action
// that closes the gap. Read TOLERANTLY (P4): a capability that does not read is left out of its unit, not the whole profile. Pure zod, browser-safe.
import { z } from "zod";
import { TaskViewActionSchema } from "./task-view-action.js";
import { listOf, maybe, shortText } from "./tolerant-read.js";
export const CAPABILITY_STATES = ["verified", "missing", "not_needed"];
export const CAPABILITY_SOURCES = ["repo_rules", "scan", "ci", "compose", "person", "agent"];
/** The capabilities of a unit, in the order a setup page lists them. */
export const CAPABILITY_NAMES = ["read", "build", "test", "app", "ci"];
const EvidenceSchema = z.looseObject({ runId: z.string().max(256), commit: z.string().max(64), at: z.string().max(64), logLink: z.string().max(2048) });
const GapSchema = z.looseObject({ why: shortText(300), fix: TaskViewActionSchema });
/** The tolerant reader of one capability whose value reads with `value`. A value that does not read is left out; the state stays. */
export function capabilitySchema(value) {
    return capabilityWith(value, {});
}
/** A capability's tolerant reader with more members of its own beside `value` (each read as tolerantly as the rest). */
function capabilityWith(value, extra) {
    return z.looseObject({
        ...extra,
        state: z.enum(CAPABILITY_STATES),
        stale: maybe(z.boolean()),
        value: maybe(value),
        source: z.enum(CAPABILITY_SOURCES).catch("agent"),
        evidence: maybe(EvidenceSchema),
        gap: maybe(GapSchema),
    });
}
const strings = (max) => listOf(z.string().max(2000), max);
/**
 * RUNG 3, R3-1 (RUNG3-SPIKE-1210.md section 1): what the app's sign-in is made of, read from the repository's own files and, where the run could, confirmed by starting the app. DATA ONLY: it names the library, the stack, the kind of
 * session, the provider of a hosted sign-in, and the env NAMES the sign-in reads (never a value). A hosted provider (Clerk, Auth0, Supabase, Firebase) is recorded like any other; what a later lane does with it is not decided here.
 */
export const AUTH_SESSION_KINDS = ["jwt", "db", "memory", "cookie-store", "hosted"];
export const AUTH_PROVIDERS = ["clerk", "auth0", "supabase", "firebase"];
/** A way the repository itself signs a test user in: a Playwright setup project, a Cypress login command, a seed script, fixtures, or factories. */
export const AUTH_REPO_LOGINS = ["playwright_setup", "cypress_login", "seed", "fixtures", "factories"];
const ReadValue = z.looseObject({ rules: strings(200), canPush: z.boolean() });
const BuildValue = z.looseObject({
    toolchain: z.record(z.string().max(64), z.string().max(64)).catch({}), install: strings(50), build: strings(50), resources: z.enum(["small", "medium", "large"]).catch("medium"), docker: z.boolean(),
});
const TestValue = z.looseObject({ command: z.string().max(2000), tests: z.number().int().nonnegative(), minutes: z.number().nonnegative(), baselineRef: z.string().max(1024) });
const AppEnvEntry = z.looseObject({ name: z.string().min(1).max(256), kind: z.enum(["rovara_makes", "safe_fake", "person"]) });
export const AuthFactsSchema = z.looseObject({
    library: z.string().max(64), stack: z.string().max(64), sessionKind: z.enum(AUTH_SESSION_KINDS), provider: maybe(z.enum(AUTH_PROVIDERS)), secretEnv: maybe(z.string().max(256)),
    env: listOf(AppEnvEntry, 100), signUp: z.boolean().catch(false), repoLogin: listOf(z.enum(AUTH_REPO_LOGINS), 10), confirmed: z.boolean().catch(false),
});
/**
 * The auth facts as they are DISPATCHED to the worker: a strict pick of the named fields, nothing else. `AuthFactsSchema` is loose (a profile is read tolerantly, and a newer scan may add keys), so an extra key of the profile (a
 * `secret`, a token, a path) would otherwise ride along into the worker. Every named field is copied by name; an env entry keeps its name and kind only.
 */
export function pickAuthFacts(auth) {
    return {
        library: auth.library, stack: auth.stack, sessionKind: auth.sessionKind,
        ...(auth.provider === undefined ? {} : { provider: auth.provider }), ...(auth.secretEnv === undefined ? {} : { secretEnv: auth.secretEnv }),
        env: auth.env.map((entry) => ({ name: entry.name, kind: entry.kind })), signUp: auth.signUp, repoLogin: [...auth.repoLogin], confirmed: auth.confirmed,
    };
}
/** The dispatch's own reading of auth facts: the named fields only (an unknown key is dropped, never passed on). */
export const DispatchAuthFactsSchema = AuthFactsSchema.transform(pickAuthFacts);
const AppValue = z.looseObject({
    start: z.string().max(2000), port: z.number().int().min(1).max(65_535), health: z.string().max(2048), pages: strings(100), services: strings(50),
    env: listOf(AppEnvEntry, 200),
    framework: maybe(z.string().max(64)),
});
const AppEntrySchema = capabilityWith(AppValue, { auth: maybe(AuthFactsSchema) });
const CiValue = z.looseObject({ required: strings(100), statusesReadable: z.boolean(), logsReadable: z.boolean(), medianMinutes: maybe(z.number().nonnegative()) });
export const UnitProfileSchema = z.looseObject({
    path: z.string().max(1024),
    language: strings(20),
    read: maybe(capabilitySchema(ReadValue)),
    build: maybe(capabilitySchema(BuildValue)),
    test: maybe(capabilitySchema(TestValue)),
    app: maybe(AppEntrySchema),
    ci: maybe(capabilitySchema(CiValue)),
    snapshot: maybe(z.looseObject({ imageRef: z.string().max(1024), commit: z.string().max(64) })),
});
export const ProjectProfileSchema = z.looseObject({
    projectId: z.string().min(1).max(256),
    version: z.number().int().nonnegative(),
    units: listOf(UnitProfileSchema, 200),
    updatedAt: z.string().max(64),
});
/** The capabilities of a unit that are missing, in page order, each with its gap (what a "Not checked" line and its fix come from). */
export function missingCapabilities(unit) {
    return CAPABILITY_NAMES.flatMap((name) => {
        const capability = unit[name];
        return capability?.state === "missing" ? [{ name, gap: capability.gap }] : [];
    });
}
