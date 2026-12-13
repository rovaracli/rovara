import { z } from "zod";
import { type SourceManifest } from "./source-connector.js";
/** `unavailable`: the status could not be read just now. A card never guesses a state it could not read. */
export declare const CONNECTION_STATES: readonly ["working", "needs_reconnect", "disconnected", "unavailable"];
export type ConnectionState = (typeof CONNECTION_STATES)[number];
/** What a connection record holds that a screen may show (no token, no secret). */
export interface ConnectionStatus {
    state: ConnectionState;
    /** The workspace or site the company is connected to: its id and the name people know it by. */
    tenant?: {
        id: string;
        label: string;
    } | undefined;
    connectedBy?: string | undefined;
    /** The connector's name for the person (never an id), when one is known. */
    connectedByName?: string | undefined;
    connectedAt?: string | undefined;
    /** When the connection was last checked live (`whoami`). */
    checkedAt?: string | undefined;
    /** One fixed sentence when the connection needs attention (words Rovara wrote; nothing from the tool or a person). */
    notice?: string | undefined;
    /** The address an admin pastes into the tool and the one-time secret, only for a source whose setup asks for it, and only on the answer that made them. */
    webhook?: {
        address: string;
    } | undefined;
}
export declare const ConnectionCardSchema: z.ZodObject<{
    connector: z.ZodString;
    label: z.ZodString;
    shape: z.ZodEnum<{
        ticket: "ticket";
        conversation: "conversation";
    }>;
    nouns: z.ZodObject<{
        tenant: z.ZodString;
        container: z.ZodString;
        item: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    state: z.ZodEnum<{
        unavailable: "unavailable";
        working: "working";
        disconnected: "disconnected";
        needs_reconnect: "needs_reconnect";
    }>;
    tenant: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
    }, z.core.$strip>>;
    connectedAt: z.ZodOptional<z.ZodString>;
    connectedBy: z.ZodOptional<z.ZodString>;
    inbound: z.ZodOptional<z.ZodObject<{
        mode: z.ZodEnum<{
            webhook: "webhook";
            poll: "poll";
            webhook_and_poll: "webhook_and_poll";
        }>;
    }, z.core.$strip>>;
    checkedAt: z.ZodOptional<z.ZodString>;
    notice: z.ZodOptional<z.ZodString>;
    connect: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"redirect">;
        host: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"install">;
        host: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"form">;
        fields: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            kind: z.ZodEnum<{
                url: "url";
                text: "text";
                secret: "secret";
            }>;
            help: z.ZodOptional<z.ZodString>;
            pattern: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        scopes: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strip>], "kind">;
    webhook: z.ZodOptional<z.ZodObject<{
        address: z.ZodString;
    }, z.core.$strip>>;
    routing: z.ZodObject<{
        picker: z.ZodEnum<{
            list: "list";
            paged_search: "paged_search";
            typed_key: "typed_key";
        }>;
        perProject: z.ZodEnum<{
            one_container: "one_container";
            many_sources: "many_sources";
        }>;
    }, z.core.$strip>;
    people: z.ZodObject<{
        link: z.ZodArray<z.ZodEnum<{
            code: "code";
            oauth: "oauth";
            admin_map: "admin_map";
            verified_email: "verified_email";
        }>>;
    }, z.core.$strip>;
    may: z.ZodObject<{
        connect: z.ZodBoolean;
        disconnect: z.ZodBoolean;
        mapProjects: z.ZodBoolean;
    }, z.core.$strip>;
    custom: z.ZodArray<z.ZodString>;
    docsPath: z.ZodString;
}, z.core.$strip>;
export type ConnectionCard = z.infer<typeof ConnectionCardSchema>;
/** The roles that may connect (owner, admin), disconnect (owner) and map a source to a project (owner, admin, project admin): the rules both tools use today. */
export interface ConnectionReader {
    role: "owner" | "admin" | "member";
    projectAdmin?: boolean;
}
/** One card: the manifest's facts, the live status, and what this reader may do. Pure. */
export declare function connectionCardOf(manifest: SourceManifest, status: ConnectionStatus | undefined, reader: ConnectionReader): ConnectionCard;
