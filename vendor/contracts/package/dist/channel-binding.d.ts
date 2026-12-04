import { z } from "zod";
import { type OrgId, type OrgKey } from "./company-scope.js";
import { type SlackChannelBinding } from "./slack.js";
/**
 * Spec 062 FR-010: a channel's space bound to a project. Slack bindings keep their stored keys and attributes
 * (`SLACK_BINDING#<team>` / `CHANNEL#<channel>`, `teamId`, `channelId`), so no row moves; other channels use
 * `BINDING#<channel>/<tenant>` / `SPACE#<space>`.
 */
/** Where a binding applies: a channel's space within a tenant. */
export declare const ChannelSpaceRefSchema: z.ZodObject<{
    channel: z.ZodString;
    tenant: z.ZodString;
    space: z.ZodString;
}, z.core.$strict>;
export type ChannelSpaceRef = z.infer<typeof ChannelSpaceRefSchema>;
export declare const ChannelBindingSchema: z.ZodObject<{
    channel: z.ZodString;
    tenant: z.ZodString;
    space: z.ZodString;
    projectName: z.ZodString;
    updatedAt: z.ZodString;
}, z.core.$strict>;
export type ChannelBinding = z.infer<typeof ChannelBindingSchema>;
/**
 * The partition holding a tenant's bindings on one channel, for a query. A Slack team is used as given, as today, so
 * an unset or malformed team finds nothing rather than throwing; another channel's tenant must be a valid ID, so the
 * `<channel>/<tenant>` partition is unambiguous.
 */
export declare function channelBindingPartition(channel: string, tenant: string): string;
/** The sort-key prefix of every binding on a channel, for listing a tenant's bindings. */
export declare function channelBindingSortPrefix(channel: string): string;
/** The state-table key of one space's binding. */
export declare function channelBindingKey(ref: ChannelSpaceRef): {
    pk: string;
    sk: string;
};
/**
 * Decisions 45.6 and 45.5a: the same binding key under the company scope (`ORG#<orgId>#...`), the layout Cloud and Code share. For Slack it equals
 * `slackBindingKey(orgId, team, channel)` in org-scoped-keys.ts; another channel's binding sits under the same scope. The unscoped functions above are
 * public's stored layout (phase 2) and stay until the broker's call sites move to these in lane L6.
 */
export declare function orgChannelBindingPartition(orgId: OrgId, channel: string, tenant: string): string;
export declare function orgChannelBindingKey(orgId: OrgId, ref: ChannelSpaceRef): OrgKey;
/** Whether a stored row's key is exactly `ref`'s binding key. Never throws: a malformed `ref` is simply not a match. */
export declare function isChannelBindingKeyOf(item: {
    pk?: unknown;
    sk?: unknown;
}, ref: ChannelSpaceRef): boolean;
/** The entity type a binding row is stored with: `SLACK_BINDING` for Slack, as today. */
export declare function channelBindingEntityType(channel: string): string;
export declare function channelBindingFromSlack(binding: SlackChannelBinding): ChannelBinding;
export declare function slackBindingOf(binding: ChannelBinding): SlackChannelBinding;
/** A binding's stored attributes besides its key. Slack keeps `teamId` and `channelId`; other channels store the neutral fields. */
export declare function channelBindingAttributes(binding: ChannelBinding): Record<string, string>;
/**
 * The binding a stored row holds for `ref`; undefined when there is no row. A row that is malformed or names another
 * space throws, as reading a Slack binding does today, so a corrupt row is an error rather than "not bound".
 * Extra stored attributes (`pk`, `sk`, `updatedBy`, an old `projectRevision`) are ignored.
 */
export declare function readChannelBindingItem(ref: ChannelSpaceRef, item: Record<string, unknown> | undefined): ChannelBinding | undefined;
