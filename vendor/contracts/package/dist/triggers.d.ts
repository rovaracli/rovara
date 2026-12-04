import { z } from "zod";
import { type EventSource } from "./trigger-specs.js";
/** What a trigger starts: a chain's current version, or an agent's. */
export declare const TriggerTargetSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"chain">;
    chainId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"agent">;
    agentId: z.ZodUnion<readonly [z.ZodEnum<{
        "rovara-code": "rovara-code";
        "ticket-triage": "ticket-triage";
        "root-cause-analyst": "root-cause-analyst";
        "code-reviewer": "code-reviewer";
        "deploy-reviewer": "deploy-reviewer";
        "service-reviewer": "service-reviewer";
    }>, z.ZodString]>;
}, z.core.$strict>], "kind">;
export type TriggerTarget = z.infer<typeof TriggerTargetSchema>;
export declare const TRIGGER_OUTCOMES: readonly ["started", "skipped", "missed", "failed", "duplicate", "disabled"];
export type TriggerOutcome = (typeof TRIGGER_OUTCOMES)[number];
/** The most characters of an issue description an event may carry. */
export declare const TRIGGER_SUBJECT_BODY_MAX = 20000;
export declare const TRIGGER_SUBJECT_KINDS: readonly ["pull_request", "issue", "incident", "alert", "deployment", "workflow_run"];
/**
 * An event as every source's normaliser hands it on (Tasks 19 to 25). `project` and `hookId` are set by ingress from the hook record and never from the body, so `project`
 * is always the hook's; a GitHub event has no `hookId`. `fields` holds what the trigger's filter looks at, one list of values per key.
 */
export declare const TriggerEventSchema: z.ZodObject<{
    source: z.ZodEnum<{
        cloudwatch: "cloudwatch";
        sentry: "sentry";
        datadog: "datadog";
        grafana: "grafana";
        vercel: "vercel";
        pagerduty: "pagerduty";
        github: "github";
        jira: "jira";
        linear: "linear";
    }>;
    type: z.ZodString;
    eventKey: z.ZodString;
    occurredAt: z.ZodString;
    project: z.ZodString;
    hookId: z.ZodOptional<z.ZodString>;
    subject: z.ZodObject<{
        kind: z.ZodEnum<{
            pull_request: "pull_request";
            deployment: "deployment";
            issue: "issue";
            alert: "alert";
            incident: "incident";
            workflow_run: "workflow_run";
        }>;
        id: z.ZodString;
        title: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
        body: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    fields: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
    actor: z.ZodObject<{
        kind: z.ZodEnum<{
            unknown: "unknown";
            rovara: "rovara";
            external: "external";
        }>;
        id: z.ZodOptional<z.ZodString>;
        accountId: z.ZodOptional<z.ZodString>;
        bot: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TriggerEvent = z.infer<typeof TriggerEventSchema>;
/** The vendor's name as people write it, for words that name a source. */
export declare const vendorName: (source: EventSource) => string;
/** The words of an event type: `pull_request.opened` reads "pull request opened". */
export declare const eventTypeWords: (type: string) => string;
/** `<Vendor> <type words>: <title> (<url>)`, the line a hand-off starts with; the link is left out when the event has none. */
export declare function triggerSummary(event: TriggerEvent): string;
