import { z } from "zod";
/**
 * The next moves `blocked.actions` names today: `step.retry` is "Retry this step", `plan.change` is "Change the plan", `secret.add` is "Add the project secret", `task.close` closes the task. A task held back by a review
 * (code 1.39) names `findings.accept` ("Accept these findings": `POST /v1/app/tasks/{taskId}/review-findings`: the task's owner or a co-owner on its People list, on the web page), `task.send_back` ("Send back with a note":
 * `POST /v1/dev/tasks/{taskId}/workflow/send-back`) and `task.close` ("Close the task": `POST /v1/dev/tasks/{taskId}/close`).
 */
export declare const BLOCKED_ACTION_IDS: readonly ["step.retry", "plan.change", "secret.add", "task.close", "findings.accept", "task.send_back"];
export declare const TaskBlockedWireSchema: z.ZodObject<{
    reason: z.ZodOptional<z.ZodString>;
    next: z.ZodOptional<z.ZodString>;
    actions: z.ZodOptional<z.ZodArray<z.ZodString>>;
    failedCheck: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        name: z.ZodOptional<z.ZodString>;
        output: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    findings: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        title: z.ZodOptional<z.ZodString>;
        role: z.ZodOptional<z.ZodString>;
        risk: z.ZodOptional<z.ZodLiteral<true>>;
        file: z.ZodOptional<z.ZodString>;
        line: z.ZodOptional<z.ZodNumber>;
    }, z.core.$loose>>>>;
    acceptBy: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    moreFindings: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    missingSecrets: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString>>>;
}, z.core.$loose>;
export type TaskBlockedWire = z.infer<typeof TaskBlockedWireSchema>;
