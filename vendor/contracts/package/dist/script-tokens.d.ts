import { z } from "zod";
/** Every token starts with this, so a person (and a secret scanner) can tell a Rovara script token from anything else. */
export declare const SCRIPT_TOKEN_PREFIX = "rvst_";
/** How long a token lives when its creator doesn't choose. */
export declare const SCRIPT_TOKEN_DEFAULT_DAYS = 30;
/** The longest a token can live: no token is made for longer, and one stored with a longer life is refused at use. */
export declare const SCRIPT_TOKEN_MAX_DAYS = 90;
/** A person keeps at most this many live tokens (not expired, not revoked) in one company. */
export declare const SCRIPT_TOKENS_PER_PERSON_MAX = 10;
/** A token names at most this many projects. */
export declare const SCRIPT_TOKEN_PROJECTS_MAX = 20;
/** A token's name, as its creator typed it. */
export declare const SCRIPT_TOKEN_NAME_MAX = 60;
/**
 * What a token may do. `read`: read the creator's own tasks on the token's projects (a task, its events, the list). `start`: start a task on one of them.
 * `lessons` (decision 46b): read the project-wide team lessons for a repository of the token's project, for a local coding tool. A token made before it has `read` and `start` only and cannot read lessons. It is shown as "Team knowledge" and ALSO allows sending team suggestions (`team_propose`: a suggestion waits for a second sighting and a person decides; at most 10 a person a day): the token screen says so, in one line.
 * `wiki`: list and read the wiki of a named project. Never implied by `read`, and never permits wiki writes or model calls.
 * Nothing else is a permission: a token never makes tokens, changes members, roles, billing, company settings or secrets, and never decides anything a person must.
 */
export declare const SCRIPT_TOKEN_PERMISSIONS: readonly ["read", "start", "lessons", "wiki"];
export declare const ScriptTokenPermissionSchema: z.ZodEnum<{
    read: "read";
    start: "start";
    lessons: "lessons";
    wiki: "wiki";
}>;
export type ScriptTokenPermission = z.infer<typeof ScriptTokenPermissionSchema>;
export declare const ScriptTokenIdSchema: z.ZodString;
/** A token's name: one line, no control or invisible-format characters, 1 to `SCRIPT_TOKEN_NAME_MAX` characters once trimmed. */
export declare const ScriptTokenNameSchema: z.ZodString;
/** `POST /v1/app/script-tokens` (a live browser session only). `days` is the token's life, `SCRIPT_TOKEN_DEFAULT_DAYS` when absent. */
export declare const CreateScriptTokenBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    name: z.ZodString;
    projects: z.ZodArray<z.ZodString>;
    permissions: z.ZodArray<z.ZodEnum<{
        read: "read";
        start: "start";
        lessons: "lessons";
        wiki: "wiki";
    }>>;
    days: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type CreateScriptTokenBody = z.infer<typeof CreateScriptTokenBodySchema>;
/** Where a token stands by its own record. A token whose creator's role changed or who left is refused at use, whatever this says. */
export declare const SCRIPT_TOKEN_STATUSES: readonly ["active", "expired", "revoked"];
export declare const ScriptTokenStatusSchema: z.ZodEnum<{
    expired: "expired";
    active: "active";
    revoked: "revoked";
}>;
/** One token as the settings screen lists it. `hint` is the token's visible id part (`rvst_…<8 characters>`), never the secret. */
export declare const ScriptTokenViewSchema: z.ZodObject<{
    tokenId: z.ZodString;
    name: z.ZodString;
    hint: z.ZodString;
    projects: z.ZodArray<z.ZodString>;
    permissions: z.ZodArray<z.ZodEnum<{
        read: "read";
        start: "start";
        lessons: "lessons";
        wiki: "wiki";
    }>>;
    createdAt: z.ZodString;
    expiresAt: z.ZodString;
    lastUsedAt: z.ZodOptional<z.ZodString>;
    revokedAt: z.ZodOptional<z.ZodString>;
    status: z.ZodEnum<{
        expired: "expired";
        active: "active";
        revoked: "revoked";
    }>;
    mine: z.ZodBoolean;
    createdBy: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ScriptTokenView = z.infer<typeof ScriptTokenViewSchema>;
/** `GET /v1/app/script-tokens`. `canCreate` is true only for a live company owner or admin. */
export declare const ScriptTokenListSchema: z.ZodObject<{
    tokens: z.ZodArray<z.ZodObject<{
        tokenId: z.ZodString;
        name: z.ZodString;
        hint: z.ZodString;
        projects: z.ZodArray<z.ZodString>;
        permissions: z.ZodArray<z.ZodEnum<{
            read: "read";
            start: "start";
            lessons: "lessons";
            wiki: "wiki";
        }>>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
        lastUsedAt: z.ZodOptional<z.ZodString>;
        revokedAt: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            active: "active";
            revoked: "revoked";
        }>;
        mine: z.ZodBoolean;
        createdBy: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    canCreate: z.ZodBoolean;
}, z.core.$strict>;
export type ScriptTokenList = z.infer<typeof ScriptTokenListSchema>;
/** `POST /v1/app/script-tokens`: the token itself, this once. The broker never shows it again: a repeat of the request is refused, not answered with it. */
export declare const CreatedScriptTokenSchema: z.ZodObject<{
    token: z.ZodObject<{
        tokenId: z.ZodString;
        name: z.ZodString;
        hint: z.ZodString;
        projects: z.ZodArray<z.ZodString>;
        permissions: z.ZodArray<z.ZodEnum<{
            read: "read";
            start: "start";
            lessons: "lessons";
            wiki: "wiki";
        }>>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
        lastUsedAt: z.ZodOptional<z.ZodString>;
        revokedAt: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            active: "active";
            revoked: "revoked";
        }>;
        mine: z.ZodBoolean;
        createdBy: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    secret: z.ZodString;
}, z.core.$strict>;
export type CreatedScriptToken = z.infer<typeof CreatedScriptTokenSchema>;
/** `DELETE /v1/app/script-tokens/{id}`. */
export declare const RevokedScriptTokenSchema: z.ZodObject<{
    token: z.ZodObject<{
        tokenId: z.ZodString;
        name: z.ZodString;
        hint: z.ZodString;
        projects: z.ZodArray<z.ZodString>;
        permissions: z.ZodArray<z.ZodEnum<{
            read: "read";
            start: "start";
            lessons: "lessons";
            wiki: "wiki";
        }>>;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
        lastUsedAt: z.ZodOptional<z.ZodString>;
        revokedAt: z.ZodOptional<z.ZodString>;
        status: z.ZodEnum<{
            expired: "expired";
            active: "active";
            revoked: "revoked";
        }>;
        mine: z.ZodBoolean;
        createdBy: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>;
export declare const ScriptTokenListReaderSchema: z.ZodType<{
    tokens: ({
        tokenId: string;
        name: string;
        hint: string;
        projects: string[];
        permissions: ("unknown" | "read" | "start" | "lessons" | "wiki")[];
        createdAt: string;
        expiresAt: string;
        status: "unknown" | "expired" | "active" | "revoked";
        mine: boolean;
        lastUsedAt?: string | undefined;
        revokedAt?: string | undefined;
        createdBy?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    canCreate: boolean;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    tokens: ({
        tokenId: string;
        name: string;
        hint: string;
        projects: string[];
        permissions: ("unknown" | "read" | "start" | "lessons" | "wiki")[];
        createdAt: string;
        expiresAt: string;
        status: "unknown" | "expired" | "active" | "revoked";
        mine: boolean;
        lastUsedAt?: string | undefined;
        revokedAt?: string | undefined;
        createdBy?: string | undefined;
    } & {
        [other: string]: unknown;
    })[];
    canCreate: boolean;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const CreatedScriptTokenReaderSchema: z.ZodType<{
    token: {
        tokenId: string;
        name: string;
        hint: string;
        projects: string[];
        permissions: ("unknown" | "read" | "start" | "lessons" | "wiki")[];
        createdAt: string;
        expiresAt: string;
        status: "unknown" | "expired" | "active" | "revoked";
        mine: boolean;
        lastUsedAt?: string | undefined;
        revokedAt?: string | undefined;
        createdBy?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    secret: string;
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    token: {
        tokenId: string;
        name: string;
        hint: string;
        projects: string[];
        permissions: ("unknown" | "read" | "start" | "lessons" | "wiki")[];
        createdAt: string;
        expiresAt: string;
        status: "unknown" | "expired" | "active" | "revoked";
        mine: boolean;
        lastUsedAt?: string | undefined;
        revokedAt?: string | undefined;
        createdBy?: string | undefined;
    } & {
        [other: string]: unknown;
    };
    secret: string;
} & {
    [other: string]: unknown;
}, unknown>>;
export declare const RevokedScriptTokenReaderSchema: z.ZodType<{
    token: {
        tokenId: string;
        name: string;
        hint: string;
        projects: string[];
        permissions: ("unknown" | "read" | "start" | "lessons" | "wiki")[];
        createdAt: string;
        expiresAt: string;
        status: "unknown" | "expired" | "active" | "revoked";
        mine: boolean;
        lastUsedAt?: string | undefined;
        revokedAt?: string | undefined;
        createdBy?: string | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown, z.core.$ZodTypeInternals<{
    token: {
        tokenId: string;
        name: string;
        hint: string;
        projects: string[];
        permissions: ("unknown" | "read" | "start" | "lessons" | "wiki")[];
        createdAt: string;
        expiresAt: string;
        status: "unknown" | "expired" | "active" | "revoked";
        mine: boolean;
        lastUsedAt?: string | undefined;
        revokedAt?: string | undefined;
        createdBy?: string | undefined;
    } & {
        [other: string]: unknown;
    };
} & {
    [other: string]: unknown;
}, unknown>>;
export type ReadScriptTokenView = z.output<typeof ScriptTokenListReaderSchema>["tokens"][number];
/** The refusal when a person already has `SCRIPT_TOKENS_PER_PERSON_MAX` live tokens. */
export declare const SCRIPT_TOKENS_LIMIT_MESSAGE: string;
/** The refusal for anything a script token may not do. Fixed text: it never names the route, the project or the token. */
export declare const SCRIPT_TOKEN_NOT_ALLOWED_MESSAGE = "A script token can only read and start tasks on its projects. Use the Rovara app for anything else.";
