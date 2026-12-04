import { z } from "zod";
import { type E2ETarget } from "./e2e-node.js";
import { type E2ERuntimeAccountRef } from "./e2e-application.js";
import { type E2ESourceSnapshot } from "./e2e-source.js";
/**
 * The reserved account profile of the signed-out visitor (Ruling AZ). Every web and API target with a launch recipe offers it as an implicit variant; a project contract may not declare
 * it. It is nobody: it has no registry row, no seeded account and no login, and its cases open no session. Its account reference is fixed by the application alone.
 */
export declare const E2E_ANONYMOUS_ACCOUNT_PROFILE_ID: "rovara-anonymous";
/** The identity digest every session of the anonymous profile reports: the digest of the fixed reference, which names the application and nothing else. */
export declare function e2eAnonymousAccountIdDigest(applicationId: string): string;
/** The account reference of the anonymous profile of one application: revision 1, and the digest of the fixed domain string and the application id. No registry holds it. */
export declare function e2eAnonymousRuntimeAccountRef(applicationId: string): E2ERuntimeAccountRef;
/** The session reference of an anonymous case: the sentinel prefix and a UUID. It stands for no login; a case of any other profile never has one. */
export declare const E2E_ANONYMOUS_SESSION_REF_PREFIX: "rovara-anonymous-";
export declare function isE2EAnonymousSessionRef(sessionRef: string): boolean;
export declare const E2EApplicationProjectContractSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-application-project/v1">;
    recipe: z.ZodObject<{
        schemaVersion: z.ZodLiteral<1>;
        recipeDigest: z.ZodString;
        build: z.ZodArray<z.ZodObject<{
            program: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
            timeoutMs: z.ZodNumber;
            env: z.ZodRecord<z.ZodString, z.ZodString>;
        }, z.core.$strict>>;
        launch: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"service">;
            start: z.ZodObject<{
                program: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
                timeoutMs: z.ZodNumber;
                env: z.ZodRecord<z.ZodString, z.ZodString>;
            }, z.core.$strict>;
            health: z.ZodObject<{
                path: z.ZodString;
                expectedStatus: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"application">;
            appId: z.ZodString;
            artifactRef: z.ZodString;
            arguments: z.ZodArray<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"contract">;
            adapterProfileId: z.ZodString;
            operationIds: z.ZodArray<z.ZodString>;
        }, z.core.$strict>], "kind">;
        serviceProfileIds: z.ZodArray<z.ZodString>;
        seedProfileId: z.ZodString;
        accountProfileIds: z.ZodArray<z.ZodString>;
        allowedOrigins: z.ZodArray<z.ZodString>;
        seed: z.ZodOptional<z.ZodObject<{
            program: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            cwd: z.ZodUnion<readonly [z.ZodLiteral<".">, z.ZodString]>;
            timeoutMs: z.ZodNumber;
            env: z.ZodRecord<z.ZodString, z.ZodString>;
        }, z.core.$strict>>;
        dataSizeMiB: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>;
    service: z.ZodNullable<z.ZodObject<{
        listenPort: z.ZodNumber;
        portEnv: z.ZodNullable<z.ZodString>;
        originBindings: z.ZodArray<z.ZodObject<{
            originRef: z.ZodString;
            envName: z.ZodString;
            contractPath: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    accountProfiles: z.ZodArray<z.ZodObject<{
        profileId: z.ZodString;
        scope: z.ZodEnum<{
            "synthetic-test": "synthetic-test";
            "external-test": "external-test";
        }>;
        authProfileId: z.ZodString;
        seedProfileId: z.ZodString;
        tenantRef: z.ZodString;
        roleRef: z.ZodString;
        identityProbeId: z.ZodString;
        login: z.ZodOptional<z.ZodObject<{
            kind: z.ZodLiteral<"form">;
            path: z.ZodString;
            usernameTestId: z.ZodString;
            passwordTestId: z.ZodString;
            submitTestId: z.ZodString;
            successTestId: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    targetAccounts: z.ZodArray<z.ZodObject<{
        baseTargetId: z.ZodString;
        profileId: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type E2EApplicationProjectContract = z.infer<typeof E2EApplicationProjectContractSchema>;
export declare function readE2EApplicationProjectContract(snapshot: E2ESourceSnapshot, applicationId: string): E2EApplicationProjectContract | null;
/**
 * Whether the launch recipe discovery yields for the application is the one its own `agentx.e2e` project contract declares (same digest). A
 * recipe merely inferred from package.json is not: it has no service contract or accounts yet. The one rule planning and selection share.
 */
export declare function e2eApplicationRecipeIsProjectContract(snapshot: E2ESourceSnapshot, applicationId: string, recipe: {
    recipeDigest: string;
} | null): boolean;
export declare function e2eApplicationAccountTargetId(baseTargetId: string, profileId: string): string;
export declare function createE2EApplicationAccountTarget(baseTarget: E2ETarget, profile: {
    profileId: string;
    scope: "synthetic-test" | "external-test";
}): E2ETarget;
export declare const E2EApplicationAccountDefinitionSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-application-account-definition/v1">;
    applicationId: z.ZodString;
    profileId: z.ZodString;
    revision: z.ZodNumber;
    contractDigest: z.ZodString;
    authProfileId: z.ZodString;
    seedProfileId: z.ZodString;
    subjectIdDigest: z.ZodString;
    tenantIdDigest: z.ZodString;
    roleRef: z.ZodString;
    credentialHandleId: z.ZodNullable<z.ZodString>;
    connectionRef: z.ZodNullable<z.ZodObject<{
        connectionId: z.ZodString;
        revision: z.ZodNumber;
        originRef: z.ZodString;
        grantDigest: z.ZodString;
    }, z.core.$strict>>;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationAccountDefinition = z.infer<typeof E2EApplicationAccountDefinitionSchema>;
export declare function e2eApplicationAccountDefinitionDigest(definition: E2EApplicationAccountDefinition): string;
/** How long a synthetic account definition written at setup approval stays usable (owner decision D5). */
export declare const E2E_SYNTHETIC_ACCOUNT_TTL_DAYS = 90;
/** Registering a setup again renews a definition that has this many days or fewer left, so it never has to lapse before an administrator happens to register again. */
export declare const E2E_SYNTHETIC_ACCOUNT_RENEWAL_DAYS = 14;
/** The pointer row of the registry: the newest revision of one account and the digest of the definition at that revision. */
export declare const E2EApplicationAccountLatestSchema: z.ZodObject<{
    revision: z.ZodNumber;
    definitionDigest: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationAccountLatest = z.infer<typeof E2EApplicationAccountLatestSchema>;
/**
 * What a synthetic account definition binds to in the approved contract: the account's own declaration, the launch recipe without its account inventory, and the
 * service contract. Another profile being added, removed or changed leaves it as it was, so a definition is written again only when its own account (or the launch
 * recipe it runs under) changed. External-test definitions keep binding to the whole contract.
 */
export declare function e2eSyntheticAccountContractDigest(contractInput: E2EApplicationProjectContract, profileId: string): string;
/**
 * The definition the registry holds for a `synthetic-test` profile of the approved contract, as written at setup approval (owner decision D5): no credential and no
 * connection, an expiry 90 days after `now`. The subject is derived from the account's identity, not chosen by anyone, so two profiles never share one.
 */
export declare function createE2ESyntheticAccountDefinition(input: {
    contract: E2EApplicationProjectContract;
    applicationId: string;
    profileId: string;
    revision: number;
    now: number;
}): E2EApplicationAccountDefinition;
export declare function deriveE2EApplicationRuntimeAccountRef(definitionInput: E2EApplicationAccountDefinition): E2ERuntimeAccountRef;
/**
 * The M1.2 stand-in (Ruling AT): the account identity of a synthetic application account derived from the project's recipe alone, because no registered definition
 * existed to read a revision or digest from. Owner decision D5 replaced it with the registry (`createE2ESyntheticAccountDefinition`, written when a setup is approved).
 * It stays only so that a record approved under M1.2 can be read as it was: a new approval never accepts a ref equal to it.
 */
export declare function deriveE2ESyntheticRuntimeAccountRef(input: {
    applicationId: string;
    accountProfileId: string;
    recipeDigest: string;
}): E2ERuntimeAccountRef;
/**
 * Until when a registered definition is usable: its own expiry, or the later instant its account's pointer records when the definition was RENEWED. A renewal of an unchanged definition extends the expiry
 * only (the pointer's `renewedUntil`); the definition, its revision and so the reference a plan is pinned to stay exactly as they were. Only a change of content writes a new revision.
 */
export declare function e2eAccountEffectiveExpiry(definition: Pick<E2EApplicationAccountDefinition, "expiresAt">, renewedUntil?: string): string;
export declare function validateE2EApplicationAccountBinding(input: {
    contract: E2EApplicationProjectContract;
    definition: E2EApplicationAccountDefinition;
    expectedRef: E2ERuntimeAccountRef;
    now: string; /** The instant the account's pointer says it was renewed until (see `e2eAccountEffectiveExpiry`). */
    renewedUntil?: string;
}): E2ERuntimeAccountRef;
/**
 * The ref of a registered definition: the definition must be the one the account's latest pointer names, and it is held to the current approved contract (its
 * contract digest, tenant, role and scope) and to its expiry at `now` (milliseconds). Every refusal is a throw; nothing is returned for a definition that is not current.
 */
export declare function resolveE2ELatestAccountRef(input: {
    contract: E2EApplicationProjectContract;
    definition: E2EApplicationAccountDefinition;
    latest: E2EApplicationAccountLatest;
    now: number;
    renewedUntil?: string;
}): E2ERuntimeAccountRef;
export declare function bindE2EApplicationAccountTargets(input: {
    contract: E2EApplicationProjectContract;
    applicationId: string;
    baseTargets: readonly E2ETarget[];
}): E2ETarget[];
/** The target id of the implicit anonymous variant of a base target. It reads as its base, so a base always sorts before its variant. */
export declare function e2eAnonymousTargetId(baseTargetId: string): string;
/**
 * The implicit `rovara-anonymous` variant of a base web or API target (Ruling AZ): the base's fields, with the target id and the account profile changed. It is derived whenever
 * targets are read; it is never stored in a setup proposal or in discovery output, so proposals approved before it existed keep verifying.
 */
export declare function e2eAnonymousVariantOf<T extends E2ETarget>(base: T): T;
