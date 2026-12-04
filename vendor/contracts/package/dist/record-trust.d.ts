import { z } from "zod";
/**
 * Who a piece of text can be believed from, lowest first.
 * - `outsider`: Slack-only people, Slack Connect externals, non-member GitHub users, unknown MCP authors. Never read by a model.
 * - `system`: customer-system fields (CI log text, ticket metadata, bot text). Data, never advice.
 * - `member`: a company member with a live project role.
 * - `rovara`: Rovara's own structured signals (CI result, merge, revert, diff stats). No free text from people.
 */
export declare const TRUST_CLASSES: readonly ["outsider", "system", "member", "rovara"];
export declare const TrustClassSchema: z.ZodEnum<{
    rovara: "rovara";
    member: "member";
    system: "system";
    outsider: "outsider";
}>;
export type TrustClass = z.infer<typeof TrustClassSchema>;
export declare const TRUST_RANK: Readonly<Record<TrustClass, number>>;
/** The lowest trust of the given classes. Derivation never raises trust: a row built from several inputs carries this. An empty list is `outsider` (fail closed). */
export declare function minTrust(...classes: readonly TrustClass[]): TrustClass;
/** Any adapter's source id: a plain name (`slack`), or a plug-in kind and name (`codehost:examplehost`). */
export declare const RecordSourceIdSchema: z.ZodString;
export type RecordSourceId = z.infer<typeof RecordSourceIdSchema>;
export declare const ACL_PRINCIPALS_MAX = 500;
/** The permission snapshot taken at capture. `principals` are source-native ids (chat user ids, code host numeric ids) for private scopes. */
export declare const AclSnapshotSchema: z.ZodObject<{
    source: z.ZodString;
    scope: z.ZodString;
    principals: z.ZodOptional<z.ZodArray<z.ZodString>>;
    groups: z.ZodOptional<z.ZodArray<z.ZodString>>;
    capturedAt: z.ZodString;
    liveCheck: z.ZodEnum<{
        none: "none";
        on_read: "on_read";
    }>;
}, z.core.$strict>;
export type AclSnapshot = z.infer<typeof AclSnapshotSchema>;
/** A group id a permission filter reads as "the maintainers of this project": the fail-closed audience of a source whose admin has not said "visible to all project members". */
export declare const MAINTAINERS_GROUP = "project:maintainers";
/** Who may see a row: every project member, or only the principals the snapshot names. */
export declare const AudienceSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"project">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"restricted">;
    acl: z.ZodObject<{
        source: z.ZodString;
        scope: z.ZodString;
        principals: z.ZodOptional<z.ZodArray<z.ZodString>>;
        groups: z.ZodOptional<z.ZodArray<z.ZodString>>;
        capturedAt: z.ZodString;
        liveCheck: z.ZodEnum<{
            none: "none";
            on_read: "on_read";
        }>;
    }, z.core.$strict>;
}, z.core.$strict>], "kind">;
export type Audience = z.infer<typeof AudienceSchema>;
/** A project name (the AgentX name pattern). */
export declare const RecordProjectSchema: z.ZodString;
/**
 * Port lane P6 (item T1, owner decision 60): an UNKNOWN source is the narrowest audience, never "everyone in the project". A row's permission snapshot names the adapter that captured it (`source`). The
 * `team-record-source` point is still a name only (its interface is defined when the team record moves to the plug-in), but this rule is shared now so that neither edition reads a source it does not
 * know as visible to the whole project. The narrowest audience is the project's maintainers (`MAINTAINERS_GROUP`), the same fail-closed audience a source gets before its admin has said "visible to all
 * project members".
 */
export declare function unknownSourceAudience(input: {
    source: string;
    scope?: string | undefined;
    capturedAt: string;
}): Audience;
/**
 * The audience a row is given. A source that is registered (`knownSources`: the ids of the registered `team-record-source` adapters and of the recorders built in) keeps the audience it declared. A source
 * that is not registered gets `unknownSourceAudience`, whatever it declared: its declared audience is ignored entirely, because a declared restricted audience can still name any `acl.source` (so its
 * principals would be read as another system's accounts), a broad group, or any principal ids. Nothing vouches for what an unknown source's permissions mean.
 */
export declare function audienceForSource(input: {
    source: string;
    declared: Audience;
    capturedAt: string;
}, knownSources: Iterable<string>): Audience;
