import { GetCommand, TransactGetCommand, type TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { describe, expect, it } from "vitest";
import { DynamoPublicAccess, networkBucket } from "../../packages/cloud-server/src/public-access.js";

const now = new Date("2026-12-24T18:14:00Z");
const a = "org_plg1aaaaaaaaaaaaaaaa", b = "org_inv1bbbbbbbbbbbbbbbb";
const policy = "COMPANY#PUBLIC_POLICY/V1", lifetime = "PUBLIC_GRANTS#V1/TOTAL", day = "PUBLIC_GRANTS#V1/2026-12-24";
type Row = Record<string, unknown>;
const key = (row: Row) => String(row.pk) + "/" + String(row.sk);

/** Accept all conditions before changing any rows. A loser must re-read both counters. */
function fixture(total = 0, today = 0) {
  const rows = new Map<string, Row>([[policy, { version: 1, grants: true, runs: true }], [lifetime, { total, ...(today ? { lastDay: "2026-12-24", dailyCount: today } : {}) }]]);
  if (today) rows.set(day, { total: today });
  const db = { async send(command: GetCommand | TransactGetCommand | TransactWriteCommand) {
    if (command instanceof GetCommand) {
      expect(command.input.ConsistentRead).toBe(true);
      return { Item: rows.get(key(command.input.Key!)) };
    }
    if (command instanceof TransactGetCommand) {
      return { Responses: command.input.TransactItems!.map(({ Get }) => ({ Item: rows.get(key(Get!.Key!)) })) };
    }
    const writes = command.input.TransactItems!;
    for (const { Put, ConditionCheck } of writes) {
      const current = rows.get(key(Put?.Item ?? ConditionCheck!.Key!));
      const ok = Put ? Put.ConditionExpression === "attribute_not_exists(pk)" ? !current :
        Put.ConditionExpression === "#n = :before" && current?.total === Put.ExpressionAttributeValues?.[":before"]
        : ConditionCheck!.Key!.sk === "V1" ? current?.grants === true && current.runs === true :
        current?.companyId === ConditionCheck!.ExpressionAttributeValues?.[":holder"];
      if (!ok) throw Object.assign(new Error("condition"), { name: "TransactionCanceledException", CancellationReasons: [{ Code: "ConditionalCheckFailed" }] });
    }
    for (const { Put } of writes) if (Put) rows.set(key(Put.Item!), Put.Item!);
    return {};
  } };
  return { rows, gate: new DynamoPublicAccess(db, "companies") };
}

describe("trial allocation", () => {
  it("awards exactly $50 once across both paths and keeps the original holder", async () => {
    const { gate, rows } = fixture();
    const results = await Promise.all([gate.grant(a, 1, 2, now, "verified"), gate.grant(b, 1, 3, now, "verified")]);
    expect([...results].sort()).toEqual(["granted", "used"]);
    const winner = results[0] === "granted" ? a : b, loser = winner === a ? b : a;
    expect(await gate.grant(winner, 1, 4, now, "verified")).toBe("held");
    expect(await gate.grant(winner, 2, 4, now, "verified")).toBe("mismatch");
    expect(await gate.status(winner, now)).toBe("granted");
    expect(await gate.status(loser, now)).toBe("used");
    expect(rows.get(lifetime)?.total).toBe(1);
    expect(rows.get(day)?.total).toBe(1);
    expect(rows.get("COMPANY#" + winner + "/ROVARA_AI_ALLOWANCE")?.allowanceUsdMicros).toBe(50_000_000);
    expect(rows.has("COMPANY#" + loser + "/ROVARA_AI_ALLOWANCE")).toBe(false);
    rows.delete("GITHUBTRIAL#1/TRIAL");
    await expect(gate.status(loser, now)).rejects.toThrow();
    await expect(gate.grant(loser, 1, 3, now, "verified")).rejects.toThrow();
    await expect(gate.status(winner, now)).rejects.toThrow();
    await expect(gate.grant(winner, 1, 2, now, "verified")).rejects.toThrow();
  });
  it("a code with a non-GitHub identity can only choose BYOK, without a claim or counter change", async () => {
    const { gate, rows } = fixture();
    await expect(gate.grant(a, 5, 2, now, "byok")).rejects.toThrow();
    expect(await gate.grant(b, 5, 2, now, "byok")).toBe("byok");
    expect(await gate.grant(b, 5, 2, now, "verified")).toBe("byok");
    expect(await gate.status(b, now)).toBe("byok");
    expect(rows.has("GITHUBTRIAL#5/TRIAL")).toBe(false);
    expect(rows.get(lifetime)?.total).toBe(0);
  });
  it.each([[39, 9], [19, 19]])("cannot allocate the final place twice at %i lifetime and %i daily", async (total, today) => {
    const { gate, rows } = fixture(total, today);
    const results = await Promise.all([gate.grant(a, 1, 2, now, "verified"), gate.grant(b, 2, 3, now, "verified")]);
    expect([...results].sort()).toEqual(["capacity", "granted"]);
    expect(rows.get(lifetime)?.total).toBe(total + 1);
    expect(rows.get(day)?.total).toBe(today + 1);
    expect(await gate.status(undefined, new Date("2026-12-25T00:00Z"))).toBe(total === 39 ? "capacity" : "pending");
  });
  it("pauses instead of issuing more grants after a daily counter disappears or the clock rolls back", async () => {
    const { gate, rows } = fixture(20, 20);
    rows.delete(day);
    expect(await gate.grant(a, 1, 2, now, "verified")).toBe("pending");
    expect(await gate.status(undefined, new Date("2026-12-23T00:00Z"))).toBe("paused");
    expect(await gate.grant(a, 1, 2, new Date("2026-12-25T00:00Z"), "verified")).toBe("granted");
    expect((await gate.status(undefined, now))).toBe("paused");
  });
  it("holds on corrupt or missing policy and counters, and pauses runs independently", async () => {
    const { gate, rows } = fixture();
    for (const k of [policy, lifetime, day]) {
      const old = rows.get(k);
      rows.set(k, { total: -1 });
      expect(await gate.grant(a, 1, 2, now, "verified")).toBe("pending");
      rows.delete(k);
      if (old) {
        expect(await gate.grant(a, 1, 2, now, "verified")).toBe("pending");
        rows.set(k, old);
      }
    }
    expect(await gate.grant(a, 1, 2, now, "verified")).toBe("granted");
    rows.set(policy, { version: 1, grants: false, runs: true });
    expect(await gate.status(a, now)).toBe("granted");
    rows.delete(policy);
    expect(await gate.status(a, now)).toBe("paused");
  });
});

describe("trusted network", () => {
  it("uses an opaque network key and groups IPv6 addresses by /64", () => {
    expect(networkBucket("::1", "key")).toBe(networkBucket("0:0:0:0:0:0:0:2", "key"));
    expect(networkBucket("2001:db8::1", "key")).toBe(networkBucket("2001:db8:0:0:2::1", "key"));
    expect(networkBucket("127.0.0.1", "key")).not.toContain("127.");
    expect(networkBucket("127.0.0.1, 203.0.113.1", "key")).toBeUndefined();
    expect(networkBucket("::1", undefined)).toBeUndefined();
  });
  it("requires fresh authentication after ten distinct requests, defers above thirty, and counts replays once", async () => {
    const { gate } = fixture();
    const check = (i: number, at = now) => gate.network("network", "person", String(i), at.toISOString(), now);
    for (let i = 0; i < 30; i++) expect(await check(i)).toBe(i < 10 ? "ok" : "challenge");
    expect(await check(11)).toBe("challenge");
    expect(await check(11, new Date(now.getTime() + 1))).toBe("ok");
    expect(await check(30)).toBe("limited");
  });
});
