import { z } from "zod";
import { type InputField } from "./task-actions.js";
/**
 * The id a press sends back through the one action door (`POST /tasks/{id}/actions/{actionId}`). The known task actions are `TASK_ACTION_IDS` (task-actions.ts); stops and gaps add their own
 * (add a secret, reconnect GitHub, ask an admin, keep going, ...), so a reader takes any well-formed id and never refuses one it does not know.
 */
export declare const TaskViewActionIdSchema: z.ZodString;
export type TaskViewActionId = z.infer<typeof TaskViewActionIdSchema>;
/** One button: what it is, its label, whether THIS reader may press it (and why not), and the confirm sentence when the press needs one. */
export type TaskViewAction = {
    id: TaskViewActionId;
    label: string;
    allowed: boolean;
    whyNot?: string | undefined;
    confirm?: string | undefined; /** A link action opens this address instead of sending a press (reconnect GitHub, open the pull request). */
    href?: string | undefined;
    /** The revision and digest of what the offer is about (the registry's own binding): a chat button carries them back so the door can tell the press is of what was shown. Absent: the surface cannot press it. */
    binding?: {
        revision: number;
        digest?: string | undefined;
    } | undefined;
    /** The press opens a form or a confirm first (layout only; the door judges the press again). */
    needsDialog?: boolean | undefined;
    /**
     * JOURNEY-CODE: the form this press needs, in the registry's own field shapes (the same list the door validates `values` with). A surface draws any form from this one list; it never keeps a table of forms by action id. Absent: the form,
     * if any, is only known at the press (Close, Merge): the door's confirm answer then carries `fields`.
     */
    fields?: InputField[] | undefined;
    /** The dialog's own title when it is not the label (a question put to the person). */
    title?: string | undefined;
    /**
     * How the button is drawn, decided by Code (JOURNEY I-14, merge ask table): `primary` (the blue one) or `secondary`. Absent: the view's own `action` is the primary one and every other action is secondary, as before. A Merge that is not
     * fully proven sends `secondary`; "Ask Rovara to fix" beside a failed requirement sends `primary`. A surface never works the kind out from the action's id.
     */
    kind?: ("primary" | "secondary") | undefined;
    /** The press writes in the message box (a request to change, a send-back with no form of its own) instead of sending a form: Code says so, a surface keeps no list of such ids. */
    opensBox?: boolean | undefined;
};
export declare const TaskViewActionSchema: z.ZodType<TaskViewAction, unknown>;
/** A person as a view names them: a stable id and the name to show. */
export type PersonRef = {
    id: string;
    name: string;
};
export declare const PersonRefSchema: z.ZodType<PersonRef, unknown>;
