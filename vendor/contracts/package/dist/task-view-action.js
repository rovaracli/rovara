// ONE-PLAN 1210 (PLAN.md Appendix A.1): the action and the person reference every task view, stop, wait, proof gap and capability gap carries. Display contracts: read TOLERANTLY (P4),
// unknown fields ignored. Pure zod, browser-safe.
import { z } from "zod";
import { maybe, shortText } from "./tolerant-read.js";
/**
 * The id a press sends back through the one action door (`POST /tasks/{id}/actions/{actionId}`). The known task actions are `TASK_ACTION_IDS` (task-actions.ts); stops and gaps add their own
 * (add a secret, reconnect GitHub, ask an admin, keep going, ...), so a reader takes any well-formed id and never refuses one it does not know.
 */
export const TaskViewActionIdSchema = z.string().regex(/^[a-z][a-z0-9_.-]{0,63}$/u);
export const TaskViewActionSchema = z.looseObject({
    id: TaskViewActionIdSchema,
    label: shortText(60),
    allowed: z.boolean(),
    whyNot: maybe(shortText(200)),
    confirm: maybe(shortText(300)),
    href: maybe(z.string().max(2048)),
    binding: maybe(z.looseObject({ revision: z.number().int().min(0), digest: maybe(z.string().regex(/^[a-f0-9]{16,64}$/u)) })),
    needsDialog: maybe(z.boolean()),
});
export const PersonRefSchema = z.looseObject({ id: z.string().min(1).max(256), name: shortText(120) });
