import { z } from "zod";
/** A learning model a company may hold: a Claude engine name (the learning route is the company's own Anthropic account). Whether it is OFFERED is the gateway's live answer. */
export declare const CompanyLearningModelIdSchema: z.ZodString;
/** The change: a Claude model id, or null to clear the company's own choice (the install default applies again). Nothing else is accepted. */
export declare const CompanyLearningModelBodySchema: z.ZodObject<{
    model: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export type CompanyLearningModelBody = z.infer<typeof CompanyLearningModelBodySchema>;
/**
 * What the read (and a successful change) answers:
 *   model      the model the company's lessons learn with now: its own when set, else the install default (null only where the install's setting is broken);
 *   source     "company" when the company chose its own, "install" otherwise;
 *   offered    the CLAUDE model ids the gateway offers THIS company now, in the gateway's order (may be empty: no Claude model offered);
 *   displayNames  Code API 1.31: the name people read for every id above (`model`, `offered`, `preselect`), by id; the id stays the key;
 *   preselect  what a picker preselects: `model` when it is offered, else the first offered Claude model; null when none is offered.
 */
export declare const CompanyLearningModelViewSchema: z.ZodObject<{
    model: z.ZodNullable<z.ZodString>;
    source: z.ZodEnum<{
        company: "company";
        install: "install";
    }>;
    offered: z.ZodArray<z.ZodString>;
    preselect: z.ZodNullable<z.ZodString>;
    displayNames: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
}, z.core.$strict>;
export type CompanyLearningModelView = z.infer<typeof CompanyLearningModelViewSchema>;
