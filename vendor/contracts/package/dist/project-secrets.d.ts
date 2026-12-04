import { z } from "zod";
import { type OrgId } from "./browser-ids.js";
import type { DocumentKey } from "./ports/document-store.js";
export declare const PROJECT_SECRET_ENTITY = "PROJECT_SECRET";
export declare const projectSecretKey: (orgId: OrgId, project: string, name: string) => DocumentKey;
/** The sort-key prefix of every secret row of a project. */
export declare const PROJECT_SECRET_SK_PREFIX = "SECRET#";
/** Whether `name` may be a project secret's name: capitals, digits and underscores, and not one the system uses. */
export declare function isProjectSecretName(name: string): boolean;
/** The name of a project secret in the company's secret store, or undefined when the company, the environment word or the name is not valid. */
export declare function projectSecretStoreName(env: string, orgId: string, project: string, name: string): string | undefined;
/** What the worker asks: the names its setup lines declared (the broker checks them against the pinned Environment again). */
export declare const ProjectSecretsRequestSchema: z.ZodObject<{
    names: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type ProjectSecretsRequest = z.infer<typeof ProjectSecretsRequestSchema>;
/** What the broker answers: the values it has, and the names that are not set. The only place a value leaves the broker. */
export declare const ProjectSecretsAnswerSchema: z.ZodObject<{
    values: z.ZodRecord<z.ZodString, z.ZodString>;
    missing: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type ProjectSecretsAnswer = z.infer<typeof ProjectSecretsAnswerSchema>;
/**
 * A preparation whose setup lines name project secrets (`secretNames`) goes only to a worker that lists this (SECRETS round 2, S3): a worker without it would refuse the whole payload (the field is strict), or, older
 * still, run the line without the secret. The broker sends such a preparation to an older worker as a sentence that ends it (fail closed), never as a payload.
 */
export declare const PREPARE_PROJECT_SECRETS_FEATURE: "prepare.projectSecrets.v1";
