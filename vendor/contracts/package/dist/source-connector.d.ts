import { z } from "zod";
/** The same short lower-case shape as `IntakeSystemSchema`, so a ticket source's id is also its tracker `system`. */
export declare const ConnectorIdSchema: z.ZodString;
export declare const SOURCE_SHAPES: readonly ["conversation", "ticket"];
export type SourceShape = (typeof SOURCE_SHAPES)[number];
/** Which of the three existing renders the notifier uses for this source's place. */
export declare const SOURCE_OUTBOUND_STYLES: readonly ["thread", "ticket", "agent_session"];
export type SourceOutboundStyle = (typeof SOURCE_OUTBOUND_STYLES)[number];
export declare const SOURCE_TRIGGERS: readonly ["mention", "direct_message", "command", "assign", "label"];
export declare const SOURCE_LINK_METHODS: readonly ["oauth", "code", "admin_map", "verified_email"];
/** One typed field of a connect form (a pasted token, a site address). A `secret` field goes straight from the request into the sealed connection row and is never echoed. */
export declare const ManifestFieldSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<{
        url: "url";
        text: "text";
        secret: "secret";
    }>;
    help: z.ZodOptional<z.ZodString>;
    pattern: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ManifestField = z.infer<typeof ManifestFieldSchema>;
export declare const ManifestAuthSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"oauth2">;
    authorizeHost: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
    pkce: z.ZodBoolean;
    refresh: z.ZodBoolean;
    actor: z.ZodEnum<{
        user: "user";
        app: "app";
    }>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"app_install">;
    authorizeHost: z.ZodString;
    scopes: z.ZodArray<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"api_token">;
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
    hostRule: z.ZodEnum<{
        fixed: "fixed";
        suffix: "suffix";
        typed_checked: "typed_checked";
    }>;
    hostSuffix: z.ZodOptional<z.ZodString>;
    scopes: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>], "kind">;
export type ManifestAuth = z.infer<typeof ManifestAuthSchema>;
export declare const SourceManifestSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    shape: z.ZodEnum<{
        ticket: "ticket";
        conversation: "conversation";
    }>;
    nouns: z.ZodObject<{
        tenant: z.ZodString;
        container: z.ZodString;
        item: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    auth: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"oauth2">;
        authorizeHost: z.ZodString;
        scopes: z.ZodArray<z.ZodString>;
        pkce: z.ZodBoolean;
        refresh: z.ZodBoolean;
        actor: z.ZodEnum<{
            user: "user";
            app: "app";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"app_install">;
        authorizeHost: z.ZodString;
        scopes: z.ZodArray<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"api_token">;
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
        hostRule: z.ZodEnum<{
            fixed: "fixed";
            suffix: "suffix";
            typed_checked: "typed_checked";
        }>;
        hostSuffix: z.ZodOptional<z.ZodString>;
        scopes: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">;
    inbound: z.ZodObject<{
        mode: z.ZodEnum<{
            webhook: "webhook";
            poll: "poll";
            webhook_and_poll: "webhook_and_poll";
        }>;
        ackWithinMs: z.ZodOptional<z.ZodNumber>;
        secret: z.ZodOptional<z.ZodEnum<{
            connection: "connection";
            app: "app";
        }>>;
        setup: z.ZodOptional<z.ZodEnum<{
            automatic: "automatic";
            admin_pastes_url: "admin_pastes_url";
        }>>;
        triggers: z.ZodArray<z.ZodEnum<{
            label: "label";
            command: "command";
            assign: "assign";
            mention: "mention";
            direct_message: "direct_message";
        }>>;
    }, z.core.$strict>;
    identity: z.ZodObject<{
        link: z.ZodArray<z.ZodEnum<{
            code: "code";
            oauth: "oauth";
            admin_map: "admin_map";
            verified_email: "verified_email";
        }>>;
        accountPerTenant: z.ZodBoolean;
    }, z.core.$strict>;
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
    }, z.core.$strict>;
    outbound: z.ZodObject<{
        style: z.ZodEnum<{
            ticket: "ticket";
            thread: "thread";
            agent_session: "agent_session";
        }>;
        edits: z.ZodBoolean;
        buttons: z.ZodNumber;
        maxText: z.ZodNumber;
        status: z.ZodBoolean;
        link: z.ZodBoolean;
        privateNotes: z.ZodBoolean;
    }, z.core.$strict>;
    actions: z.ZodObject<{
        press: z.ZodBoolean;
        reply: z.ZodBoolean;
        stepUp: z.ZodArray<z.ZodEnum<{
            admin: "admin";
            plan_approval: "plan_approval";
        }>>;
    }, z.core.$strict>;
    limits: z.ZodObject<{
        writesPerHour: z.ZodNumber;
        startsPerPersonHour: z.ZodNumber;
    }, z.core.$strict>;
    ui: z.ZodObject<{
        docsPath: z.ZodString;
        custom: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type SourceManifest = z.infer<typeof SourceManifestSchema>;
