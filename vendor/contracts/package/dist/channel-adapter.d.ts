import { z } from "zod";
import { ActorRefSchema, type ActorRef, type ConversationRef } from "./conversation.js";
import { type OrgId, type OrgKey } from "./company-scope.js";
/**
 * Spec 062 Phase 3: the channel adapter protocol. An administrator registers an adapter; the adapter signs what it
 * posts to Rovara and Rovara signs what it sends back, both with Standard Webhooks (https://www.standardwebhooks.com).
 */
/**
 * An adapter's channel: any channel ID, `slack` included (owner decision 58: a chat tool is an ordinary adapter, and the id of the chat tool Rovara shipped first is not special). An in-process adapter of
 * any id is named by the plug-in config; the hosted product's own path for that tool is a separate matter (`RegisteredChannelIdSchema`).
 */
export declare const AdapterChannelIdSchema: z.ZodString;
/**
 * The channel of an adapter REGISTERED OVER HTTP (a webhook adapter, `ChannelAdapterRecord`): any ID except `slack`. The hosted product still serves that chat tool on its own built-in path, whose rows and
 * workspace owner keys a registered webhook adapter must not be able to pose as; until the hosted product moves onto the in-process adapter, a registration cannot take the id.
 */
export declare const RegisteredChannelIdSchema: z.ZodString;
/** FR-023: what the adapter's surface can show. The core never sends a part it cannot. */
export declare const ChannelCapabilitiesSchema: z.ZodObject<{
    threads: z.ZodBoolean;
    buttons: z.ZodNumber;
    edits: z.ZodBoolean;
    maxTextLength: z.ZodNumber;
    proactive: z.ZodBoolean;
    ephemeral: z.ZodOptional<z.ZodBoolean>;
    direct: z.ZodOptional<z.ZodBoolean>;
    forms: z.ZodOptional<z.ZodBoolean>;
    documents: z.ZodOptional<z.ZodBoolean>;
    directory: z.ZodOptional<z.ZodBoolean>;
    startConversations: z.ZodOptional<z.ZodBoolean>;
    history: z.ZodOptional<z.ZodBoolean>;
    taskActions: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type ChannelCapabilities = z.infer<typeof ChannelCapabilitiesSchema>;
/** FR-032: decision kinds that must be made by a signed-in developer on the task page, not through the adapter. */
export declare const StepUpKindSchema: z.ZodEnum<{
    admin: "admin";
    plan_approval: "plan_approval";
}>;
export type StepUpKind = z.infer<typeof StepUpKindSchema>;
export declare const DEFAULT_STEP_UP: readonly StepUpKind[];
/** FR-020: what an administrator sends to register or replace an adapter. The channel is in the path. */
export declare const ChannelAdapterRegistrationSchema: z.ZodObject<{
    callbackUrl: z.ZodString;
    commandsUrl: z.ZodOptional<z.ZodString>;
    capabilities: z.ZodObject<{
        threads: z.ZodBoolean;
        buttons: z.ZodNumber;
        edits: z.ZodBoolean;
        maxTextLength: z.ZodNumber;
        proactive: z.ZodBoolean;
        ephemeral: z.ZodOptional<z.ZodBoolean>;
        direct: z.ZodOptional<z.ZodBoolean>;
        forms: z.ZodOptional<z.ZodBoolean>;
        documents: z.ZodOptional<z.ZodBoolean>;
        directory: z.ZodOptional<z.ZodBoolean>;
        startConversations: z.ZodOptional<z.ZodBoolean>;
        history: z.ZodOptional<z.ZodBoolean>;
        taskActions: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>;
    projects: z.ZodArray<z.ZodString>;
    stepUp: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        admin: "admin";
        plan_approval: "plan_approval";
    }>>>;
}, z.core.$strict>;
export type ChannelAdapterRegistration = z.infer<typeof ChannelAdapterRegistrationSchema>;
/** A registered adapter as the state table stores it. The signing secret is in Secrets Manager under `secretName`. */
export declare const ChannelAdapterRecordSchema: z.ZodObject<{
    channel: z.ZodString;
    callbackUrl: z.ZodString;
    commandsUrl: z.ZodOptional<z.ZodString>;
    capabilities: z.ZodObject<{
        threads: z.ZodBoolean;
        buttons: z.ZodNumber;
        edits: z.ZodBoolean;
        maxTextLength: z.ZodNumber;
        proactive: z.ZodBoolean;
        ephemeral: z.ZodOptional<z.ZodBoolean>;
        direct: z.ZodOptional<z.ZodBoolean>;
        forms: z.ZodOptional<z.ZodBoolean>;
        documents: z.ZodOptional<z.ZodBoolean>;
        directory: z.ZodOptional<z.ZodBoolean>;
        startConversations: z.ZodOptional<z.ZodBoolean>;
        history: z.ZodOptional<z.ZodBoolean>;
        taskActions: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>;
    projects: z.ZodArray<z.ZodString>;
    stepUp: z.ZodArray<z.ZodEnum<{
        admin: "admin";
        plan_approval: "plan_approval";
    }>>;
    secretName: z.ZodString;
    createdAt: z.ZodString;
    updatedAt: z.ZodString;
    updatedBy: z.ZodString;
    builtIn: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type ChannelAdapterRecord = z.infer<typeof ChannelAdapterRecordSchema>;
/**
 * FR-073: what the built-in adapter can show and do: threads, buttons, edits, private and direct messages, documents
 * and the directory (Phase 7c), and one read of a thread's replies (`history`, Lead 4's lessons source).
 */
export declare const BUILT_IN_ADAPTER_CAPABILITIES: ChannelCapabilities;
/** FR-073: the built-in adapter's record, made from the deployment's settings rather than read from the registry. */
export declare function builtInAdapterRecord(input: {
    channel: string;
    callbackUrl: string;
    commandsUrl?: string | undefined;
    secretName: string;
    deployedAt?: string;
}): ChannelAdapterRecord;
export declare const CHANNEL_ADAPTERS_PK = "CHANNEL_ADAPTERS";
export declare function channelAdapterKey(channel: string): {
    pk: string;
    sk: string;
};
/** The adapter's signing secret's name, under this deployment's secret prefix (for example `agentx/prod/`). */
export declare function channelAdapterSecretName(prefix: string, channel: string): string;
/** What an adapter sees once, at registration: the record and the secret it signs with. */
export interface ChannelAdapterRegistered {
    adapter: ChannelAdapterRecord;
    signingSecret: string;
}
/** Workflow decisions an adapter can post (the same set the task page and Slack buttons use). */
export declare const ChannelDecisionValueSchema: z.ZodEnum<{
    REQUEST_CHANGES: "REQUEST_CHANGES";
    APPROVE: "APPROVE";
    REJECT: "REJECT";
    SKIP: "SKIP";
}>;
/**
 * FR-021: a person's answer to an `approval_request` event. `requestId`, `expectedRevision` and `artifactDigest` are
 * echoed from that event, so the decision applies only to the exact revision the person saw.
 */
export declare const ChannelDecisionSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    channel: z.ZodString;
    eventId: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    actor: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
    artifactDigest: z.ZodString;
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        APPROVE: "APPROVE";
        REJECT: "REJECT";
        SKIP: "SKIP";
    }>;
    reason: z.ZodString;
    receivedAt: z.ZodString;
}, z.core.$strict>;
export type ChannelDecision = z.infer<typeof ChannelDecisionSchema>;
/**
 * FR-071: a person's press of a button or select, or a form's submission, on a message Rovara sent. `messageKey` names
 * that message when it had one. A direct message's action has no conversation.
 */
export declare const ChannelActionSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    channel: z.ZodString;
    eventId: z.ZodString;
    conversation: z.ZodOptional<z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>>;
    actor: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    actionId: z.ZodString;
    value: z.ZodString;
    form: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    messageKey: z.ZodOptional<z.ZodString>;
    messageId: z.ZodOptional<z.ZodString>;
    messageText: z.ZodOptional<z.ZodString>;
    formSubmission: z.ZodOptional<z.ZodObject<{
        form: z.ZodObject<{
            formId: z.ZodOptional<z.ZodString>;
            title: z.ZodString;
            submitLabel: z.ZodOptional<z.ZodString>;
            closeLabel: z.ZodOptional<z.ZodString>;
            state: z.ZodOptional<z.ZodString>;
            parts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"section">;
                id: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
                literal: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"context">;
                id: z.ZodOptional<z.ZodString>;
                text: z.ZodString;
                literal: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"divider">;
                id: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"field">;
                id: z.ZodString;
                inputId: z.ZodString;
                kind: z.ZodEnum<{
                    text: "text";
                    person: "person";
                    select: "select";
                    multiline: "multiline";
                    multiselect: "multiselect";
                    checkboxes: "checkboxes";
                    radio: "radio";
                }>;
                label: z.ZodString;
                optional: z.ZodOptional<z.ZodBoolean>;
                hint: z.ZodOptional<z.ZodString>;
                placeholder: z.ZodOptional<z.ZodString>;
                initial: z.ZodOptional<z.ZodString>;
                initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
                maxLength: z.ZodOptional<z.ZodNumber>;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    markup: z.ZodOptional<z.ZodBoolean>;
                    value: z.ZodString;
                    description: z.ZodOptional<z.ZodString>;
                    descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>>>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>;
        handle: z.ZodOptional<z.ZodString>;
        values: z.ZodRecord<z.ZodString, z.ZodRecord<z.ZodString, z.ZodObject<{
            kind: z.ZodEnum<{
                text: "text";
                person: "person";
                select: "select";
                multiline: "multiline";
                multiselect: "multiselect";
                checkboxes: "checkboxes";
                radio: "radio";
            }>;
            value: z.ZodOptional<z.ZodString>;
            values: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    receivedAt: z.ZodString;
}, z.core.$strict>;
export type ChannelAction = z.infer<typeof ChannelActionSchema>;
/**
 * Phase 7c2: what the core's router decided before queueing a message. `suggest`: a plain new request, to be routed
 * to an answer or a suggested task. `task_question`: a mention saved as a task's note, answered if it is a question.
 */
export declare const QueuedRoutingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"suggest">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"task_question">;
    taskId: z.ZodString;
    noteId: z.ZodString;
    chat: z.ZodBoolean;
}, z.core.$strict>], "kind">;
export type QueuedRouting = z.infer<typeof QueuedRoutingSchema>;
export declare const ChannelQueueItemSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"action">;
    action: z.ZodObject<{
        version: z.ZodLiteral<1>;
        channel: z.ZodString;
        eventId: z.ZodString;
        conversation: z.ZodOptional<z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            space: z.ZodString;
            thread: z.ZodString;
        }, z.core.$strict>>;
        actor: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            userId: z.ZodString;
        }, z.core.$strict>;
        actionId: z.ZodString;
        value: z.ZodString;
        form: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
        messageKey: z.ZodOptional<z.ZodString>;
        messageId: z.ZodOptional<z.ZodString>;
        messageText: z.ZodOptional<z.ZodString>;
        formSubmission: z.ZodOptional<z.ZodObject<{
            form: z.ZodObject<{
                formId: z.ZodOptional<z.ZodString>;
                title: z.ZodString;
                submitLabel: z.ZodOptional<z.ZodString>;
                closeLabel: z.ZodOptional<z.ZodString>;
                state: z.ZodOptional<z.ZodString>;
                parts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                    type: z.ZodLiteral<"section">;
                    id: z.ZodOptional<z.ZodString>;
                    text: z.ZodString;
                    literal: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"context">;
                    id: z.ZodOptional<z.ZodString>;
                    text: z.ZodString;
                    literal: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"divider">;
                    id: z.ZodOptional<z.ZodString>;
                }, z.core.$strict>, z.ZodObject<{
                    type: z.ZodLiteral<"field">;
                    id: z.ZodString;
                    inputId: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        person: "person";
                        select: "select";
                        multiline: "multiline";
                        multiselect: "multiselect";
                        checkboxes: "checkboxes";
                        radio: "radio";
                    }>;
                    label: z.ZodString;
                    optional: z.ZodOptional<z.ZodBoolean>;
                    hint: z.ZodOptional<z.ZodString>;
                    placeholder: z.ZodOptional<z.ZodString>;
                    initial: z.ZodOptional<z.ZodString>;
                    initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        markup: z.ZodOptional<z.ZodBoolean>;
                        value: z.ZodString;
                        description: z.ZodOptional<z.ZodString>;
                        descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
                    }, z.core.$strict>>>;
                }, z.core.$strict>], "type">>;
            }, z.core.$strict>;
            handle: z.ZodOptional<z.ZodString>;
            values: z.ZodRecord<z.ZodString, z.ZodRecord<z.ZodString, z.ZodObject<{
                kind: z.ZodEnum<{
                    text: "text";
                    person: "person";
                    select: "select";
                    multiline: "multiline";
                    multiselect: "multiselect";
                    checkboxes: "checkboxes";
                    radio: "radio";
                }>;
                value: z.ZodOptional<z.ZodString>;
                values: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
        receivedAt: z.ZodString;
    }, z.core.$strict>;
    projectName: z.ZodOptional<z.ZodString>;
    developerId: z.ZodOptional<z.ZodString>;
    stepUp: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        admin: "admin";
        plan_approval: "plan_approval";
    }>>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"message">;
    message: z.ZodObject<{
        version: z.ZodLiteral<2>;
        channel: z.ZodString;
        eventId: z.ZodString;
        conversation: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            space: z.ZodString;
            thread: z.ZodString;
        }, z.core.$strict>;
        actor: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            userId: z.ZodString;
        }, z.core.$strict>;
        text: z.ZodString;
        receivedAt: z.ZodString;
        addressed: z.ZodOptional<z.ZodBoolean>;
        messageId: z.ZodOptional<z.ZodString>;
        viaApp: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
    projectName: z.ZodString;
    developerId: z.ZodOptional<z.ZodString>;
    stepUp: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        admin: "admin";
        plan_approval: "plan_approval";
    }>>>;
    queuedBehind: z.ZodOptional<z.ZodNumber>;
    routing: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"suggest">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"task_question">;
        taskId: z.ZodString;
        noteId: z.ZodString;
        chat: z.ZodBoolean;
    }, z.core.$strict>], "kind">>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"decision">;
    decision: z.ZodObject<{
        version: z.ZodLiteral<1>;
        channel: z.ZodString;
        eventId: z.ZodString;
        conversation: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            space: z.ZodString;
            thread: z.ZodString;
        }, z.core.$strict>;
        actor: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            userId: z.ZodString;
        }, z.core.$strict>;
        requestId: z.ZodString;
        expectedRevision: z.ZodNumber;
        artifactDigest: z.ZodString;
        decision: z.ZodEnum<{
            REQUEST_CHANGES: "REQUEST_CHANGES";
            APPROVE: "APPROVE";
            REJECT: "REJECT";
            SKIP: "SKIP";
        }>;
        reason: z.ZodString;
        receivedAt: z.ZodString;
    }, z.core.$strict>;
    projectName: z.ZodString;
    developerId: z.ZodOptional<z.ZodString>;
    stepUp: z.ZodDefault<z.ZodArray<z.ZodEnum<{
        admin: "admin";
        plan_approval: "plan_approval";
    }>>>;
}, z.core.$strict>], "kind">;
export type ChannelQueueItem = z.infer<typeof ChannelQueueItemSchema>;
declare const ApprovalAction: z.ZodObject<{
    decision: z.ZodEnum<{
        REQUEST_CHANGES: "REQUEST_CHANGES";
        APPROVE: "APPROVE";
        REJECT: "REJECT";
        SKIP: "SKIP";
    }>;
    label: z.ZodString;
}, z.core.$strict>;
/** Names a message, so a later one with the same key replaces it where the adapter can edit. */
export declare const MessageKeySchema: z.ZodString;
/** An action's ID, which comes back with a press or a form (FR-071). */
export declare const ActionIdSchema: z.ZodString;
/** The button on a reply that followed tool calls; its value names the turn record (spec 014 FR-024). */
export declare const TURN_DETAILS_ACTION_ID = "turn.details";
export declare const FormFieldSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<{
        text: "text";
        select: "select";
        multiline: "multiline";
    }>;
    required: z.ZodDefault<z.ZodBoolean>;
    initial: z.ZodOptional<z.ZodString>;
    maxLength: z.ZodOptional<z.ZodNumber>;
    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        value: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type FormField = z.infer<typeof FormFieldSchema>;
/** What a person can do on a message. A form is opened by the adapter itself, and its submission comes back as one action. */
export declare const MessageActionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"button">;
    actionId: z.ZodString;
    value: z.ZodString;
    label: z.ZodString;
    style: z.ZodOptional<z.ZodEnum<{
        danger: "danger";
        primary: "primary";
    }>>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"link">;
    label: z.ZodString;
    url: z.ZodString;
    actionId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"select">;
    actionId: z.ZodString;
    placeholder: z.ZodString;
    options: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        value: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"form">;
    actionId: z.ZodString;
    value: z.ZodString;
    label: z.ZodString;
    form: z.ZodObject<{
        title: z.ZodString;
        submitLabel: z.ZodString;
        fields: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            kind: z.ZodEnum<{
                text: "text";
                select: "select";
                multiline: "multiline";
            }>;
            required: z.ZodDefault<z.ZodBoolean>;
            initial: z.ZodOptional<z.ZodString>;
            maxLength: z.ZodOptional<z.ZodNumber>;
            options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>], "type">;
export type MessageAction = z.infer<typeof MessageActionSchema>;
/**
 * A message's rich form, in order. When a message has parts they are all of it: its `text` is the plain form, which an
 * adapter shows where it cannot show parts, and the notification. An `actions` part places buttons among the parts.
 */
export declare const MessagePartSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"section">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"fields">;
    fields: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        value: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"context">;
    text: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"divider">;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"image">;
    url: z.ZodString;
    alt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"actions">;
    actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        type: z.ZodLiteral<"button">;
        actionId: z.ZodString;
        value: z.ZodString;
        label: z.ZodString;
        style: z.ZodOptional<z.ZodEnum<{
            danger: "danger";
            primary: "primary";
        }>>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"link">;
        label: z.ZodString;
        url: z.ZodString;
        actionId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"select">;
        actionId: z.ZodString;
        placeholder: z.ZodString;
        options: z.ZodArray<z.ZodObject<{
            label: z.ZodString;
            value: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"form">;
        actionId: z.ZodString;
        value: z.ZodString;
        label: z.ZodString;
        form: z.ZodObject<{
            title: z.ZodString;
            submitLabel: z.ZodString;
            fields: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                kind: z.ZodEnum<{
                    text: "text";
                    select: "select";
                    multiline: "multiline";
                }>;
                required: z.ZodDefault<z.ZodBoolean>;
                initial: z.ZodOptional<z.ZodString>;
                maxLength: z.ZodOptional<z.ZodNumber>;
                options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>>;
            }, z.core.$strict>>;
        }, z.core.$strict>;
    }, z.core.$strict>], "type">>;
}, z.core.$strict>], "type">;
export type MessagePart = z.infer<typeof MessagePartSchema>;
/** Who sees a message in its conversation: everyone (the default), or one person only (needs `ephemeral`). */
export declare const MessageAudienceSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"conversation">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"ephemeral">;
    actor: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>], "kind">;
export declare const ChannelCheckStatusSchema: z.ZodEnum<{
    unknown: "unknown";
    failed: "failed";
    passed: "passed";
    not_run: "not_run";
    timed_out: "timed_out";
}>;
declare const eventData: {
    readonly ack: z.ZodObject<{
        inReplyTo: z.ZodString;
    }, z.core.$strict>;
    /**
     * A message from Rovara in the conversation: a reply, a notice or a question it asks in prose. FR-070: it may carry
     * parts, actions, a key that a later message replaces, and an audience of one.
     */
    readonly message: z.ZodObject<{
        audience: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"conversation">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"ephemeral">;
            actor: z.ZodObject<{
                channel: z.ZodString;
                tenant: z.ZodString;
                userId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>], "kind">>;
        text: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"fields">;
            fields: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            url: z.ZodString;
            alt: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"actions">;
            actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"button">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                style: z.ZodOptional<z.ZodEnum<{
                    danger: "danger";
                    primary: "primary";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"link">;
                label: z.ZodString;
                url: z.ZodString;
                actionId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"select">;
                actionId: z.ZodString;
                placeholder: z.ZodString;
                options: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"form">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                form: z.ZodObject<{
                    title: z.ZodString;
                    submitLabel: z.ZodString;
                    fields: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        kind: z.ZodEnum<{
                            text: "text";
                            select: "select";
                            multiline: "multiline";
                        }>;
                        required: z.ZodDefault<z.ZodBoolean>;
                        initial: z.ZodOptional<z.ZodString>;
                        maxLength: z.ZodOptional<z.ZodNumber>;
                        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            label: z.ZodString;
                            value: z.ZodString;
                        }, z.core.$strict>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>], "type">>>;
        actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"button">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            style: z.ZodOptional<z.ZodEnum<{
                danger: "danger";
                primary: "primary";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"link">;
            label: z.ZodString;
            url: z.ZodString;
            actionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"select">;
            actionId: z.ZodString;
            placeholder: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"form">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            form: z.ZodObject<{
                title: z.ZodString;
                submitLabel: z.ZodString;
                fields: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        select: "select";
                        multiline: "multiline";
                    }>;
                    required: z.ZodDefault<z.ZodBoolean>;
                    initial: z.ZodOptional<z.ZodString>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>;
    /**
     * `onlyTo`: the id of the one account (of the conversation's tenant) that may see the text, for what must not be read by the others in the conversation (a one-use link code). An adapter that cannot show a message to one
     * person must not post it at all.
     */
    readonly progress: z.ZodObject<{
        text: z.ZodString;
        onlyTo: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    readonly question: z.ZodObject<{
        text: z.ZodString;
        choices: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    readonly approval_request: z.ZodObject<{
        text: z.ZodString;
        kind: z.ZodEnum<{
            other: "other";
            admin: "admin";
            plan_approval: "plan_approval";
        }>;
        requestId: z.ZodString;
        expectedRevision: z.ZodNumber;
        artifactDigest: z.ZodString;
        taskUrl: z.ZodOptional<z.ZodString>;
        actions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            decision: z.ZodEnum<{
                REQUEST_CHANGES: "REQUEST_CHANGES";
                APPROVE: "APPROVE";
                REJECT: "REJECT";
                SKIP: "SKIP";
            }>;
            label: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
    /** #438: `commits` names what the checks ran on (one per repository) and `checks` each check's result. */
    readonly check_report: z.ZodObject<{
        text: z.ZodString;
        status: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
        }>;
        taskId: z.ZodOptional<z.ZodString>;
        commits: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            sha: z.ZodString;
        }, z.core.$strict>>>;
        checks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            status: z.ZodEnum<{
                unknown: "unknown";
                failed: "failed";
                passed: "passed";
                not_run: "not_run";
                timed_out: "timed_out";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
    /** #438: the typed facts of a pull request a task opened or changed; `headSha` is the commit now at its head. */
    readonly pr: z.ZodObject<{
        url: z.ZodString;
        title: z.ZodString;
        taskId: z.ZodOptional<z.ZodString>;
        repository: z.ZodOptional<z.ZodString>;
        number: z.ZodOptional<z.ZodNumber>;
        headSha: z.ZodOptional<z.ZodString>;
        baseBranch: z.ZodOptional<z.ZodString>;
        draft: z.ZodOptional<z.ZodBoolean>;
        action: z.ZodOptional<z.ZodEnum<{
            updated: "updated";
            closed: "closed";
            opened: "opened";
            replaced: "replaced";
            reopened: "reopened";
        }>>;
        verdict: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    /**
     * The request finished; everything it said came before as `message` events. `text` is an optional closing line.
     * #438: `outcome` says how it ended, `taskId` names the last task it ran, and `code` says why it failed.
     */
    readonly done: z.ZodObject<{
        inReplyTo: z.ZodOptional<z.ZodString>;
        text: z.ZodOptional<z.ZodString>;
        outcome: z.ZodOptional<z.ZodEnum<{
            failed: "failed";
            cancelled: "cancelled";
            succeeded: "succeeded";
            no_change: "no_change";
        }>>;
        taskId: z.ZodOptional<z.ZodString>;
        code: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    readonly error: z.ZodObject<{
        code: z.ZodString;
        text: z.ZodString;
        taskId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    readonly link_required: z.ZodObject<{
        linkUrl: z.ZodString;
        expiresAt: z.ZodString;
        actor: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            userId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>;
};
export type ChannelEventType = keyof typeof eventData | "direct";
export declare const CHANNEL_EVENT_TYPES: ChannelEventType[];
export declare const ChannelEventSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    type: z.ZodLiteral<"ack">;
    data: z.ZodObject<{
        inReplyTo: z.ZodString;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"message">;
    data: z.ZodObject<{
        audience: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"conversation">;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"ephemeral">;
            actor: z.ZodObject<{
                channel: z.ZodString;
                tenant: z.ZodString;
                userId: z.ZodString;
            }, z.core.$strict>;
        }, z.core.$strict>], "kind">>;
        text: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"fields">;
            fields: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            url: z.ZodString;
            alt: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"actions">;
            actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"button">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                style: z.ZodOptional<z.ZodEnum<{
                    danger: "danger";
                    primary: "primary";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"link">;
                label: z.ZodString;
                url: z.ZodString;
                actionId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"select">;
                actionId: z.ZodString;
                placeholder: z.ZodString;
                options: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"form">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                form: z.ZodObject<{
                    title: z.ZodString;
                    submitLabel: z.ZodString;
                    fields: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        kind: z.ZodEnum<{
                            text: "text";
                            select: "select";
                            multiline: "multiline";
                        }>;
                        required: z.ZodDefault<z.ZodBoolean>;
                        initial: z.ZodOptional<z.ZodString>;
                        maxLength: z.ZodOptional<z.ZodNumber>;
                        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            label: z.ZodString;
                            value: z.ZodString;
                        }, z.core.$strict>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>], "type">>>;
        actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"button">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            style: z.ZodOptional<z.ZodEnum<{
                danger: "danger";
                primary: "primary";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"link">;
            label: z.ZodString;
            url: z.ZodString;
            actionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"select">;
            actionId: z.ZodString;
            placeholder: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"form">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            form: z.ZodObject<{
                title: z.ZodString;
                submitLabel: z.ZodString;
                fields: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        select: "select";
                        multiline: "multiline";
                    }>;
                    required: z.ZodDefault<z.ZodBoolean>;
                    initial: z.ZodOptional<z.ZodString>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"progress">;
    data: z.ZodObject<{
        text: z.ZodString;
        onlyTo: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"question">;
    data: z.ZodObject<{
        text: z.ZodString;
        choices: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"approval_request">;
    data: z.ZodObject<{
        text: z.ZodString;
        kind: z.ZodEnum<{
            other: "other";
            admin: "admin";
            plan_approval: "plan_approval";
        }>;
        requestId: z.ZodString;
        expectedRevision: z.ZodNumber;
        artifactDigest: z.ZodString;
        taskUrl: z.ZodOptional<z.ZodString>;
        actions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            decision: z.ZodEnum<{
                REQUEST_CHANGES: "REQUEST_CHANGES";
                APPROVE: "APPROVE";
                REJECT: "REJECT";
                SKIP: "SKIP";
            }>;
            label: z.ZodString;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"check_report">;
    data: z.ZodObject<{
        text: z.ZodString;
        status: z.ZodEnum<{
            unknown: "unknown";
            failed: "failed";
            passed: "passed";
        }>;
        taskId: z.ZodOptional<z.ZodString>;
        commits: z.ZodOptional<z.ZodArray<z.ZodObject<{
            repository: z.ZodString;
            sha: z.ZodString;
        }, z.core.$strict>>>;
        checks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            status: z.ZodEnum<{
                unknown: "unknown";
                failed: "failed";
                passed: "passed";
                not_run: "not_run";
                timed_out: "timed_out";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"pr">;
    data: z.ZodObject<{
        url: z.ZodString;
        title: z.ZodString;
        taskId: z.ZodOptional<z.ZodString>;
        repository: z.ZodOptional<z.ZodString>;
        number: z.ZodOptional<z.ZodNumber>;
        headSha: z.ZodOptional<z.ZodString>;
        baseBranch: z.ZodOptional<z.ZodString>;
        draft: z.ZodOptional<z.ZodBoolean>;
        action: z.ZodOptional<z.ZodEnum<{
            updated: "updated";
            closed: "closed";
            opened: "opened";
            replaced: "replaced";
            reopened: "reopened";
        }>>;
        verdict: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"done">;
    data: z.ZodObject<{
        inReplyTo: z.ZodOptional<z.ZodString>;
        text: z.ZodOptional<z.ZodString>;
        outcome: z.ZodOptional<z.ZodEnum<{
            failed: "failed";
            cancelled: "cancelled";
            succeeded: "succeeded";
            no_change: "no_change";
        }>>;
        taskId: z.ZodOptional<z.ZodString>;
        code: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"error">;
    data: z.ZodObject<{
        code: z.ZodString;
        text: z.ZodString;
        taskId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    type: z.ZodLiteral<"link_required">;
    data: z.ZodObject<{
        linkUrl: z.ZodString;
        expiresAt: z.ZodString;
        actor: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            userId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
    type: z.ZodLiteral<"direct">;
    to: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    data: z.ZodObject<{
        text: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"fields">;
            fields: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            url: z.ZodString;
            alt: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"actions">;
            actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"button">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                style: z.ZodOptional<z.ZodEnum<{
                    danger: "danger";
                    primary: "primary";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"link">;
                label: z.ZodString;
                url: z.ZodString;
                actionId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"select">;
                actionId: z.ZodString;
                placeholder: z.ZodString;
                options: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"form">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                form: z.ZodObject<{
                    title: z.ZodString;
                    submitLabel: z.ZodString;
                    fields: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        kind: z.ZodEnum<{
                            text: "text";
                            select: "select";
                            multiline: "multiline";
                        }>;
                        required: z.ZodDefault<z.ZodBoolean>;
                        initial: z.ZodOptional<z.ZodString>;
                        maxLength: z.ZodOptional<z.ZodNumber>;
                        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            label: z.ZodString;
                            value: z.ZodString;
                        }, z.core.$strict>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>], "type">>>;
        actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"button">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            style: z.ZodOptional<z.ZodEnum<{
                danger: "danger";
                primary: "primary";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"link">;
            label: z.ZodString;
            url: z.ZodString;
            actionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"select">;
            actionId: z.ZodString;
            placeholder: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"form">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            form: z.ZodObject<{
                title: z.ZodString;
                submitLabel: z.ZodString;
                fields: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        select: "select";
                        multiline: "multiline";
                    }>;
                    required: z.ZodDefault<z.ZodBoolean>;
                    initial: z.ZodOptional<z.ZodString>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>;
}, z.core.$strict>], "type">;
export type ChannelEvent = z.infer<typeof ChannelEventSchema>;
export declare function channelEventId(): string;
/**
 * The FIFO group an event is delivered in: one per conversation (or per person, for a direct message), so the
 * conversation's events reach its adapter in the order they were sent.
 */
export declare function channelEventGroupId(event: Pick<ChannelEvent, "channel" | "type"> & {
    conversation?: ConversationRef;
    to?: ActorRef;
}): string;
/** FR-023: an approval request shaped for the adapter. A stepped-up kind carries no actions; a buttonless adapter gets numbered replies in the text. */
export declare function shapeApprovalRequest(adapter: Pick<ChannelAdapterRecord, "capabilities" | "stepUp">, data: Omit<z.infer<typeof eventData.approval_request>, "actions">, actions: ReadonlyArray<z.infer<typeof ApprovalAction>>): z.infer<typeof eventData.approval_request>;
/** What a stepped-up approval request says in place of its actions: where to approve, or that it can't be approved here. */
export declare function steppedUpNote(taskUrl: string | undefined): string;
/** Whether an adapter may post a decision for a request of this kind (FR-032). */
export declare function adapterMayDecide(adapter: Pick<ChannelAdapterRecord, "stepUp">, kind: "plan_approval" | "admin" | "other"): boolean;
/** The command kinds, and the capability an adapter must declare to be sent each. */
export declare const COMMAND_CAPABILITY: {
    readonly start_conversation: "startConversations";
    readonly post_message: "proactive";
    readonly direct_message: "direct";
    readonly update_message: "edits";
    readonly update_form: "forms";
    readonly create_document: "documents";
    readonly delete_document: "documents";
    readonly space_members: "directory";
    readonly user: "directory";
    readonly user_by_email: "directory";
    readonly space: "directory";
    readonly spaces: "directory";
    readonly check: "directory";
    readonly thread_messages: "history";
};
export type ChannelCommandKind = keyof typeof COMMAND_CAPABILITY;
export declare const ChannelCommandSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"start_conversation">;
    tenant: z.ZodString;
    space: z.ZodString;
    message: z.ZodObject<{
        text: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"fields">;
            fields: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            url: z.ZodString;
            alt: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"actions">;
            actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"button">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                style: z.ZodOptional<z.ZodEnum<{
                    danger: "danger";
                    primary: "primary";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"link">;
                label: z.ZodString;
                url: z.ZodString;
                actionId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"select">;
                actionId: z.ZodString;
                placeholder: z.ZodString;
                options: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"form">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                form: z.ZodObject<{
                    title: z.ZodString;
                    submitLabel: z.ZodString;
                    fields: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        kind: z.ZodEnum<{
                            text: "text";
                            select: "select";
                            multiline: "multiline";
                        }>;
                        required: z.ZodDefault<z.ZodBoolean>;
                        initial: z.ZodOptional<z.ZodString>;
                        maxLength: z.ZodOptional<z.ZodNumber>;
                        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            label: z.ZodString;
                            value: z.ZodString;
                        }, z.core.$strict>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>], "type">>>;
        actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"button">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            style: z.ZodOptional<z.ZodEnum<{
                danger: "danger";
                primary: "primary";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"link">;
            label: z.ZodString;
            url: z.ZodString;
            actionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"select">;
            actionId: z.ZodString;
            placeholder: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"form">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            form: z.ZodObject<{
                title: z.ZodString;
                submitLabel: z.ZodString;
                fields: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        select: "select";
                        multiline: "multiline";
                    }>;
                    required: z.ZodDefault<z.ZodBoolean>;
                    initial: z.ZodOptional<z.ZodString>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"post_message">;
    tenant: z.ZodOptional<z.ZodString>;
    space: z.ZodString;
    thread: z.ZodOptional<z.ZodString>;
    message: z.ZodObject<{
        text: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"fields">;
            fields: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            url: z.ZodString;
            alt: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"actions">;
            actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"button">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                style: z.ZodOptional<z.ZodEnum<{
                    danger: "danger";
                    primary: "primary";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"link">;
                label: z.ZodString;
                url: z.ZodString;
                actionId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"select">;
                actionId: z.ZodString;
                placeholder: z.ZodString;
                options: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"form">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                form: z.ZodObject<{
                    title: z.ZodString;
                    submitLabel: z.ZodString;
                    fields: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        kind: z.ZodEnum<{
                            text: "text";
                            select: "select";
                            multiline: "multiline";
                        }>;
                        required: z.ZodDefault<z.ZodBoolean>;
                        initial: z.ZodOptional<z.ZodString>;
                        maxLength: z.ZodOptional<z.ZodNumber>;
                        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            label: z.ZodString;
                            value: z.ZodString;
                        }, z.core.$strict>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>], "type">>>;
        actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"button">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            style: z.ZodOptional<z.ZodEnum<{
                danger: "danger";
                primary: "primary";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"link">;
            label: z.ZodString;
            url: z.ZodString;
            actionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"select">;
            actionId: z.ZodString;
            placeholder: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"form">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            form: z.ZodObject<{
                title: z.ZodString;
                submitLabel: z.ZodString;
                fields: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        select: "select";
                        multiline: "multiline";
                    }>;
                    required: z.ZodDefault<z.ZodBoolean>;
                    initial: z.ZodOptional<z.ZodString>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>;
    audience: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"conversation">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"ephemeral">;
        actor: z.ZodObject<{
            channel: z.ZodString;
            tenant: z.ZodString;
            userId: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>], "kind">>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"direct_message">;
    to: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    message: z.ZodObject<{
        text: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"fields">;
            fields: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            url: z.ZodString;
            alt: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"actions">;
            actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"button">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                style: z.ZodOptional<z.ZodEnum<{
                    danger: "danger";
                    primary: "primary";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"link">;
                label: z.ZodString;
                url: z.ZodString;
                actionId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"select">;
                actionId: z.ZodString;
                placeholder: z.ZodString;
                options: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"form">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                form: z.ZodObject<{
                    title: z.ZodString;
                    submitLabel: z.ZodString;
                    fields: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        kind: z.ZodEnum<{
                            text: "text";
                            select: "select";
                            multiline: "multiline";
                        }>;
                        required: z.ZodDefault<z.ZodBoolean>;
                        initial: z.ZodOptional<z.ZodString>;
                        maxLength: z.ZodOptional<z.ZodNumber>;
                        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            label: z.ZodString;
                            value: z.ZodString;
                        }, z.core.$strict>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>], "type">>>;
        actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"button">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            style: z.ZodOptional<z.ZodEnum<{
                danger: "danger";
                primary: "primary";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"link">;
            label: z.ZodString;
            url: z.ZodString;
            actionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"select">;
            actionId: z.ZodString;
            placeholder: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"form">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            form: z.ZodObject<{
                title: z.ZodString;
                submitLabel: z.ZodString;
                fields: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        select: "select";
                        multiline: "multiline";
                    }>;
                    required: z.ZodDefault<z.ZodBoolean>;
                    initial: z.ZodOptional<z.ZodString>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"update_form">;
    tenant: z.ZodOptional<z.ZodString>;
    handle: z.ZodString;
    form: z.ZodObject<{
        formId: z.ZodOptional<z.ZodString>;
        title: z.ZodString;
        submitLabel: z.ZodOptional<z.ZodString>;
        closeLabel: z.ZodOptional<z.ZodString>;
        state: z.ZodOptional<z.ZodString>;
        parts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            id: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
            literal: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            id: z.ZodOptional<z.ZodString>;
            text: z.ZodString;
            literal: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
            id: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"field">;
            id: z.ZodString;
            inputId: z.ZodString;
            kind: z.ZodEnum<{
                text: "text";
                person: "person";
                select: "select";
                multiline: "multiline";
                multiselect: "multiselect";
                checkboxes: "checkboxes";
                radio: "radio";
            }>;
            label: z.ZodString;
            optional: z.ZodOptional<z.ZodBoolean>;
            hint: z.ZodOptional<z.ZodString>;
            placeholder: z.ZodOptional<z.ZodString>;
            initial: z.ZodOptional<z.ZodString>;
            initialValues: z.ZodOptional<z.ZodArray<z.ZodString>>;
            maxLength: z.ZodOptional<z.ZodNumber>;
            options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                markup: z.ZodOptional<z.ZodBoolean>;
                value: z.ZodString;
                description: z.ZodOptional<z.ZodString>;
                descriptionMarkup: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strict>>>;
        }, z.core.$strict>], "type">>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"update_message">;
    tenant: z.ZodOptional<z.ZodString>;
    space: z.ZodString;
    messageId: z.ZodString;
    message: z.ZodObject<{
        text: z.ZodString;
        key: z.ZodOptional<z.ZodString>;
        parts: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"section">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"fields">;
            fields: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"context">;
            text: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"divider">;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"image">;
            url: z.ZodString;
            alt: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"actions">;
            actions: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
                type: z.ZodLiteral<"button">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                style: z.ZodOptional<z.ZodEnum<{
                    danger: "danger";
                    primary: "primary";
                }>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"link">;
                label: z.ZodString;
                url: z.ZodString;
                actionId: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"select">;
                actionId: z.ZodString;
                placeholder: z.ZodString;
                options: z.ZodArray<z.ZodObject<{
                    label: z.ZodString;
                    value: z.ZodString;
                }, z.core.$strict>>;
            }, z.core.$strict>, z.ZodObject<{
                type: z.ZodLiteral<"form">;
                actionId: z.ZodString;
                value: z.ZodString;
                label: z.ZodString;
                form: z.ZodObject<{
                    title: z.ZodString;
                    submitLabel: z.ZodString;
                    fields: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
                        kind: z.ZodEnum<{
                            text: "text";
                            select: "select";
                            multiline: "multiline";
                        }>;
                        required: z.ZodDefault<z.ZodBoolean>;
                        initial: z.ZodOptional<z.ZodString>;
                        maxLength: z.ZodOptional<z.ZodNumber>;
                        options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                            label: z.ZodString;
                            value: z.ZodString;
                        }, z.core.$strict>>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>;
            }, z.core.$strict>], "type">>;
        }, z.core.$strict>], "type">>>;
        actions: z.ZodOptional<z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            type: z.ZodLiteral<"button">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            style: z.ZodOptional<z.ZodEnum<{
                danger: "danger";
                primary: "primary";
            }>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"link">;
            label: z.ZodString;
            url: z.ZodString;
            actionId: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"select">;
            actionId: z.ZodString;
            placeholder: z.ZodString;
            options: z.ZodArray<z.ZodObject<{
                label: z.ZodString;
                value: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            type: z.ZodLiteral<"form">;
            actionId: z.ZodString;
            value: z.ZodString;
            label: z.ZodString;
            form: z.ZodObject<{
                title: z.ZodString;
                submitLabel: z.ZodString;
                fields: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
                    kind: z.ZodEnum<{
                        text: "text";
                        select: "select";
                        multiline: "multiline";
                    }>;
                    required: z.ZodDefault<z.ZodBoolean>;
                    initial: z.ZodOptional<z.ZodString>;
                    maxLength: z.ZodOptional<z.ZodNumber>;
                    options: z.ZodOptional<z.ZodArray<z.ZodObject<{
                        label: z.ZodString;
                        value: z.ZodString;
                    }, z.core.$strict>>>;
                }, z.core.$strict>>;
            }, z.core.$strict>;
        }, z.core.$strict>], "type">>>;
    }, z.core.$strict>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"create_document">;
    tenant: z.ZodOptional<z.ZodString>;
    space: z.ZodString;
    title: z.ZodString;
    markdown: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"delete_document">;
    tenant: z.ZodOptional<z.ZodString>;
    documentId: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"space_members">;
    tenant: z.ZodOptional<z.ZodString>;
    space: z.ZodString;
    cursor: z.ZodOptional<z.ZodString>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"user">;
    tenant: z.ZodOptional<z.ZodString>;
    userId: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"user_by_email">;
    tenant: z.ZodOptional<z.ZodString>;
    email: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"space">;
    tenant: z.ZodOptional<z.ZodString>;
    space: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"spaces">;
    tenant: z.ZodOptional<z.ZodString>;
    cursor: z.ZodOptional<z.ZodString>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"check">;
    tenant: z.ZodOptional<z.ZodString>;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"thread_messages">;
    tenant: z.ZodString;
    space: z.ZodString;
    thread: z.ZodString;
    version: z.ZodLiteral<1>;
    id: z.ZodString;
    channel: z.ZodString;
    createdAt: z.ZodString;
}, z.core.$strict>], "kind">;
export type ChannelCommand = z.infer<typeof ChannelCommandSchema>;
/**
 * Phase 7c1b: a person as the adapter's directory knows them. `tenant` is their own; `linkedTenants` are others they
 * belong to (Slack Enterprise Grid). `external` is a person from another organisation in a shared space.
 */
export declare const DirectoryUserSchema: z.ZodObject<{
    userId: z.ZodString;
    tenant: z.ZodOptional<z.ZodString>;
    linkedTenants: z.ZodOptional<z.ZodArray<z.ZodString>>;
    name: z.ZodOptional<z.ZodString>;
    displayName: z.ZodOptional<z.ZodString>;
    realName: z.ZodOptional<z.ZodString>;
    email: z.ZodOptional<z.ZodString>;
    bot: z.ZodBoolean;
    deleted: z.ZodBoolean;
    external: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type DirectoryUser = z.infer<typeof DirectoryUserSchema>;
/** The most replies one `thread_messages` answer carries. */
export declare const THREAD_MESSAGES_MAX = 200;
/** One reply of a thread as `thread_messages` answers it. `userId` is absent for a message no person wrote. */
export declare const ThreadMessageSchema: z.ZodObject<{
    id: z.ZodString;
    userId: z.ZodOptional<z.ZodString>;
    bot: z.ZodBoolean;
    external: z.ZodBoolean;
    plain: z.ZodBoolean;
    text: z.ZodString;
}, z.core.$strict>;
export type ThreadMessage = z.infer<typeof ThreadMessageSchema>;
/** What each command answers on success. */
export declare const ChannelCommandResultSchemas: {
    readonly start_conversation: z.ZodObject<{
        thread: z.ZodString;
    }, z.core.$strict>;
    /** A private message has no ID to edit. */
    readonly post_message: z.ZodObject<{
        space: z.ZodString;
        messageId: z.ZodOptional<z.ZodString>;
        thread: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    readonly direct_message: z.ZodObject<{
        space: z.ZodString;
        messageId: z.ZodString;
    }, z.core.$strict>;
    readonly update_message: z.ZodObject<{
        updated: z.ZodLiteral<true>;
    }, z.core.$strict>;
    readonly update_form: z.ZodObject<{
        updated: z.ZodLiteral<true>;
    }, z.core.$strict>;
    readonly create_document: z.ZodObject<{
        documentId: z.ZodString;
        url: z.ZodString;
    }, z.core.$strict>;
    readonly delete_document: z.ZodObject<{
        deleted: z.ZodBoolean;
    }, z.core.$strict>;
    readonly space_members: z.ZodObject<{
        members: z.ZodArray<z.ZodString>;
        nextCursor: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    /** None for a person the adapter does not know. */
    readonly user: z.ZodObject<{
        user: z.ZodOptional<z.ZodObject<{
            userId: z.ZodString;
            tenant: z.ZodOptional<z.ZodString>;
            linkedTenants: z.ZodOptional<z.ZodArray<z.ZodString>>;
            name: z.ZodOptional<z.ZodString>;
            displayName: z.ZodOptional<z.ZodString>;
            realName: z.ZodOptional<z.ZodString>;
            email: z.ZodOptional<z.ZodString>;
            bot: z.ZodBoolean;
            deleted: z.ZodBoolean;
            external: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    readonly user_by_email: z.ZodObject<{
        user: z.ZodOptional<z.ZodObject<{
            userId: z.ZodString;
            tenant: z.ZodOptional<z.ZodString>;
            linkedTenants: z.ZodOptional<z.ZodArray<z.ZodString>>;
            name: z.ZodOptional<z.ZodString>;
            displayName: z.ZodOptional<z.ZodString>;
            realName: z.ZodOptional<z.ZodString>;
            email: z.ZodOptional<z.ZodString>;
            bot: z.ZodBoolean;
            deleted: z.ZodBoolean;
            external: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    readonly space: z.ZodObject<{
        space: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            private: z.ZodBoolean;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    readonly spaces: z.ZodObject<{
        spaces: z.ZodArray<z.ZodObject<{
            space: z.ZodString;
            name: z.ZodString;
            private: z.ZodBoolean;
        }, z.core.$strict>>;
        nextCursor: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    readonly check: z.ZodObject<{
        tenant: z.ZodString;
    }, z.core.$strict>;
    readonly thread_messages: z.ZodObject<{
        space: z.ZodObject<{
            private: z.ZodBoolean;
            shared: z.ZodBoolean;
            direct: z.ZodBoolean;
        }, z.core.$strict>;
        messages: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            userId: z.ZodOptional<z.ZodString>;
            bot: z.ZodBoolean;
            external: z.ZodBoolean;
            plain: z.ZodBoolean;
            text: z.ZodString;
        }, z.core.$strict>>;
        truncated: z.ZodBoolean;
    }, z.core.$strict>;
};
export type ChannelCommandResult<K extends ChannelCommandKind> = z.infer<(typeof ChannelCommandResultSchemas)[K]>;
/** An adapter's answer: the command's result, or a refusal with a code and a message written for an administrator. */
export declare const ChannelCommandAnswerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    ok: z.ZodLiteral<true>;
    result: z.ZodUnknown;
}, z.core.$strict>, z.ZodObject<{
    ok: z.ZodLiteral<false>;
    error: z.ZodObject<{
        code: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>], "ok">;
export declare function channelCommandId(): string;
/** Whether an adapter takes a command kind: it names a commands URL and declares the kind's capability. */
export declare function adapterTakesCommand(adapter: Pick<ChannelAdapterRecord, "capabilities" | "commandsUrl">, kind: ChannelCommandKind): boolean;
export declare const WEBHOOK_TOLERANCE_SECONDS = 300;
/**
 * A stored signing secret as the signer takes it, or undefined for one that is not (a revoked one). The built-in
 * adapter's secret is generated by the deployment as 64 letters and digits, which read as base64, without the prefix.
 */
export declare function usableWebhookSecret(stored: string | undefined): string | undefined;
/** A new signing secret: `whsec_` and 32 random bytes in base64. */
export declare function generateWebhookSecret(): string;
/** The `webhook-signature` value for one message: `v1,<base64 HMAC-SHA256 of "<id>.<timestamp>.<body>">`. */
export declare function signWebhook(input: {
    secret: string;
    id: string;
    timestamp: number;
    body: string;
}): string;
/** The three headers to send with a signed message. */
export declare function webhookHeaders(input: {
    secret: string;
    id: string;
    timestamp: number;
    body: string;
}): Record<string, string>;
export type WebhookVerification = {
    ok: true;
    id: string;
    timestamp: number;
} | {
    ok: false;
    reason: "missing_headers" | "bad_timestamp" | "stale_timestamp" | "bad_signature";
};
/**
 * Checks a signed message: all three headers present, a timestamp within the tolerance of `nowSeconds` either way, and
 * one `v1` signature that matches in constant time. Header names are matched without regard to case.
 */
export declare function verifyWebhook(input: {
    secret: string;
    headers: Record<string, string | undefined>;
    body: string;
    nowSeconds: number;
    toleranceSeconds?: number;
}): WebhookVerification;
export declare const LINK_CODE_TTL_SECONDS = 600;
/** At most one `link_required` event per actor in this window. */
export declare const LINK_REQUIRED_INTERVAL_SECONDS = 3600;
/** A one-time link code: 24 random bytes, base64url. Only its hash is stored. */
export declare function generateLinkCode(): string;
export declare function linkCodeHash(code: string): string;
export declare const LinkCodeSchema: z.ZodString;
/** A pending link: who asked, until when. Stored under its code's hash and deleted when redeemed. */
export declare const ChannelLinkCodeRecordSchema: z.ZodObject<{
    actor: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    expiresAt: z.ZodNumber;
    createdAt: z.ZodString;
}, z.core.$strict>;
export type ChannelLinkCodeRecord = z.infer<typeof ChannelLinkCodeRecordSchema>;
export declare function channelLinkCodeKey(codeHash: string): {
    pk: string;
    sk: string;
};
/** A channel actor linked to a developer. Stored under the actor, and listed under the developer. */
export declare const ChannelLinkSchema: z.ZodObject<{
    actor: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        userId: z.ZodString;
    }, z.core.$strict>;
    developerId: z.ZodString;
    linkedAt: z.ZodString;
}, z.core.$strict>;
export type ChannelLink = z.infer<typeof ChannelLinkSchema>;
export declare function channelLinkKey(actor: z.infer<typeof ActorRefSchema>): {
    pk: string;
    sk: string;
};
export declare function developerChannelLinkKey(developerId: string, actor: z.infer<typeof ActorRefSchema>): {
    pk: string;
    sk: string;
};
/**
 * Owner decision 58 and 45.6: the same link keys under the company scope (`ORG#<company>#...`), for the in-process adapters, whose people are linked to a person of one company. The unscoped
 * keys above are the registered (webhook) adapters' stored layout and keep refusing `slack` (the hosted product's own path serves that tool); an in-process adapter of any id, `slack` included, links through these.
 */
export declare function orgChannelLinkKey(orgId: OrgId, actor: z.infer<typeof ActorRefSchema>): OrgKey;
export declare function orgDeveloperChannelLinkKey(orgId: OrgId, developerId: string, actor: z.infer<typeof ActorRefSchema>): OrgKey;
export declare function orgChannelLinkCodeKey(orgId: OrgId, codeHash: string): OrgKey;
/**
 * FR-031: a channel user ID as the confirmation shows it, such as `+91 ••• 4821`. At least three characters are always hidden: an ID too short for the first three AND the last four to leave
 * three hidden shows only its last four (a 7-character Slack ID was shown whole: `U01 ••• 2345`), and one of six or fewer shows nothing.
 */
export declare function maskChannelUserId(userId: string): string;
/** `POST /v1/channels/{channel}/conversation-state`, signed as the other routes: the conversation to read. */
export declare const ConversationStateRequestSchema: z.ZodObject<{
    conversation: z.ZodObject<{
        channel: z.ZodString;
        tenant: z.ZodString;
        space: z.ZodString;
        thread: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>;
export type ConversationStateRequest = z.infer<typeof ConversationStateRequestSchema>;
export type ConversationWorkspaceState = "preparing" | "ready" | "closing" | "closed" | "failed";
export type ConversationTaskStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";
/**
 * What Rovara knows now about one conversation, read from its own records rather than from events, so it is true
 * whatever was dead-lettered. `null` (or an empty list) is "none yet".
 */
export interface ConversationState {
    conversation: ConversationRef;
    workspace: {
        state: ConversationWorkspaceState;
    } | null;
    /** The current or last task (operation), with when it started and, once over, when it ended. */
    task: {
        taskId: string;
        kind: string;
        status: ConversationTaskStatus;
        startedAt: string;
        endedAt?: string;
    } | null;
    /** A decision waiting on a person, as its `approval_request` named it. */
    pendingDecision: {
        requestId: string;
        kind: "admin" | "other";
        expectedRevision: number;
        artifactDigest: string;
        expiresAt: string;
    } | null;
    /** The latest task's check report status. */
    checks: {
        taskId: string;
        status: "passed" | "failed" | "unknown";
    } | null;
    pullRequests: Array<{
        repository: string;
        number: number;
        url: string;
        state: "open" | "closed" | "merged";
        headSha: string;
        baseBranch: string;
        taskId?: string;
    }>;
    /** The newest event Rovara sent for this conversation, delivered or not: compare it with the last one you received. */
    lastEvent: {
        id: string;
        type: string;
        createdAt: string;
    } | null;
}
/** The only fields the state read may take from a conversation's thread record (IAM holds the channel API to these). */
export declare const CONVERSATION_STATE_THREAD_ATTRIBUTES: readonly ["pk", "sk", "workspaceId", "closedAt"];
/** The only fields it may take from the workspace's record, operations and pull requests. */
export declare const CONVERSATION_STATE_WORKSPACE_ATTRIBUTES: readonly ["pk", "sk", "entityType", "status", "id", "kind", "createdAt", "updatedAt", "result", "url", "state", "expectedHeadCommit", "baseBranch", "number", "createdByOperationId"];
export {};
