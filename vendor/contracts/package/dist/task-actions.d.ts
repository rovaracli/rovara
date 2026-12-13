import { z } from "zod";
import type { AgentXErrorCode, TaskActionRefusalReason, TaskActionWrites } from "./errors.js";
/** Every action a person may take on a task from any surface (the web offers the same set). `people.add` and `people.set-role` are declared and held for the second cut (`TASK_ACTION_NOTES`). */
export declare const TASK_ACTION_IDS: readonly ["plan.approve", "plan.approve-anyway", "plan.request-changes", "plan.reject", "hold.release", "step.retry", "work.send-back", "findings.resolve", "feedback.fix", "feedback.dismiss", "feedback.answer", "feedback.retry-review", "pull-request.keep", "task.close", "task.stop", "task.merge", "task.continue", "task.review", "task.retry-reviews", "pull-request.open", "task.answer", "people.view", "people.add", "people.set-role", "people.take-ownership", "task.remind-admins", "design.first", "task.keep-going", "prompt_check.edit", "prompt_check.delete", "prompt_check.add"];
export type TaskActionId = (typeof TASK_ACTION_IDS)[number];
export declare const TaskActionIdSchema: z.ZodEnum<{
    "plan.approve": "plan.approve";
    "plan.approve-anyway": "plan.approve-anyway";
    "plan.request-changes": "plan.request-changes";
    "plan.reject": "plan.reject";
    "hold.release": "hold.release";
    "step.retry": "step.retry";
    "work.send-back": "work.send-back";
    "findings.resolve": "findings.resolve";
    "feedback.fix": "feedback.fix";
    "feedback.dismiss": "feedback.dismiss";
    "feedback.answer": "feedback.answer";
    "feedback.retry-review": "feedback.retry-review";
    "pull-request.keep": "pull-request.keep";
    "task.close": "task.close";
    "task.stop": "task.stop";
    "task.merge": "task.merge";
    "task.continue": "task.continue";
    "task.review": "task.review";
    "task.retry-reviews": "task.retry-reviews";
    "pull-request.open": "pull-request.open";
    "task.answer": "task.answer";
    "people.view": "people.view";
    "people.add": "people.add";
    "people.set-role": "people.set-role";
    "people.take-ownership": "people.take-ownership";
    "task.remind-admins": "task.remind-admins";
    "design.first": "design.first";
    "task.keep-going": "task.keep-going";
    "prompt_check.edit": "prompt_check.edit";
    "prompt_check.delete": "prompt_check.delete";
    "prompt_check.add": "prompt_check.add";
}>;
/** What a move costs or risks; Code decides, a surface only obeys: `money` starts paid work, `high` moves plan authority or review gates, `irreversible` cannot be taken back. */
export declare const TASK_ACTION_RISKS: readonly ["routine", "money", "high", "irreversible"];
export type TaskActionRisk = (typeof TASK_ACTION_RISKS)[number];
/** One value a person gives before a move is made. The spec is built by Code from the live task (never from anything the surface sent); untrusted text in it is made inert before it is served. */
export declare const InputFieldSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"text">;
    id: z.ZodString;
    label: z.ZodString;
    required: z.ZodBoolean;
    max: z.ZodNumber;
    min: z.ZodOptional<z.ZodNumber>;
    multiline: z.ZodOptional<z.ZodBoolean>;
    initial: z.ZodOptional<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"choice">;
    id: z.ZodString;
    label: z.ZodString;
    options: z.ZodArray<z.ZodObject<{
        value: z.ZodString;
        label: z.ZodString;
        selected: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    required: z.ZodBoolean;
    initial: z.ZodOptional<z.ZodString>;
    heading: z.ZodOptional<z.ZodString>;
    lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
    checkbox: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"pick-many">;
    id: z.ZodString;
    label: z.ZodString;
    options: z.ZodArray<z.ZodObject<{
        value: z.ZodString;
        label: z.ZodString;
        selected: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    min: z.ZodNumber;
    max: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"per-item">;
    id: z.ZodString;
    label: z.ZodString;
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodString;
        role: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    choices: z.ZodArray<z.ZodObject<{
        value: z.ZodString;
        label: z.ZodString;
        selected: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$strict>>;
    noteRequiredFor: z.ZodOptional<z.ZodString>;
    noteMax: z.ZodNumber;
}, z.core.$strict>], "kind">;
export type InputField = z.infer<typeof InputFieldSchema>;
export declare const InputSpecSchema: z.ZodObject<{
    fields: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"text">;
        id: z.ZodString;
        label: z.ZodString;
        required: z.ZodBoolean;
        max: z.ZodNumber;
        min: z.ZodOptional<z.ZodNumber>;
        multiline: z.ZodOptional<z.ZodBoolean>;
        initial: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"choice">;
        id: z.ZodString;
        label: z.ZodString;
        options: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
            selected: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        required: z.ZodBoolean;
        initial: z.ZodOptional<z.ZodString>;
        heading: z.ZodOptional<z.ZodString>;
        lines: z.ZodOptional<z.ZodArray<z.ZodString>>;
        checkbox: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"pick-many">;
        id: z.ZodString;
        label: z.ZodString;
        options: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
            selected: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        min: z.ZodNumber;
        max: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"per-item">;
        id: z.ZodString;
        label: z.ZodString;
        items: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodString;
            role: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
        choices: z.ZodArray<z.ZodObject<{
            value: z.ZodString;
            label: z.ZodString;
            selected: z.ZodOptional<z.ZodBoolean>;
        }, z.core.$strict>>;
        noteRequiredFor: z.ZodOptional<z.ZodString>;
        noteMax: z.ZodNumber;
    }, z.core.$strict>], "kind">>;
}, z.core.$strict>;
export type InputSpec = z.infer<typeof InputSpecSchema>;
export declare const NO_INPUT: InputSpec;
/** What a person is told before an irreversible, review-skipping or limit-raising move: fixed words, numbers and an inert task title, never model text. */
export declare const ConfirmLinesSchema: z.ZodObject<{
    title: z.ZodString;
    lines: z.ZodArray<z.ZodString>;
    button: z.ZodString;
    danger: z.ZodBoolean;
}, z.core.$strict>;
export type ConfirmLines = z.infer<typeof ConfirmLinesSchema>;
/** What the person saw: the task's revision and, where the action has one, the digest of what it is about (a plan, the checked code, a review). A move made on anything else is stale. */
export declare const ActionBindingSchema: z.ZodObject<{
    revision: z.ZodNumber;
    digest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type ActionBinding = z.infer<typeof ActionBindingSchema>;
/** One offer: what a task may be asked to do now. It carries no right, no price and no text a person wrote; the press is judged again for whoever presses. */
export declare const ActionOfferSchema: z.ZodObject<{
    id: z.ZodEnum<{
        "plan.approve": "plan.approve";
        "plan.approve-anyway": "plan.approve-anyway";
        "plan.request-changes": "plan.request-changes";
        "plan.reject": "plan.reject";
        "hold.release": "hold.release";
        "step.retry": "step.retry";
        "work.send-back": "work.send-back";
        "findings.resolve": "findings.resolve";
        "feedback.fix": "feedback.fix";
        "feedback.dismiss": "feedback.dismiss";
        "feedback.answer": "feedback.answer";
        "feedback.retry-review": "feedback.retry-review";
        "pull-request.keep": "pull-request.keep";
        "task.close": "task.close";
        "task.stop": "task.stop";
        "task.merge": "task.merge";
        "task.continue": "task.continue";
        "task.review": "task.review";
        "task.retry-reviews": "task.retry-reviews";
        "pull-request.open": "pull-request.open";
        "task.answer": "task.answer";
        "people.view": "people.view";
        "people.add": "people.add";
        "people.set-role": "people.set-role";
        "people.take-ownership": "people.take-ownership";
        "task.remind-admins": "task.remind-admins";
        "design.first": "design.first";
        "task.keep-going": "task.keep-going";
        "prompt_check.edit": "prompt_check.edit";
        "prompt_check.delete": "prompt_check.delete";
        "prompt_check.add": "prompt_check.add";
    }>;
    label: z.ZodString;
    risk: z.ZodEnum<{
        high: "high";
        money: "money";
        routine: "routine";
        irreversible: "irreversible";
    }>;
    needsDialog: z.ZodBoolean;
    binding: z.ZodObject<{
        revision: z.ZodNumber;
        digest: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type ActionOffer = z.infer<typeof ActionOfferSchema>;
/** The button value a card carries (Slack keeps it to 2,000 characters): the task, the revision and digest the person was shown. Nothing else. */
export declare const TaskActionValueSchema: z.ZodObject<{
    t: z.ZodString;
    r: z.ZodNumber;
    d: z.ZodOptional<z.ZodString>;
    n: z.ZodOptional<z.ZodLiteral<1>>;
}, z.core.$strict>;
export type TaskActionValue = z.infer<typeof TaskActionValueSchema>;
/** The action id prefix of a task action button, in Slack and in any surface with namespaced ids: `rovara_task:<id>`. */
export declare const TASK_ACTION_PREFIX = "rovara_task:";
export declare const taskActionButtonId: (id: TaskActionId) => string;
/** The registry id a button action id names, or undefined for any other id. */
export declare function taskActionOfButtonId(actionId: string): TaskActionId | undefined;
/** What a person gave in a form, keyed by the spec's field ids: a text, a chosen value, the chosen values, or (per-item) `<itemId>` for the choice and `<itemId>#note` for its note. */
export declare const ActionValuesSchema: z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
export type ActionValues = z.infer<typeof ActionValuesSchema>;
/** The outcome of a task action, whatever the surface. A refusal says why by a stable word and whether anything may have been written. */
export type ActionResult = {
    status: "done";
    said?: string; /** What the person may do next (a view that offers a move): their own offers, judged again at the press. */
    next?: ActionOffer[];
} | {
    status: "started";
    said?: string;
} | {
    status: "replayed";
} | {
    status: "refused";
    code: AgentXErrorCode;
    reason: TaskActionRefusalReason;
    writes: TaskActionWrites; /** Words that say more than the reason's fixed line (Approve off while the plan check's problems stand). */
    said?: string;
};
/** What `describeAction` answers: a refusal (never a spec, so a public card leaks no finding text, close preview or money to someone who may not act) or the form and confirm to show. */
export type ActionDescription = {
    status: "refused";
    code: AgentXErrorCode;
    reason: TaskActionRefusalReason; /** Words that say more than the reason's fixed line (a merge GitHub holds says why). */
    said?: string;
} | {
    status: "ok";
    label: string; /** A dialog's own title when it is not the button's label (a question put to the person). */
    title?: string;
    spec: InputSpec;
    confirm?: ConfirmLines;
    confirmDigest?: string;
    binding: ActionBinding;
};
/** The declared exclusions of the same-set check, each with its reason (nothing is silently left out of a surface). */
export declare const TASK_ACTION_NOTES: Readonly<Partial<Record<TaskActionId, string>>>;
