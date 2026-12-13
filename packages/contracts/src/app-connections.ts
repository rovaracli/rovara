// CONNECTIONS-CLOUD (design CONNECTOR-FRAMEWORK-DESIGN-1213 section 3.9): the company's Connections cards for every source connector that is not one of the three hand-built rows (Jira first), as the web app sees them.
//
// Code sends one CARD per registered source: the manifest's facts (its name, what it calls its parts, how a person connects, the fields of a connect form) and the live status (working, needs reconnecting, not connected, or
// unavailable), plus what THIS reader may do. The screen draws what the card says and nothing per source: a new source is a manifest in Code, never new screen code here. The card carries no secret; a connect form's `secret`
// field goes out once in the PUT and never comes back.
//
// Code's own schema is `connectionCardOf` in its `contracts/src/source-connection.ts`. Cloud keeps its OWN reader of it (this file) so that a newer Code that adds a field, a state or a way to connect still reads
// (an unknown state reads as `unavailable`, an unknown way to connect draws no button); `tests/contract/app-connections-contract.test.ts` checks it against the cards Code's package makes when that package has them.
//
//   GET    /v1/app/company/connections               any live company member   -> { cards: [one per source] }
//   PUT    /v1/app/company/connections/<connector>   live owner or admin       { fields: { <field id>: <value> } }  -> { outcome, site?, webhook? }   (checked live BEFORE anything is saved)
//   DELETE /v1/app/company/connections/<connector>   live owner                -> { disconnected: true, tenant? }
//   GET    /v1/app/company/connections/jira/link             any live company member   -> { linked: false } or { linked: true, accountId, display, via, confirmed, linkedAt }   (the person's OWN Jira link; Code `GET /v1/dev/company/sources/jira/link`)
//   POST   /v1/app/company/connections/jira/link/confirm     any live company member   (no body) -> { confirmed: true, already }   (the person confirms their OWN link that an admin made; Code `POST .../jira/link/confirm`)
import { z } from "zod";
import { forwardReader } from "./forward-reader.js";

/** The path the app calls (Cloud's server forwards it to Code's route of the same path). */
export const CONNECTIONS_PATH = "/v1/app/company/connections" as const;
export const connectionPath = (connector: string): string => `${CONNECTIONS_PATH}/${encodeURIComponent(ConnectionConnectorIdSchema.parse(connector))}`;

/** The same short lower-case shape as Code's source connector ids. */
export const ConnectionConnectorIdSchema = z.string().regex(/^[a-z][a-z0-9_-]{0,31}$/u);
export const ConnectionFieldIdSchema = z.string().regex(/^[a-z][a-zA-Z0-9]{0,31}$/u);
export const CONNECTION_STATES = ["working", "needs_reconnect", "disconnected", "unavailable"] as const;
export type ConnectionState = (typeof CONNECTION_STATES)[number];

/** Connect forms Cloud will draw: at most this many fields, each value at most this long (a token is the longest). */
export const CONNECTION_FIELDS_MAX = 6;
export const CONNECTION_VALUE_MAX = 4_096;

/** One field of a connect form, from the manifest. `secret` is masked and never echoed; `pattern` is the manifest's own check, run here only to say what is wrong before anything is sent. */
export const ConnectionFieldSchema = z.object({
  id: ConnectionFieldIdSchema,
  label: z.string().min(1).max(60),
  kind: z.enum(["text", "secret", "url"]),
  help: z.string().max(600).optional(),
  pattern: z.string().max(200).optional(),
});
export type ConnectionField = z.infer<typeof ConnectionFieldSchema>;

const HostSchema = z.string().max(253);
export const ConnectionCardSchema = z.object({
  connector: ConnectionConnectorIdSchema,
  /** The one display name: "Jira". */
  label: z.string().min(1).max(40),
  /** What the tool calls its parts, for sentences: a Jira "site" holds "projects". */
  nouns: z.object({ tenant: z.string().max(30), container: z.string().max(30), item: z.string().max(30).optional() }),
  state: z.enum(CONNECTION_STATES),
  /** The workspace or site connected, as people know it. */
  tenant: z.object({ id: z.string().max(200), label: z.string().max(200) }).optional(),
  connectedAt: z.string().max(40).optional(),
  checkedAt: z.string().max(40).optional(),
  /** One fixed sentence of Code's own when the connection needs attention. */
  notice: z.string().max(1_000).optional(),
  /** How a person connects: a form of fields (typed here), a redirect to the tool, or an install from the tool. Only a form is drawn by this screen; a redirect or install source keeps its own route. */
  connect: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("form"), fields: z.array(ConnectionFieldSchema).max(CONNECTION_FIELDS_MAX), scopes: z.array(z.string().max(120)).max(30).optional() }),
    z.object({ kind: z.literal("redirect"), host: HostSchema }),
    z.object({ kind: z.literal("install"), host: HostSchema }),
  ]),
  /** Present only when the admin must paste an address into the tool, and only on the answer that made the connection. */
  webhook: z.object({ address: z.string().max(500) }).optional(),
  /** What THIS reader may do. The screen draws only what is allowed; Cloud and Code check again on every call. */
  may: z.object({ connect: z.boolean(), disconnect: z.boolean(), mapProjects: z.boolean() }),
  /** Named extra rows a screen keeps by hand for this source. A source that names any is drawn by its own row, not here. */
  custom: z.array(z.string().max(60)).max(8),
  docsPath: z.string().max(200),
});
export type ConnectionCard = z.infer<typeof ConnectionCardSchema>;
export const ConnectionsViewSchema = z.object({ cards: z.array(ConnectionCardSchema).max(32) });
export type ConnectionsView = z.infer<typeof ConnectionsViewSchema>;

/** `PUT`: connect or reconnect. Exactly the form's fields; nothing else is sent (no company, person or role). */
export const ConnectBodySchema = z.object({ fields: z.record(ConnectionFieldIdSchema, z.string().min(1).max(CONNECTION_VALUE_MAX)).refine((fields) => { const count = Object.keys(fields).length; return count >= 1 && count <= CONNECTION_FIELDS_MAX; }) }).strict();
export type ConnectBody = z.infer<typeof ConnectBodySchema>;

/**
 * What a connect answers. `webhook` (the address to paste and the signing secret) comes ONCE, only for a source whose setup asks the admin to paste it; the page shows it and keeps it nowhere else.
 */
export const ConnectResultSchema = z.object({
  outcome: z.enum(["connected", "reconnected"]),
  site: z.string().max(200).optional(),
  webhook: z.object({ address: z.string().max(500), secret: z.string().max(200).optional() }).optional(),
});
export type ConnectResult = z.infer<typeof ConnectResultSchema>;
export const DisconnectResultSchema = z.object({ disconnected: z.literal(true), tenant: z.string().max(200).optional() });
export type DisconnectResult = z.infer<typeof DisconnectResultSchema>;

export const ConnectionsViewReaderSchema = forwardReader(ConnectionsViewSchema);
export const ConnectResultReaderSchema = forwardReader(ConnectResultSchema);
export const DisconnectResultReaderSchema = forwardReader(DisconnectResultSchema);

/**
 * The person's OWN link to their account in the source (Jira first; Code `GET /v1/dev/company/sources/jira/link`). An admin may match a Jira account to a member; that link serves intake and attribution but cannot decide (approve, reject, answer, merge,
 * stop from a ticket comment) until the member says it is theirs: `confirmed` is false for such a link, and true for one the member made or confirmed. Code sends no secret and no other member's link.
 */
export const LINKED_CONNECTORS: readonly string[] = ["jira"];
export const ConnectionLinkSchema = z.object({
  linked: z.boolean(),
  accountId: z.string().min(1).max(200).optional(),
  display: z.string().max(200).optional(),
  via: z.enum(["self", "admin"]).optional(),
  confirmed: z.boolean().optional(),
  linkedAt: z.string().max(40).optional(),
});
export type ConnectionLink = z.infer<typeof ConnectionLinkSchema>;
export const ConfirmLinkResultSchema = z.object({ confirmed: z.literal(true), already: z.boolean().optional() });
export type ConfirmLinkResult = z.infer<typeof ConfirmLinkResultSchema>;
export const ConnectionLinkReaderSchema = forwardReader(ConnectionLinkSchema);
export const ConfirmLinkResultReaderSchema = forwardReader(ConfirmLinkResultSchema);
/** The path the app calls for the person's own link, and for confirming it. */
export const connectionLinkPath = (connector: string): string => `${connectionPath(connector)}/link`;
export const connectionLinkConfirmPath = (connector: string): string => `${connectionLinkPath(connector)}/confirm`;

/** The sources whose card is drawn by their own hand-built row (people, channels, teams, re-approval), so the generic list never draws them twice. A source is added here only when its row stays. */
export const HAND_BUILT_CONNECTORS: readonly string[] = ["slack", "linear"];

/** Cloud's own fixed words. Code's own refusal words are shown as Code gave them, chosen by the error's code. */
export const CONNECTION_WORDS = Object.freeze({
  notAdmin: "Only a company owner or admin can connect a source.",
  notOwner: "Only a company owner can disconnect a source.",
  invalid: "That request isn't in the shape this page sends.",
  notYet: "This connection isn't available on this Rovara yet.",
  unavailable: "The connection couldn't be read or changed just now. Try again.",
  /** The member's own Jira link that an admin made, not yet confirmed (JOURNEY: CONNECTORS 1213). */
  confirmNeeded: "An admin linked your Jira account to you. Until you confirm it is yours, Rovara can use it to attribute work to you, but approvals, rejections, answers, merges and stops written in a Jira comment are not taken from it.",
  confirmButton: "Confirm this link",
  confirmedDone: "Confirmed. A decision you write in a Jira comment from this account now counts.",
});
/** The codes whose words Code wrote for a person (and Cloud passes on as given). Any other code reads as `unavailable`. */
export const CONNECTION_CODE_KEYS = ["CONFIG_INVALID", "FORBIDDEN", "NOT_FOUND", "RUNTIME_UNAVAILABLE", "AUDIT_UNAVAILABLE"] as const;
