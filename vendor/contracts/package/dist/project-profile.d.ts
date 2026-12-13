import { z } from "zod";
import { type TaskViewAction } from "./task-view-action.js";
import type { ProjectCommand } from "./project-node.js";
import { type TestEnvDependencyCandidate } from "./test-environment-wire.js";
export declare const CAPABILITY_STATES: readonly ["verified", "missing", "not_needed"];
export type CapabilityState = (typeof CAPABILITY_STATES)[number];
export declare const CAPABILITY_SOURCES: readonly ["repo_rules", "scan", "ci", "compose", "person", "agent"];
export type CapabilitySource = (typeof CAPABILITY_SOURCES)[number];
/** The capabilities of a unit, in the order a setup page lists them. */
export declare const CAPABILITY_NAMES: readonly ["read", "build", "test", "app", "ci"];
export type CapabilityName = (typeof CAPABILITY_NAMES)[number];
export type CapabilityEvidence = {
    runId: string;
    commit: string;
    at: string;
    logLink: string;
};
export type Capability<T> = {
    state: CapabilityState;
    /** A task found drift; a re-run is queued. */
    stale?: boolean | undefined;
    value?: T | undefined;
    source: CapabilitySource;
    evidence?: CapabilityEvidence | undefined;
    /** When missing: why, and the one action that closes the gap. */
    gap?: {
        why: string;
        fix: TaskViewAction;
    } | undefined;
};
/** The tolerant reader of one capability whose value reads with `value`. A value that does not read is left out; the state stays. */
export declare function capabilitySchema<T>(value: z.ZodType<T, unknown>): z.ZodType<Capability<T>, unknown>;
export type ReadCapability = {
    rules: string[];
    canPush: boolean;
};
export type BuildCapability = {
    toolchain: Record<string, string>;
    install: string[];
    build: string[];
    resources: "small" | "medium" | "large";
    docker: boolean;
};
/** `baselineRef` is an object-store key, never the baseline inline. */
export type TestCapability = {
    command: string;
    tests: number;
    minutes: number;
    baselineRef: string;
};
export type AppEnvKind = "rovara_makes" | "safe_fake" | "person";
/**
 * RUNG 3, R3-1 (RUNG3-SPIKE-1210.md section 1): what the app's sign-in is made of, read from the repository's own files and, where the run could, confirmed by starting the app. DATA ONLY: it names the library, the stack, the kind of
 * session, the provider of a hosted sign-in, and the env NAMES the sign-in reads (never a value). A hosted provider (Clerk, Auth0, Supabase, Firebase) is recorded like any other; what a later lane does with it is not decided here.
 */
export declare const AUTH_SESSION_KINDS: readonly ["jwt", "db", "memory", "cookie-store", "hosted"];
export type AuthSessionKind = (typeof AUTH_SESSION_KINDS)[number];
export declare const AUTH_PROVIDERS: readonly ["clerk", "auth0", "supabase", "firebase"];
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];
/** A way the repository itself signs a test user in: a Playwright setup project, a Cypress login command, a seed script, fixtures, or factories. */
export declare const AUTH_REPO_LOGINS: readonly ["playwright_setup", "cypress_login", "seed", "fixtures", "factories"];
export type AuthRepoLogin = (typeof AUTH_REPO_LOGINS)[number];
export type AuthFacts = {
    /** The auth library: `next-auth`, `django.contrib.auth`, `django-allauth`, `devise`, `passport`, `express-session`, `cookie-session`, `jsonwebtoken`, `clerk`, `auth0`, `supabase` or `firebase`. */
    library: string;
    /** The web stack it sits in: `nextjs`, `express`, `django`, `rails`, `node`, and so on. */
    stack: string;
    sessionKind: AuthSessionKind;
    /** Set when `sessionKind` is `hosted`. */
    provider?: AuthProvider | undefined;
    /** The env name the app signs sessions with (never its value). Classed `rovara_makes` in `env`. Not set for a hosted provider, which holds its own key. */
    secretEnv?: string | undefined;
    /** The env NAMES the sign-in reads, each sorted like `app.env`. Never a value. */
    env: {
        name: string;
        kind: AppEnvKind;
    }[];
    /** A sign-up route, page, or the library's own registration (Devise `:registerable`, allauth). */
    signUp: boolean;
    /** Ways the repository signs a test user in. Empty when it has none. */
    repoLogin: AuthRepoLogin[];
    /** The run started the app and saw its sign-in surface answer as the files say. False when the facts come from files alone. */
    confirmed: boolean;
};
/** `framework` (N3): the framework the proven start belongs to (`nextjs`, `django`, ...), as the app-start detector named it; a browser recipe may map page files to routes by it. Absent on a profile written before N3. */
export type AppCapability = {
    start: string;
    port: number;
    health: string;
    pages: string[];
    services: string[];
    env: {
        name: string;
        kind: AppEnvKind;
    }[];
    framework?: string | undefined;
};
/** The app capability. `auth` is read from the repository's files, so it is there in every state: an app that did not start (or needs a secret first) still says what its sign-in is made of. */
export type AppCapabilityEntry = Capability<AppCapability> & {
    auth?: AuthFacts | undefined;
};
export type CiCapability = {
    required: string[];
    statusesReadable: boolean;
    logsReadable: boolean;
    medianMinutes?: number | undefined;
};
/** The auth facts of a profile. The object drops any key it does not name, so a profile read through it (and so the dispatch built from one) never carries an extra key such as a secret or a token. */
export declare const AuthFactsSchema: z.ZodType<AuthFacts, unknown>;
/**
 * AUTO-SERVICES: the databases, caches and AWS services a unit's own files say it needs, read by the same dependency detectors the setup draft uses (compose, env files, ORM configs, SDK calls, drivers, test fixtures).
 * These are CANDIDATES, never a backing: a task's checks turn them into pinned, signed-catalog test services only at dispatch (`profile-services.ts`). `notes` are fixed words about what was found and what was not
 * started or not understood; `migrate` is the unit's own migration command, run after the services start and before the checks, only when its files name one plainly.
 */
export type UnitServices = {
    candidates: TestEnvDependencyCandidate[];
    notes: string[];
    migrate?: UnitMigrate | undefined;
};
/** The unit's migration command without a directory (it runs in the unit's own folder; the broker places it in the workspace), and the file that names the tool. */
export type UnitMigrate = {
    command: Omit<ProjectCommand, "cwd">;
    file: string;
};
export declare const UnitServicesSchema: z.ZodType<UnitServices, unknown>;
/** A repo, or a unit of a monorepo, profiled on first touch. A capability that does not read is left out (the page then shows it as not profiled). */
export type UnitProfile = {
    path: string;
    language: string[];
    read?: Capability<ReadCapability> | undefined;
    build?: Capability<BuildCapability> | undefined;
    test?: Capability<TestCapability> | undefined;
    app?: AppCapabilityEntry | undefined;
    ci?: Capability<CiCapability> | undefined;
    /** Start tasks from here. */
    snapshot?: {
        imageRef: string;
        commit: string;
    } | undefined;
    /** What the unit's files say it needs to run its checks (AUTO-SERVICES). Absent on a profile written before it, or when the read was not made. */
    services?: UnitServices | undefined;
};
export declare const UnitProfileSchema: z.ZodType<UnitProfile, unknown>;
/** A project's profile: its units, and when it was last profiled. `version` rises on every change. */
export type ProjectProfile = {
    projectId: string;
    version: number;
    units: UnitProfile[];
    updatedAt: string;
};
export declare const ProjectProfileSchema: z.ZodType<ProjectProfile, unknown>;
/** The capabilities of a unit that are missing, in page order, each with its gap (what a "Not checked" line and its fix come from). */
export declare function missingCapabilities(unit: UnitProfile): {
    name: CapabilityName;
    gap?: {
        why: string;
        fix: TaskViewAction;
    } | undefined;
}[];
