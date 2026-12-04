// A project's own rules, kept in Rovara (Code API 1.21 `project.rules.read` GET and `project.rules.save` PUT, `/v1/app/projects/{project}/rules`), for the How we work page.
// A HAND COPY of Code's `packages/code-api/src/project-rules.ts` (the reader and the save request only), the same way as app-environment.ts. The names below are Code's. The reader is tolerant (unknown
// members pass through); the save request is strict, as Code's is. A project's rules come from two places and a task is given both: the repository's own `.rovara/playbook.yaml` (read, never written, never
// by Cloud) and the rules saved here. Only the rules saved here are edited from the page.
import { z } from "zod";

/** At most 12 rules a project, 4,000 characters each, and the rules of one stage together at most 8,192 bytes (Code's own limits; Code judges a save). */
export const PROJECT_RULE_LIMITS = { maxRules: 12, maxRuleCharacters: 4_000, maxScopeBytes: 8_192 } as const;
/** The stages a rule may be written for; the other stages read no project rules. */
export const PROJECT_RULE_STAGES = ["plan", "plan_critic", "build", "review"] as const;
export type ProjectRuleStage = (typeof PROJECT_RULE_STAGES)[number];
/** A repository's name in the project. */
export const PROJECT_RULE_REPO = /^[a-z][a-z0-9-]{0,62}$/u;

const RequestId = z.string().min(8).max(100).regex(/^[A-Za-z0-9_.:-]+$/u);
const RuleId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/u);

/** One rule kept in Rovara, as a client reads it. */
export const ProjectRuleReaderSchema = z.object({
  id: RuleId,
  text: z.string(),
  /** A stage word this copy does not know (a newer Code) reads as it is sent; the save request below names the stages it takes. */
  stage: z.string().max(40).optional(),
  repo: z.string().regex(PROJECT_RULE_REPO).optional(),
}).passthrough();
export type ProjectRule = z.infer<typeof ProjectRuleReaderSchema>;

/** `GET` and an applied `PUT`. `version` 0: nothing is saved yet. These are IN ADDITION to the rules of the repository's own file, which are never changed here. */
export const ProjectRulesReaderSchema = z.object({
  version: z.number().int().min(0),
  rules: z.array(ProjectRuleReaderSchema),
  updatedAt: z.string().optional(),
  updatedBy: z.string().optional(),
}).passthrough();
export type ProjectRulesView = z.infer<typeof ProjectRulesReaderSchema>;

/** The rules to save, whole (the save replaces the list). A rule with no `id` is given one; a rule with one keeps it. */
export const ProjectRulesSaveRequestSchema = z.object({
  requestId: RequestId,
  expectedVersion: z.number().int().min(0),
  rules: z.array(z.object({
    id: RuleId.optional(),
    text: z.string().min(1).max(PROJECT_RULE_LIMITS.maxRuleCharacters * 4),
    stage: z.enum(PROJECT_RULE_STAGES).optional(),
    repo: z.string().regex(PROJECT_RULE_REPO).optional(),
  }).strict()).max(PROJECT_RULE_LIMITS.maxRules),
}).strict();
export type ProjectRulesSaveRequest = z.infer<typeof ProjectRulesSaveRequestSchema>;
