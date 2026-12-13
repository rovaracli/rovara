// Batch WIKI-CLOUD: the reader's own reads, as Rovara Code serves them (batch WIKI-CODE, `packages/contracts/src/wiki-view.ts`, brief WIKI-VIEW-CONTRACT-1213) and as Cloud answers the app. Browser-safe: it imports only zod.
//
// MIRROR, schema for schema:
//   GET /v1/app/projects/{project}/wiki/tree      -> WikiTreeResponseSchema      the page tree, in the groups the left column shows
//   GET /v1/app/projects/{project}/wiki/history   -> WikiHistoryResponseSchema   the build records (newest first, at most 30)
//   GET /v1/app/projects/{project}/wiki/settings  -> WikiSettingsResponseSchema  the settings drawer: last build, freshness, estimate, agents, upkeep, automatic build
// The additions to the index and page answers (freshness, numbered marks, diagrams) are in app-wiki.ts, optional there. Cloud's server rebuilds each Code answer field by field into exactly these shapes
// (`packages/cloud-server/src/wiki-routes.ts`). Every sentence in them is Code's, built from fixed words and numbers, and drawn as plain text. When Code's contract changes, change this file, that rebuild and
// tests/support/wiki-fixture.ts together.
import { z } from "zod";
import { WIKI_BUILD_KINDS, WIKI_BUILD_STATES, WIKI_BUILD_STOP_REASONS, WikiFreshnessSchema, WikiIdSchema, WikiPageIdSchema, WikiPageKindSchema, WikiProjectSchema, WikiRepoCommitSchema } from "./app-wiki.js";

const NO_CONTROL = /^[^\p{Cc}\p{Cf}]*$/u;
const isoTime = z.string().datetime({ offset: false });
const sentence = (max: number) => z.string().min(1).max(max).regex(NO_CONTROL);

export const WIKI_TREE_GROUPS = ["overview", "architecture", "topics", "repositories", "connections"] as const;
export type WikiTreeGroupId = (typeof WIKI_TREE_GROUPS)[number];
/** Deepest nesting of the tree and the most nodes the app reads (Code's own cap is 300 pages). */
export const WIKI_TREE_LIMITS = { depth: 6, nodes: 300 } as const;
export interface WikiTreeNode { pageId: string; kind: z.infer<typeof WikiPageKindSchema>; title: string; summary: string; order: number; parentId?: string | undefined; attention: "none" | "changed" | "disputed"; children: WikiTreeNode[] }
export const WikiTreeNodeSchema: z.ZodType<WikiTreeNode> = z.lazy(() => z.object({
  pageId: WikiPageIdSchema, kind: WikiPageKindSchema, title: z.string().min(1).max(120).regex(NO_CONTROL), summary: z.string().max(300).regex(NO_CONTROL), order: z.number().int(), parentId: WikiPageIdSchema.optional(),
  attention: z.enum(["none", "changed", "disputed"]), children: z.array(WikiTreeNodeSchema).max(WIKI_TREE_LIMITS.nodes),
}).strict() as unknown as z.ZodType<WikiTreeNode>);
export const WikiTreeResponseSchema = z.object({
  project: WikiProjectSchema,
  state: z.enum(["empty", "ready"]),
  groups: z.array(z.object({ group: z.enum(WIKI_TREE_GROUPS), title: sentence(80), nodes: z.array(WikiTreeNodeSchema).max(WIKI_TREE_LIMITS.nodes) }).strict()).max(WIKI_TREE_GROUPS.length),
  pageCount: z.number().int().min(0).max(WIKI_TREE_LIMITS.nodes),
}).strict();
export type WikiTreeResponse = z.infer<typeof WikiTreeResponseSchema>;

export const WikiHistoryEntrySchema = z.object({
  buildId: WikiIdSchema,
  kind: z.enum(WIKI_BUILD_KINDS),
  state: z.enum(WIKI_BUILD_STATES),
  startedAt: isoTime,
  endedAt: isoTime.optional(),
  /** `a person` or `Rovara`: never a person's id. */
  startedBy: z.enum(["a person", "Rovara"]),
  pagesWritten: z.number().int().min(0),
  claimsKept: z.number().int().min(0),
  claimsDropped: z.number().int().min(0),
  spentCents: z.number().int().min(0).optional(),
  stopReason: z.enum(WIKI_BUILD_STOP_REASONS).optional(),
  repos: z.array(WikiRepoCommitSchema).max(200),
}).strict();
export type WikiHistoryEntry = z.infer<typeof WikiHistoryEntrySchema>;
export const WIKI_HISTORY_MAX = 30;
export const WikiHistoryResponseSchema = z.object({ project: WikiProjectSchema, builds: z.array(WikiHistoryEntrySchema).max(WIKI_HISTORY_MAX) }).strict();
export type WikiHistoryResponse = z.infer<typeof WikiHistoryResponseSchema>;

export const WIKI_AUTO_STATES = ["not_started", "started", "waiting", "not_applicable", "deleted"] as const;
export const WikiEstimateSchema = z.object({
  /** `measured`: the per-page figure comes from this project's finished builds. `not_measured`: no dollar estimate yet, only the cap. */
  basis: z.enum(["measured", "not_measured"]),
  builds: z.number().int().min(0),
  perPageCents: z.number().int().min(0).optional(),
  pages: z.number().int().min(0),
  estimateCents: z.number().int().min(0).optional(),
  /** The cap the build runs under now, in cents. */
  capCents: z.number().int().min(0),
  line: sentence(300),
}).strict();
export type WikiEstimate = z.infer<typeof WikiEstimateSchema>;
export const WIKI_READERS_LINE = "Everyone with a role on this project can read the wiki." as const;
export const WikiSettingsResponseSchema = z.object({
  project: WikiProjectSchema,
  canManage: z.boolean(),
  lastBuild: WikiHistoryEntrySchema.extend({
    report: z.object({ pagesPlanned: z.number().int().min(0).optional(), pagesWritten: z.number().int().min(0), claimsKept: z.number().int().min(0), claimsDropped: z.number().int().min(0), skipped: z.number().int().min(0), endWord: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/u).optional() }).strict(),
  }).strict().optional(),
  freshness: WikiFreshnessSchema,
  agents: z.object({ on: z.boolean() }).strict(),
  /** Batch WIKI-AUTO-SWITCH: the project's switch for the automatic build and upkeep, the words Code gives it, and who may change it. Absent on an install whose Code is older: the drawer then shows no such switch. */
  autoSwitch: z.object({ on: z.boolean(), label: sentence(200), who: sentence(200) }).strict().optional(),
  upkeep: z.object({ on: z.boolean(), ran: z.boolean(), reason: sentence(300).optional() }).strict(),
  auto: z.object({ state: z.enum(WIKI_AUTO_STATES), reason: sentence(300).optional(), at: isoTime.optional() }).strict(),
  estimate: WikiEstimateSchema,
  readers: z.literal(WIKI_READERS_LINE),
}).strict();
export type WikiSettingsResponse = z.infer<typeof WikiSettingsResponseSchema>;
