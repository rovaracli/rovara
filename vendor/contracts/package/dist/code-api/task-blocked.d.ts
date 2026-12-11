import { z } from "zod";
/**
 * The next moves `blocked.actions` names today: `step.retry` is "Retry this step", `plan.change` is "Change the plan", `secret.add` is "Add the project secret", `task.close` closes the task. A task held back by a review
 * (code 1.39) names `findings.accept` ("Accept these findings": `POST /v1/app/tasks/{taskId}/review-findings`: the task's owner or a co-owner on its People list, on the web page), `task.send_back` ("Send back with a note":
 * `POST /v1/dev/tasks/{taskId}/workflow/send-back`) and `task.close` ("Close the task": `POST /v1/dev/tasks/{taskId}/close`). Code 1.40 adds `keep_going` (answer the decision "Keep going?") and `check_again` (read the task again: Rovara could not
 * read a paused task's limit just now; a client re-reads `GET /v1/dev/tasks/{taskId}`, no write).
 */
export declare const BLOCKED_ACTION_IDS: readonly ["step.retry", "plan.change", "secret.add", "task.close", "findings.accept", "task.send_back", "keep_going", "check_again"];
/**
 * What kind of stop it is (Code API 1.40): `plan_format` (the plan could not be read), `checks_failed`, `check_disputed` (a check Rovara doubts; reserved), `review_block` (a review found problems), `paused_at_limit` (the task reached its limit: it is
 * paused, not failed), `step_failed`, `setup` (a missing project secret, or the project's setup) and `needs_reapproval` (the plan has to be approved again). A string, read tolerantly: a kind a newer Code adds still reads, and a client then shows `reason`.
 */
export declare const BLOCKED_KINDS: readonly ["plan_format", "checks_failed", "check_disputed", "review_block", "paused_at_limit", "step_failed", "setup", "needs_reapproval"];
export declare const TaskBlockedWireSchema: z.ZodObject<{
    kind: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    reason: z.ZodOptional<z.ZodString>;
    next: z.ZodOptional<z.ZodString>;
    actions: z.ZodOptional<z.ZodArray<z.ZodString>>;
    primary: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    detail: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        label: z.ZodOptional<z.ZodString>;
        output: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>>;
    keepGoing: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        answerer: z.ZodOptional<z.ZodString>;
        cardId: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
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
    stop: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        code: z.ZodOptional<z.ZodString>;
        params: z.ZodCatch<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
        cause: z.ZodOptional<z.ZodString>;
        fixer: z.ZodOptional<z.ZodString>;
        action: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            id: z.ZodOptional<z.ZodString>;
            label: z.ZodOptional<z.ZodString>;
            allowed: z.ZodOptional<z.ZodBoolean>;
            whyNot: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>>;
        evidence: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        attempts: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        incidentRef: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export type TaskBlockedWire = z.infer<typeof TaskBlockedWireSchema>;
