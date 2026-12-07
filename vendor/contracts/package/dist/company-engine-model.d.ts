import { z } from "zod";
/** A model id a company may hold: well formed as the gateway names models (and as the install's own setting is checked). Whether it is OFFERED is the gateway's live answer. */
export declare const CompanyEngineModelIdSchema: z.ZodString;
/** The change: a model id, or null to clear the company's own model (the install default applies again). Nothing else is accepted. */
export declare const CompanyEngineModelBodySchema: z.ZodObject<{
    model: z.ZodNullable<z.ZodString>;
}, z.core.$strict>;
export type CompanyEngineModelBody = z.infer<typeof CompanyEngineModelBodySchema>;
/**
 * What the read (and a successful change) answers:
 *   model      the model the company's tasks resolve to now: its own when set, else the install default (null where the install has none); when the company chose none and its sources do not offer the
 *              install default, the BEST offered model instead (resolved on every read, never saved);
 *   source     "company" when the company set its own, "install" otherwise;
 *   defaultNotOffered  only then: the install default the sources cannot run, which `model` replaces (the page says "Rovara is using <model> because your sources can't run <default>");
 *   offered    the model ids the gateway offers THIS company now, in the gateway's order;
 *   displayNames  Code API 1.31: the name people read for every id above (`model`, `defaultNotOffered`, `offered`, `preselect`), by id; the id stays the key;
 *   modelNote  only when the company's own model is a retired one the gateway no longer offers: the words that name the replacement;
 *   preselect  what a picker preselects: `model` when it is offered, else the BEST offered model, which is the gateway's first (the gateway lists its preferred model first).
 */
export declare const CompanyEngineModelViewSchema: z.ZodObject<{
    model: z.ZodNullable<z.ZodString>;
    source: z.ZodEnum<{
        company: "company";
        install: "install";
    }>;
    defaultNotOffered: z.ZodOptional<z.ZodString>;
    offered: z.ZodArray<z.ZodString>;
    preselect: z.ZodString;
    displayNames: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    modelNote: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CompanyEngineModelView = z.infer<typeof CompanyEngineModelViewSchema>;
/** A task start whose resolved company model the gateway does not offer the company now. Fixed words, no model named. */
export declare const ENGINE_MODEL_NOT_OFFERED = "This company's AI model isn't available. Pick another model in Company settings, AI and spending.";
/** A task start whose company model could not be checked (the gateway's list could not be read, or the setting is unreadable). Fixed words. */
export declare const ENGINE_MODEL_UNCHECKED = "This company's AI model couldn't be checked just now, so the task didn't start. Try again in a moment, or pick another model in Company settings, AI and spending.";
