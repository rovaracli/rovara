import { z } from "zod";
/**
 * Spec 055: the parts of a generic `mcp` connector that are not connector-list plumbing. They live
 * here, apart from connectors.ts, so credentials.ts can share the host rules without a cycle.
 */
/** A lowercase DNS name with at least one dot: what a credential is pinned to and an endpoint's host must be. */
export declare const DnsHostSchema: z.ZodString;
/**
 * Why a URL AgentX sends a credential to cannot be used, or undefined; `label` names it in the
 * message. https only; no credentials, query or fragment in the URL; and a public-looking DNS name,
 * never an IP literal or a local name. The broker also checks the addresses an MCP endpoint resolves
 * to before each connection (FR-010).
 */
export declare function publicHttpsUrlProblem(value: string, label: string): string | undefined;
/** Why an MCP endpoint cannot be used, or undefined. */
export declare function mcpEndpointProblem(value: string): string | undefined;
/** A public https URL, refused for the reasons publicHttpsUrlProblem gives. */
export declare function publicHttpsUrlSchema(label: string): z.ZodString;
export declare const McpEndpointSchema: z.ZodString;
/** How the token is sent: `<header>: <prefix><token>`. Defaults to `Authorization: Bearer <token>`. */
export declare const McpAuthSchema: z.ZodObject<{
    header: z.ZodOptional<z.ZodString>;
    prefix: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const DEFAULT_MCP_AUTH: {
    readonly header: "Authorization";
    readonly prefix: "Bearer ";
};
/** A name in a scope's values, read by the binder and by an ownership rule. `alias` is the scope's own. */
export declare const ScopeValueNameSchema: z.ZodString;
/** A top-level tool argument name. */
export declare const ArgumentNameSchema: z.ZodString;
/**
 * An item path (spec 014) that may also end in `[]`, for an argument holding a list of IDs
 * (`relatedTo[]`) or a result field holding a list (`projects[].gid`, `memberships[].project.gid`).
 */
export declare const ReferencePathSchema: z.ZodString;
/** No C0 control character or DEL, so a message or value is one plain line. */
export declare function isOneLine(value: string): boolean;
/** No guard: the credential's own reach is the scope. A write tool must be acknowledged. */
export declare const CredentialScopingSchema: z.ZodObject<{
    mode: z.ZodLiteral<"credential">;
    acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
/**
 * A declarative lookup-and-compare guard (FR-007). Before a call that names an existing item, the
 * item is read with `lookup` and its `field` must equal the scope's `equals` value, directly or
 * through up to `parent.maxDepth` parents. Fails closed on anything it cannot read.
 */
export declare const OwnershipRuleSchema: z.ZodObject<{
    mode: z.ZodLiteral<"ownership">;
    itemNoun: z.ZodString;
    itemNounPlural: z.ZodOptional<z.ZodString>;
    references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
    lookup: z.ZodObject<{
        tool: z.ZodString;
        argument: z.ZodString;
        arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
    }, z.core.$strict>;
    field: z.ZodString;
    equals: z.ZodString;
    caseInsensitive: z.ZodOptional<z.ZodBoolean>;
    parent: z.ZodOptional<z.ZodObject<{
        field: z.ZodString;
        maxDepth: z.ZodInt;
    }, z.core.$strict>>;
    maxLookups: z.ZodOptional<z.ZodInt>;
    refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
        tools: z.ZodArray<z.ZodString>;
        arguments: z.ZodArray<z.ZodString>;
        equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
        message: z.ZodString;
    }, z.core.$strict>>>;
    require: z.ZodOptional<z.ZodArray<z.ZodObject<{
        tools: z.ZodArray<z.ZodString>;
        argument: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>>>;
    targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export declare const ScopingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"credential">;
    acknowledgeUnscopedWrites: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
    mode: z.ZodLiteral<"ownership">;
    itemNoun: z.ZodString;
    itemNounPlural: z.ZodOptional<z.ZodString>;
    references: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
    lookup: z.ZodObject<{
        tool: z.ZodString;
        argument: z.ZodString;
        arguments: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>>;
    }, z.core.$strict>;
    field: z.ZodString;
    equals: z.ZodString;
    caseInsensitive: z.ZodOptional<z.ZodBoolean>;
    parent: z.ZodOptional<z.ZodObject<{
        field: z.ZodString;
        maxDepth: z.ZodInt;
    }, z.core.$strict>>;
    maxLookups: z.ZodOptional<z.ZodInt>;
    refuse: z.ZodOptional<z.ZodArray<z.ZodObject<{
        tools: z.ZodArray<z.ZodString>;
        arguments: z.ZodArray<z.ZodString>;
        equals: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
        message: z.ZodString;
    }, z.core.$strict>>>;
    require: z.ZodOptional<z.ZodArray<z.ZodObject<{
        tools: z.ZodArray<z.ZodString>;
        argument: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>>>;
    targetArguments: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>], "mode">;
export type McpAuth = z.infer<typeof McpAuthSchema>;
export type CredentialScoping = z.infer<typeof CredentialScopingSchema>;
export type OwnershipRule = z.infer<typeof OwnershipRuleSchema>;
export type Scoping = z.infer<typeof ScopingSchema>;
