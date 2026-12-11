import { z } from "zod";
export declare const RUN_INPUT_TEXT_MAX_BYTES = 8192;
export declare const RUN_INPUT_CONTEXT_MAX = 10;
export declare const RUN_INPUT_REF_MAX = 512;
export declare const RUN_INPUT_TITLE_MAX = 200;
export declare const RUN_INPUT_BODY_MAX_BYTES = 16384;
export declare const RUN_CONTEXT_KINDS: readonly ["ticket", "pull_request", "deploy", "alert", "report", "text"];
export declare const utf8: import("util").TextEncoder;
export declare function boundedBytes(max: number): z.ZodString;
export declare const RunContextItemSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        text: "text";
        pull_request: "pull_request";
        report: "report";
        deploy: "deploy";
        ticket: "ticket";
        alert: "alert";
    }>;
    ref: z.ZodString;
    title: z.ZodOptional<z.ZodString>;
    body: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** The request an agent run is given: the text, and information from elsewhere that is shown as information only. */
export declare const RunInputSchema: z.ZodObject<{
    text: z.ZodString;
    context: z.ZodOptional<z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            text: "text";
            pull_request: "pull_request";
            report: "report";
            deploy: "deploy";
            ticket: "ticket";
            alert: "alert";
        }>;
        ref: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        body: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export declare const AGENT_RUN_STATES: readonly ["RUNNING", "WAITING_FOR_APPROVAL", "PAUSED_BUDGET", "COMPLETE", "FAILED", "CANCELLED"];
export declare const AGENT_RUN_STEP_STATUSES: readonly ["pending", "running", "waiting", "done", "failed"];
export declare const AGENT_REPORT_MAX_BYTES = 32768;
/** What a run's end reason starts with when the run ended because its report could not be checked against what the agent did; the words after it say why. */
export declare const UNVERIFIED_END_PREFIX = "Unverified, needs a person: ";
/** The tool calls of an agent step and the ones that failed, as the worker recorded them: the message is the tool's own words, redacted and cut. */
export declare const AgentStepToolsSchema: z.ZodObject<{
    failures: z.ZodArray<z.ZodObject<{
        tool: z.ZodString;
        message: z.ZodString;
    }, z.core.$strict>>;
    calls: z.ZodNumber;
    failed: z.ZodNumber;
}, z.core.$strict>;
/**
 * What the worker found when it compared an agent step's report with the tool calls it made (worker `checkGrounding`). `unverified`: the report cites things no successful
 * call returned, imitates tool calls in text, or rests on tool calls that failed; `reasons` say which. A worker that lists `task.agentGrounding.v1` sends it with every step;
 * an older worker sends none. The broker reads it tolerantly (a field a newer worker adds is ignored, the verdict is required), so the worker can grow it before the broker does.
 */
export declare const AgentStepGroundingSchema: z.ZodObject<{
    verdict: z.ZodEnum<{
        unverified: "unverified";
        grounded: "grounded";
    }>;
    reasons: z.ZodArray<z.ZodString>;
    tools: z.ZodObject<{
        failures: z.ZodArray<z.ZodObject<{
            tool: z.ZodString;
            message: z.ZodString;
        }, z.core.$strip>>;
        calls: z.ZodNumber;
        failed: z.ZodNumber;
    }, z.core.$strip>;
}, z.core.$strip>;
