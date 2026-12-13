// The company's generic Connections cards (CONNECTIONS-CLOUD; Code `GET`/`PUT`/`DELETE /v1/app/company/connections[/<connector>]` through Cloud). Code decides who may; this client only asks.
// A pasted credential goes out in ONE PUT body and nowhere else: the request is never retried or stored, and a refusal is shown in Code's own words only when they are safe to show (chosen by the error's code).
import { useMemo } from "react";
import type { z } from "zod";
import { CONNECTIONS_PATH, CONNECTION_CODE_KEYS, CONNECTION_WORDS, ConfirmLinkResultReaderSchema, ConnectBodySchema, ConnectResultReaderSchema, ConnectionLinkReaderSchema, ConnectionsViewReaderSchema, DisconnectResultReaderSchema, connectionLinkConfirmPath, connectionLinkPath, connectionPath, type ConnectBody } from "@agentx/contracts/web";
import type { ConnectionCard, ConnectResult } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

export type { ConnectionCard, ConnectionField, ConnectionLink, ConnectResult } from "@agentx/contracts/web";
type ReadCard = z.output<typeof ConnectionsViewReaderSchema>["cards"][number];
type ReadResult = z.output<typeof ConnectResultReaderSchema>;

/**
 * A card as Code sent it, in the shape the screen draws. A state a newer Code adds reads as `unavailable` (never guessed), and a way to connect it adds reads as a redirect with no host, which this screen draws no control for.
 */
export function cardOf(card: ReadCard): ConnectionCard {
 const { state, connect } = card;
 return { ...card, state: state === "unknown" ? "unavailable" : state, connect: connect.kind === "form" || connect.kind === "redirect" || connect.kind === "install" ? connect : { kind: "redirect", host: "" } } as ConnectionCard;
}
/** A connect's answer; an outcome a newer Code adds reads as `connected`. */
export const resultOf = (result: ReadResult): ConnectResult => ({ ...result, outcome: result.outcome === "reconnected" ? "reconnected" : "connected" });
const NEVER = { retry: "never" } as const;

export function createConnectionsApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: async () => (await api.get(CONNECTIONS_PATH, ConnectionsViewReaderSchema)).cards.map(cardOf),
  connect: async (connector: string, body: ConnectBody) => resultOf(await api.sendAnswer("PUT", connectionPath(connector), ConnectBodySchema.parse(body), ConnectResultReaderSchema, NEVER)),
  disconnect: (connector: string) => api.sendAnswer("DELETE", connectionPath(connector), undefined, DisconnectResultReaderSchema, NEVER),
  /** The person's OWN link to their account in the source (Jira first), and the press that confirms a link an admin made. Code reads the person from the sign-in: nothing but the connector is sent. */
  link: async (connector: string) => api.get(connectionLinkPath(connector), ConnectionLinkReaderSchema),
  confirmLink: (connector: string) => api.sendAnswer("POST", connectionLinkConfirmPath(connector), undefined, ConfirmLinkResultReaderSchema, NEVER),
 };
}
export function useConnectionsApi() { const host = useAppHost(); return useMemo(() => createConnectionsApi(host), [host]); }

/** Cloud says this Rovara's Code does not serve the route yet (501), or Code's own unknown-route 404: the section is then left out, with no alert and no control. */
export const connectionsAbsent = (error: unknown) => error instanceof ApiError && (error.code === "NOT_ON_CODE_YET" || error.status === 501 || error.status === 404);
/** Text that looks like a token of the tools Rovara connects to. */
const TOKEN_SHAPED = /\bgh[pousr]_[A-Za-z0-9]{6,}|github_pat_[A-Za-z0-9_]{6,}|\bnpm_[A-Za-z0-9]{6,}|\bATATT[A-Za-z0-9_=-]{6,}|\bxox[a-z]-[A-Za-z0-9-]{6,}/u;
/**
 * A refusal's words: Code's own, as given, when the error's code is one whose words Code wrote for a person and they carry no credential (not a value just sent, not token-shaped text);
 * a lost connection's fixed sentence; otherwise Cloud's fixed "couldn't be read or changed" words. Never the server's other text.
 */
export function connectionWords(error: unknown, sent: readonly string[] = []): string {
 if (!(error instanceof ApiError)) return CONNECTION_WORDS.unavailable;
 if (error.code === "NETWORK_ERROR") return error.message;
 const known = (CONNECTION_CODE_KEYS as readonly string[]).includes(error.code) || error.code === "NOT_ON_CODE_YET";
 const safe = error.message !== "" && !TOKEN_SHAPED.test(error.message) && !sent.some((value) => value.length >= 12 && error.message.includes(value));
 return known && safe ? error.message : CONNECTION_WORDS.unavailable;
}
export const connectionsKey = (scope: readonly string[]) => ["admin", "connections", ...scope] as const;
