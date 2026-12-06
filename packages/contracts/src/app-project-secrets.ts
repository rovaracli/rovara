// A project's secrets screen (Batch 1205G, gap 7): Rovara Code's project secrets control (`GET /v1/dev/projects/{p}/secrets`, `PUT` and `DELETE .../secrets/{name}`), passed through Cloud as the signed-in person.
// A value is WRITE-ONLY: the PUT body carries it once, and no answer, here or in Code, holds a value, a length or a hash of one. What is read is the status line of each name. Code decides who may change a secret
// (a company owner or admin, or the project's administrator) and says so in `canEdit`; the page only follows it.
import { z } from "zod";

/** A secret's name is an environment variable name in capitals (Code's rule). */
export const PROJECT_SECRET_NAME = /^[A-Z][A-Z0-9_]{0,63}$/u;
export const PROJECT_SECRET_VALUE_MIN = 8;
export const PROJECT_SECRET_VALUE_MAX = 4096;
export const PROJECT_SECRETS_MAX = 32;
const NoHidden = /^[^\p{Cc}\p{Cf}]*$/u;

export const ProjectSecretNameSchema = z.string().regex(PROJECT_SECRET_NAME);
export const ProjectSecretStatusSchema = z.object({
  name: ProjectSecretNameSchema,
  state: z.enum(["not_set", "set", "being_removed"]),
  revision: z.number().int().min(0).max(1_000_000),
  setAt: z.string().max(40).optional(),
}).strict();
export type ProjectSecretStatus = z.infer<typeof ProjectSecretStatusSchema>;

export const ProjectSecretsViewSchema = z.object({
  project: z.string().min(1).max(100),
  /** Code's answer: may this person add, replace or remove a secret. */
  canEdit: z.boolean(),
  secrets: z.array(ProjectSecretStatusSchema).max(PROJECT_SECRETS_MAX * 2),
}).strict();
export type ProjectSecretsView = z.infer<typeof ProjectSecretsViewSchema>;

const RequestId = z.string().uuid();
const Revision = z.number().int().min(0).max(1_000_000);
export const ProjectSecretPutBodySchema = z.object({ requestId: RequestId, expectedRevision: Revision, value: z.string().min(PROJECT_SECRET_VALUE_MIN).max(PROJECT_SECRET_VALUE_MAX).regex(NoHidden) }).strict();
export type ProjectSecretPutBody = z.infer<typeof ProjectSecretPutBodySchema>;
export const ProjectSecretDeleteBodySchema = z.object({ requestId: RequestId, expectedRevision: Revision }).strict();
export type ProjectSecretDeleteBody = z.infer<typeof ProjectSecretDeleteBodySchema>;
/** What a save or a remove answers: the one name's status line. */
export const ProjectSecretAnswerSchema = ProjectSecretStatusSchema;
