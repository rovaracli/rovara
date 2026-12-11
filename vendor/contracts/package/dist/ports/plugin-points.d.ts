import { z } from "zod";
import type { ChannelCapabilities, ChannelCommand, ChannelDecision, ChannelEvent, StepUpKind } from "../channel-adapter.js";
import type { InboundMessage } from "../conversation.js";
import type { CodeHost } from "../plugins/code-host.js";
import type { Tracker } from "../plugins/tracker.js";
import type { DocumentStore } from "./document-store.js";
import type { JsonObject } from "./json.js";
import type { ModelKeyStore } from "./model-keys.js";
import { type ModelProviderAdapter } from "./model-provider.js";
import type { ImageRegistry } from "./image-registry.js";
import type { ObjectStorage } from "./object-storage.js";
import type { OutboundEventsAdapter } from "./outbound-events.js";
import type { SecretStore } from "./secrets.js";
import type { CloudAccount } from "./cloud-account.js";
import type { MonitoringAdapter } from "./monitoring.js";
import type { CheckRunnerAdapter } from "./plugin-adapters.js";
import type { Admission, Approvers, IdentityProvider, Metering } from "./policy.js";
import type { AuditSink } from "./audit-sink.js";
import type { BuildSystem } from "./build-system.js";
import type { CompanyInstructionsSource } from "./company-instructions.js";
import type { LearningAdapter } from "./learning.js";
import type { QueueService } from "./queue.js";
import type { Scheduler } from "./scheduler.js";
import type { RealtimePublisher } from "./realtime.js";
import type { EmailSender } from "./email.js";
import type { TeamRecordSource } from "./record-source.js";
import type { WorkerMachines } from "./worker-machines.js";
import type { EvalReservationAdapter } from "./eval-health.js";
/** Every place an adapter can plug in. A new point is an interface change: the owner decides it (decision 63). */
export declare const PLUGIN_POINTS: readonly ["code-host", "tracker", "check-runner", "channel", "worker-machines", "storage", "queue", "monitoring", "learning", "team-record-source", "identity", "build-system", "admission", "audit-sink", "approvers", "metering", "model-keys", "object-storage", "company-instructions", "outbound-events", "model-provider", "secrets", "cloud-account", "image-registry", "scheduler", "realtime", "email", "eval-reservation"];
export declare const PluginPointSchema: z.ZodEnum<{
    identity: "identity";
    email: "email";
    scheduler: "scheduler";
    secrets: "secrets";
    queue: "queue";
    tracker: "tracker";
    channel: "channel";
    monitoring: "monitoring";
    storage: "storage";
    learning: "learning";
    admission: "admission";
    approvers: "approvers";
    "code-host": "code-host";
    "check-runner": "check-runner";
    "worker-machines": "worker-machines";
    "team-record-source": "team-record-source";
    "build-system": "build-system";
    "audit-sink": "audit-sink";
    metering: "metering";
    "model-keys": "model-keys";
    "object-storage": "object-storage";
    "company-instructions": "company-instructions";
    "outbound-events": "outbound-events";
    "model-provider": "model-provider";
    "cloud-account": "cloud-account";
    "image-registry": "image-registry";
    realtime: "realtime";
    "eval-reservation": "eval-reservation";
}>;
export type PluginPoint = z.infer<typeof PluginPointSchema>;
/**
 * Whether a point holds one adapter (the store, the queue, a policy seam) or many by name (every code host, every channel). A
 * point that holds one has Code's default until the config names another.
 */
export declare const PLUGIN_POINT_CARDINALITY: Readonly<Record<PluginPoint, "one" | "many">>;
/**
 * What a plug-in is called: lower-case words and digits with hyphens, the same shape as an adapter's kind. This IS the plug-in contracts' `PluginKindSchema` (lane L1 keeps
 * one definition and this name for new code); it accepts a one-letter name where W0's first draft asked for two.
 */
export declare const PluginNameSchema: z.ZodString;
/**
 * Where an in-process channel adapter hands what it heard. The adapter is trusted by the config that named it (no signature), but
 * not for who is speaking: the sink applies the same checks as the channel API does for a signed adapter (the space is bound to one
 * of the adapter's projects, the actor is linked to a developer, a decision matches its request, revision and digest, and a stepped-up
 * kind is refused). An in-process adapter gets no shortcut around them.
 */
export interface ChannelInboundSink {
    message(message: InboundMessage): Promise<void>;
    decision(decision: ChannelDecision): Promise<void>;
}
/**
 * A channel adapter as the registry holds it. The capabilities are Pratik's (`ChannelCapabilities`), and the events are his
 * `ChannelEvent`s, so a webhook adapter registered over HTTP and an in-process one look the same to the core.
 */
export interface ChannelAdapter {
    readonly capabilities: ChannelCapabilities;
    /** The projects the adapter serves (Pratik's `ChannelAdapterRecord.projects`). */
    readonly projects: readonly string[];
    /** Decision kinds that must be made on the task page, not through this adapter (`ChannelAdapterRecord.stepUp`). */
    readonly stepUp: readonly StepUpKind[];
    /**
     * Optional. The thread id this adapter reads as "no thread": a message to a space itself, at its top, not a reply in one. A notice to a person's own space (a direct message) has no thread to name, and a conversation
     * reference always carries one; an adapter whose tool has threads names here the id that stands for none. Absent: the adapter has no such id, and a notice to it names a real thread.
     */
    readonly noThread?: string;
    /**
     * Rovara to the channel. At least once: `event.id` is stable across retries, so an adapter drops a repeat. An adapter that learns where a plain `message` landed (Slack: the message's time) may answer it, so a card can be edited
     * in place later (UX lane I: a plan card a newer plan replaces); every other answer, and an adapter that cannot say, is nothing.
     */
    deliver(event: ChannelEvent): Promise<void | {
        messageId?: string;
    }>;
    /** In-process adapters begin listening here. Webhook adapters need no listener: they post to the channel API. */
    start?(sink: ChannelInboundSink): Promise<{
        stop(): Promise<void>;
    }>;
    /**
     * Optional. Spec 062 FR-072 in process: a command the core sends and waits for (post a message and learn its id, the directory, documents). It is the in-process form of a webhook adapter's `commandsUrl`, and answers
     * the same `ChannelCommandAnswer` (`{ ok: true, result }` or `{ ok: false, error }`). The core sends a kind only when the adapter declares its capability (`COMMAND_CAPABILITY`), and only through
     * `core/channel/commands.ts`, which keeps every command and every answer inside the asking company.
     */
    command?(command: ChannelCommand): Promise<unknown>;
}
/**
 * The thing an adapter of a point that has no port yet must be. Every point has a port now (lane K1 defined the last ones); a lane that adds a new point
 * without its interface types it with this until the interface is agreed.
 */
export interface UnspecifiedAdapter {
    readonly kind?: string;
}
/** The adapter type for each point. A lane that adds a port edits its own line here. */
export interface PluginPointTypes {
    "code-host": CodeHost;
    tracker: Tracker;
    "check-runner": CheckRunnerAdapter;
    channel: ChannelAdapter;
    "worker-machines": WorkerMachines;
    storage: DocumentStore;
    queue: QueueService;
    monitoring: MonitoringAdapter;
    learning: LearningAdapter;
    "team-record-source": TeamRecordSource;
    identity: IdentityProvider;
    "build-system": BuildSystem;
    admission: Admission;
    "audit-sink": AuditSink;
    approvers: Approvers;
    metering: Metering;
    "model-keys": ModelKeyStore;
    "object-storage": ObjectStorage;
    "company-instructions": CompanyInstructionsSource;
    "outbound-events": OutboundEventsAdapter;
    "model-provider": ModelProviderAdapter;
    secrets: SecretStore;
    "cloud-account": CloudAccount;
    "image-registry": ImageRegistry;
    scheduler: Scheduler;
    realtime: RealtimePublisher;
    email: EmailSender;
    "eval-reservation": EvalReservationAdapter;
}
export type AdapterOf<P extends PluginPoint> = PluginPointTypes[P];
export interface AdapterRegistration {
    /** Set for Code's built-in defaults: a configured adapter replaces a default without a conflict. */
    isDefault?: boolean;
}
/** What an adapter's `create` may do with the registry: look, not change. */
export type RegistryView = Pick<AdapterRegistry, "get" | "require" | "names">;
export interface AdapterRegistry {
    /** Adds an adapter. Throws when the name is taken, or when a `one` point already holds an adapter that is not a default. */
    register<P extends PluginPoint>(point: P, name: string, adapter: AdapterOf<P>, registration?: AdapterRegistration): void;
    /**
     * Removes an adapter (a channel adapter an administrator deleted). Returns whether there was one. Only the `channel` point may be
     * changed once the registry is sealed.
     */
    unregister(point: PluginPoint, name: string): boolean;
    get<P extends PluginPoint>(point: P, name: string): AdapterOf<P> | undefined;
    /**
     * The adapter by name; with no name, the only adapter of the point. Throws a `PluginRegistryError` (`not_registered`, or
     * `ambiguous` when several are registered and no name was given).
     */
    require<P extends PluginPoint>(point: P, name?: string): AdapterOf<P>;
    names(point: PluginPoint): string[];
    /**
     * Ends set-up. Afterwards `register` and `unregister` work only on the `channel` point (administrators add and remove channel
     * adapters while the process runs); a plug-in can no longer replace the approvers, the identity or the admission rule.
     */
    seal(): void;
}
export type PluginRegistryErrorCode = "not_registered" | "ambiguous" | "already_registered" | "bad_config" | "bad_module" | "create_failed";
export declare class PluginRegistryError extends Error {
    readonly code: PluginRegistryErrorCode;
    constructor(code: PluginRegistryErrorCode, message: string);
}
/** What an adapter's module hands the registry. The module exports it as `plugin` (or as its default export). */
export interface PluginModule<P extends PluginPoint = PluginPoint> {
    readonly point: P;
    readonly name: string;
    /** Builds the adapter. It validates its own `settings`, and reaches other adapters (a queue needs the store) through `context.registry`. */
    create(context: PluginContext): AdapterOf<P> | Promise<AdapterOf<P>>;
}
export interface PluginContext {
    /** The company Code runs as. Cloud serves many companies, so an adapter takes the company from each call, not from here. */
    defaultCompanyId: string;
    /** This adapter's block of the config file. Never holds a secret in clear: name where to read it (a file, an environment variable: a `SecretRef`), and read it through the `secrets` point. */
    settings: JsonObject;
    registry: RegistryView;
    now: () => Date;
    /** Port lane P6: the folder the install keeps its own files in (Code: the state folder, `~/.rovara` by default). A plug-in that keeps a file puts its default there, not in the home folder. Absent for an install with no such folder (Cloud). */
    stateDirectory?: string;
}
export declare const PLUGIN_CONFIG_VERSION = 1;
/**
 * Where a module comes from: a package name (`@rovara/plugin-github`) or a path that starts with `./` and stays inside the config
 * file's folder (the loader resolves it and checks the real path). Never a URL, an absolute path, `..`, a hidden folder or a Node
 * built-in. The config file is owner-controlled: it must never be read from repository content an agent works on, because naming a
 * module runs its code in the broker.
 */
export declare function isAllowedModuleSpecifier(value: string): boolean;
export declare const PluginModuleSpecifierSchema: z.ZodString;
/**
 * FIX-0518 (laptop only, owner-set): what one project's task sandbox may do beyond the install-wide rules. `sandboxModelHosts: "allow"` lets that project's sandboxes reach the model hosts (api.openai.com, api.anthropic.com, ...); absent or "deny" blocks
 * them, which is the default. Read only from the owner's own config file: a project, a repository or an agent cannot set it.
 */
export declare const LocalProjectSettingsSchema: z.ZodObject<{
    sandboxModelHosts: z.ZodOptional<z.ZodEnum<{
        allow: "allow";
        deny: "deny";
    }>>;
    browserEvidence: z.ZodOptional<z.ZodObject<{
        repository: z.ZodOptional<z.ZodString>;
        mask: z.ZodOptional<z.ZodArray<z.ZodString>>;
        signIn: z.ZodOptional<z.ZodObject<{
            path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
            usernameSelector: z.ZodString;
            passwordSelector: z.ZodString;
            submitSelector: z.ZodString;
            successPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
            successSelector: z.ZodOptional<z.ZodString>;
            credentialRef: z.ZodString;
        }, z.core.$strict>>;
        video: z.ZodOptional<z.ZodObject<{
            fixtureDataOnly: z.ZodLiteral<true>;
        }, z.core.$strict>>;
        startCommand: z.ZodString;
        port: z.ZodNumber;
        readyPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
        framework: z.ZodOptional<z.ZodEnum<{
            nextjs: "nextjs";
        }>>;
        routes: z.ZodArray<z.ZodObject<{
            path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
            files: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type LocalProjectSettings = z.infer<typeof LocalProjectSettingsSchema>;
export declare const LOCAL_PROJECT_SETTINGS_MAX = 200;
export declare const PluginConfigEntrySchema: z.ZodObject<{
    point: z.ZodEnum<{
        identity: "identity";
        email: "email";
        scheduler: "scheduler";
        secrets: "secrets";
        queue: "queue";
        tracker: "tracker";
        channel: "channel";
        monitoring: "monitoring";
        storage: "storage";
        learning: "learning";
        admission: "admission";
        approvers: "approvers";
        "code-host": "code-host";
        "check-runner": "check-runner";
        "worker-machines": "worker-machines";
        "team-record-source": "team-record-source";
        "build-system": "build-system";
        "audit-sink": "audit-sink";
        metering: "metering";
        "model-keys": "model-keys";
        "object-storage": "object-storage";
        "company-instructions": "company-instructions";
        "outbound-events": "outbound-events";
        "model-provider": "model-provider";
        "cloud-account": "cloud-account";
        "image-registry": "image-registry";
        realtime: "realtime";
        "eval-reservation": "eval-reservation";
    }>;
    name: z.ZodString;
    module: z.ZodString;
    enabled: z.ZodDefault<z.ZodBoolean>;
    settings: z.ZodDefault<z.ZodType<JsonObject, unknown, z.core.$ZodTypeInternals<JsonObject, unknown>>>;
}, z.core.$strict>;
export type PluginConfigEntry = z.infer<typeof PluginConfigEntrySchema>;
/** The config file's content. Entries are created in order, so list a queue's store before the queue. */
export declare const PluginConfigSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    companyId: z.ZodOptional<z.ZodString>;
    allowBroadTokenForWorker: z.ZodOptional<z.ZodBoolean>;
    linkedAccounts: z.ZodOptional<z.ZodArray<z.ZodObject<{
        provider: z.ZodString;
        tenant: z.ZodUnion<readonly [z.ZodLiteral<"">, z.ZodString]>;
        accountId: z.ZodString;
    }, z.core.$strict>>>;
    model: z.ZodOptional<z.ZodObject<{
        provider: z.ZodString;
        api: z.ZodOptional<z.ZodEnum<{
            "anthropic-messages": "anthropic-messages";
            "openai-responses": "openai-responses";
            "openai-completions": "openai-completions";
        }>>;
        id: z.ZodString;
    }, z.core.$strict>>;
    policyHook: z.ZodOptional<z.ZodObject<{
        address: z.ZodString;
        keys: z.ZodArray<z.ZodObject<{
            kty: z.ZodLiteral<"RSA">;
            n: z.ZodString;
            e: z.ZodString;
            kid: z.ZodString;
            alg: z.ZodLiteral<"RS256">;
            use: z.ZodOptional<z.ZodLiteral<"sig">>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    projectSettings: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodObject<{
        sandboxModelHosts: z.ZodOptional<z.ZodEnum<{
            allow: "allow";
            deny: "deny";
        }>>;
        browserEvidence: z.ZodOptional<z.ZodObject<{
            repository: z.ZodOptional<z.ZodString>;
            mask: z.ZodOptional<z.ZodArray<z.ZodString>>;
            signIn: z.ZodOptional<z.ZodObject<{
                path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                usernameSelector: z.ZodString;
                passwordSelector: z.ZodString;
                submitSelector: z.ZodString;
                successPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
                successSelector: z.ZodOptional<z.ZodString>;
                credentialRef: z.ZodString;
            }, z.core.$strict>>;
            video: z.ZodOptional<z.ZodObject<{
                fixtureDataOnly: z.ZodLiteral<true>;
            }, z.core.$strict>>;
            startCommand: z.ZodString;
            port: z.ZodNumber;
            readyPath: z.ZodOptional<z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>>;
            framework: z.ZodOptional<z.ZodEnum<{
                nextjs: "nextjs";
            }>>;
            routes: z.ZodArray<z.ZodObject<{
                path: z.ZodString & z.ZodType<string, string, z.core.$ZodTypeInternals<string, string>>;
                files: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
    plugins: z.ZodArray<z.ZodObject<{
        point: z.ZodEnum<{
            identity: "identity";
            email: "email";
            scheduler: "scheduler";
            secrets: "secrets";
            queue: "queue";
            tracker: "tracker";
            channel: "channel";
            monitoring: "monitoring";
            storage: "storage";
            learning: "learning";
            admission: "admission";
            approvers: "approvers";
            "code-host": "code-host";
            "check-runner": "check-runner";
            "worker-machines": "worker-machines";
            "team-record-source": "team-record-source";
            "build-system": "build-system";
            "audit-sink": "audit-sink";
            metering: "metering";
            "model-keys": "model-keys";
            "object-storage": "object-storage";
            "company-instructions": "company-instructions";
            "outbound-events": "outbound-events";
            "model-provider": "model-provider";
            "cloud-account": "cloud-account";
            "image-registry": "image-registry";
            realtime: "realtime";
            "eval-reservation": "eval-reservation";
        }>;
        name: z.ZodString;
        module: z.ZodString;
        enabled: z.ZodDefault<z.ZodBoolean>;
        settings: z.ZodDefault<z.ZodType<JsonObject, unknown, z.core.$ZodTypeInternals<JsonObject, unknown>>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PluginConfig = z.infer<typeof PluginConfigSchema>;
