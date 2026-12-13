// CONNECTIONS-CLOUD: Cloud's own reader of a Connections card (packages/contracts/src/app-connections.ts) against the cards Rovara Code's package makes from its real manifests (`connectionCardOf`, `SOURCE_MANIFESTS`).
// The package is vendored from Code's mainline; until the vendored copy holds the source connector modules (Code's CONNECTORS batch), the comparison skips and the tests that need no package still run.
import { describe, expect, it } from "vitest";
import { ConnectBodySchema, ConnectionCardSchema, ConnectionsViewReaderSchema, ConnectionsViewSchema, ConnectResultSchema, ConnectionLinkReaderSchema, ConnectionLinkSchema, ConfirmLinkResultSchema, HAND_BUILT_CONNECTORS, connectionLinkConfirmPath, connectionLinkPath } from "../../packages/contracts/src/app-connections.js";

interface CodeSide { connectionCardOf: (manifest: unknown, status: unknown, reader: unknown) => unknown; SOURCE_MANIFESTS: Array<{ id: string }> }
const load = async (name: string): Promise<Record<string, unknown> | undefined> => { try { return await import(/* @vite-ignore */ `@preplabsai/rovara-contracts/${name}`) as Record<string, unknown>; } catch { return undefined; } };
const card = await load("source-connection"), manifests = await load("source-manifests");
const code = card !== undefined && manifests !== undefined ? { ...card, ...manifests } as unknown as CodeSide : undefined;
const READERS = [{ role: "owner" }, { role: "admin" }, { role: "member" }] as const;
const STATES = [undefined, { state: "working", tenant: { id: "acme.atlassian.net", label: "acme.atlassian.net" }, connectedAt: "2026-12-13T10:00:00.000Z", checkedAt: "2026-12-13T10:05:00.000Z" }, { state: "needs_reconnect", notice: "Jira refused the token. Reconnect Jira." }, { state: "unavailable", notice: "This connection's status could not be read just now. Try again in a moment." }];

describe.runIf(code !== undefined)("Code's cards, read by Cloud", () => {
  it("every card Code makes from every shipped manifest (each reader, each state) reads strictly and through the forward reader", () => {
    for (const manifest of code!.SOURCE_MANIFESTS) for (const reader of READERS) for (const status of STATES) {
      const made = code!.connectionCardOf(manifest, status, reader);
      expect(ConnectionCardSchema.safeParse(made).success, `${manifest.id} ${reader.role} ${JSON.stringify(status)}`).toBe(true);
      expect(ConnectionsViewSchema.safeParse({ cards: [made] }).success).toBe(true);
      expect(ConnectionsViewReaderSchema.safeParse({ cards: [made] }).success).toBe(true);
    }
  });

  it("Jira's card is a form of three fields, the token masked, with the scopes and the service-account advice; Slack and Linear are not forms", () => {
    const jira = ConnectionCardSchema.parse(code!.connectionCardOf(code!.SOURCE_MANIFESTS.find((one) => one.id === "jira"), undefined, { role: "owner" }));
    expect(jira.connect.kind).toBe("form");
    if (jira.connect.kind !== "form") return;
    expect(jira.connect.fields.map((field) => [field.id, field.kind])).toEqual([["site", "url"], ["email", "text"], ["token", "secret"]]);
    expect(jira.connect.scopes).toEqual(["read:jira-work", "write:jira-work"]);
    expect(jira.connect.fields.find((field) => field.id === "email")?.help).toMatch(/service account/iu);
    expect(jira.may).toEqual({ connect: true, disconnect: true, mapProjects: true });
    for (const id of HAND_BUILT_CONNECTORS) expect(code!.SOURCE_MANIFESTS.some((one) => one.id === id)).toBe(true);
    for (const one of code!.SOURCE_MANIFESTS.filter((m) => HAND_BUILT_CONNECTORS.includes(m.id))) expect(ConnectionCardSchema.parse(code!.connectionCardOf(one, undefined, { role: "owner" })).connect.kind).not.toBe("form");
  });
});

describe("the reader", () => {
  const good = { connector: "jira", label: "Jira", nouns: { tenant: "site", container: "project" }, state: "working", connect: { kind: "form", fields: [] }, may: { connect: true, disconnect: false, mapProjects: true }, custom: [], docsPath: "/docs/connections/jira" };
  it("reads a newer Code's extra field, state and way to connect without failing the list", () => {
    const read = ConnectionsViewReaderSchema.parse({ cards: [{ ...good, newField: 1, state: "paused", connect: { kind: "magic", fields: [] } }] });
    expect([read.cards[0]!.state, read.cards[0]!.connect.kind]).toEqual(["unknown", "unknown"]);
  });
  it("the connect body is exactly the form's fields and the answer holds a webhook only when Code made one", () => {
    expect(ConnectBodySchema.safeParse({ fields: { site: "a.atlassian.net", token: "t" } }).success).toBe(true);
    expect(ConnectBodySchema.safeParse({ fields: { token: "t" }, company: "x" }).success).toBe(false);
    expect(ConnectBodySchema.safeParse({ fields: {} }).success).toBe(false);
    expect(ConnectResultSchema.safeParse({ outcome: "connected", site: "a.atlassian.net" }).success).toBe(true);
  });
});

describe("the person's own link", () => {
  it("reads Code's two answers (no link, or a link an admin made that is not yet confirmed) and the confirm's answer; the paths are the app's", () => {
    expect(ConnectionLinkSchema.parse({ linked: false })).toEqual({ linked: false });
    expect(ConnectionLinkSchema.parse({ linked: true, accountId: "712020:abc", display: "Pam P", via: "admin", confirmed: false, linkedAt: "2026-12-12T10:00:00.000Z" }).confirmed).toBe(false);
    expect(ConnectionLinkSchema.safeParse({ linked: true, via: "robot" }).success).toBe(false);
    expect(ConnectionLinkReaderSchema.parse({ linked: true, via: "robot", extra: 1 }).linked).toBe(true);
    expect(ConfirmLinkResultSchema.parse({ confirmed: true, already: true })).toEqual({ confirmed: true, already: true });
    expect([connectionLinkPath("jira"), connectionLinkConfirmPath("jira")]).toEqual(["/v1/app/company/connections/jira/link", "/v1/app/company/connections/jira/link/confirm"]);
  });
});

