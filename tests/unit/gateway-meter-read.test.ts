// Cost report slice A6: the read-only reader of the model gateway's person-month meter rows. Exact keys built from the caller's company (so another
// company's row is never asked for), every returned row checked against what was asked, nothing written, and a row that does not read fails the read.
import { describe, expect, it } from "vitest";
import { BatchGetCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { DynamoGatewayMeterReader, meterPartition, personMonthSort } from "../../packages/cloud-server/src/index.js";

const ISS = "https://code.example.test/v1/auth";
const A = "org_aaaaaaaaaaaaaaaaaaaa";
const B = "org_bbbbbbbbbbbbbbbbbbbb";
const P = (n: number) => n.toString(16).padStart(64, "0");
const TABLE = "gateway-meter";

type Row = Record<string, unknown>;
const companyRow = (company = A, month = "2026-11", over: Row = {}): Row => ({ pk: meterPartition(ISS, company), sk: `ROW#${JSON.stringify(["company", month])}`, item: "company", company, spentMicros: 0, ...over });
const meterRow = (company: string, person: string, month: string, spentMicros: unknown, over: Row = {}): Row => ({ pk: meterPartition(ISS, company), sk: personMonthSort(person, month), item: "person", company, spentMicros, estimatedMicros: 0, reservedMicros: 0, committed: 0, overrun: false, ...over });
/** A fake DocumentClient over a table of rows. It records every command and refuses anything but BatchGet. */
function fake(rows: Row[], options: { unprocessedOnce?: boolean; neverFinish?: boolean; extra?: Row[]; noPartition?: boolean } = {}) {
  const commands: Array<{ name: string; input: BatchGetCommand["input"] }> = [];
  let first = true;
  const db = {
    async send(command: unknown) {
      if (!(command instanceof BatchGetCommand)) throw new Error("a write or another read was sent");
      commands.push({ name: command.constructor.name, input: command.input });
      const table = command.input.RequestItems![TABLE]!;
      const keys = table.Keys as Array<{ pk: string; sk: string }>;
      if (keys.length > 100) throw new Error("more than 100 keys");
      if (new Set(keys.map((key) => key.pk + key.sk)).size !== keys.length) throw new Error("duplicate keys");
      const stored = options.noPartition === true ? rows : [companyRow(), ...rows];
      const found = keys.flatMap((key) => stored.filter((row) => row["pk"] === key.pk && row["sk"] === key.sk));
      if (options.neverFinish === true) return { Responses: { [TABLE]: [] }, UnprocessedKeys: { [TABLE]: { Keys: keys } } };
      if (options.unprocessedOnce === true && first && keys.length > 1) { first = false; return { Responses: { [TABLE]: found.slice(0, 1) }, UnprocessedKeys: { [TABLE]: { Keys: keys.slice(1) } } }; }
      return { Responses: { [TABLE]: [...found, ...(options.extra ?? [])] } };
    },
  };
  return { db: db as never, commands };
}

describe("DynamoGatewayMeterReader", () => {
  it("asks for exactly this company's person-month rows with consistent reads, and returns spend by person (a missing row is absent)", async () => {
    const f = fake([meterRow(A, P(1), "2026-11", 2_500_000), meterRow(B, P(1), "2026-11", 99_000_000), meterRow(A, P(1), "2026-10", 7_000_000)]);
    const read = await new DynamoGatewayMeterReader(f.db, TABLE, ISS).monthSpend(A, "2026-11", [P(1), P(2)]);
    expect([...read]).toEqual([[P(1), 2_500_000]]);
    const keys = f.commands[1]!.input.RequestItems![TABLE]!;
    expect(keys.ConsistentRead).toBe(true);
    expect(keys.Keys).toEqual([{ pk: `CO#${JSON.stringify([ISS, A])}`, sk: `ROW#${JSON.stringify(["person", P(1), "2026-11"])}` }, { pk: `CO#${JSON.stringify([ISS, A])}`, sk: `ROW#${JSON.stringify(["person", P(2), "2026-11"])}` }]);
    expect(JSON.stringify(keys.Keys)).not.toContain(B);
  });
  it("never sends a key for another issuer's company, and splits more than 100 people into batches without a duplicate", async () => {
    const ids = Array.from({ length: 250 }, (_, n) => P(n + 1));
    const f = fake(ids.map((id, n) => meterRow(A, id, "2026-11", (n + 1) * 10_000)));
    const read = await new DynamoGatewayMeterReader(f.db, TABLE, ISS).monthSpend(A, "2026-11", [...ids, ids[0]!]);
    expect(f.commands.map((c) => c.input.RequestItems![TABLE]!.Keys!.length)).toEqual([1, 100, 100, 50]);
    expect(read.size).toBe(250);
    expect(read.get(P(250))).toBe(2_500_000);
  });
  it("sends only reads: a table of rows is never written, scanned or queried", async () => {
    const f = fake([meterRow(A, P(1), "2026-11", 1)]);
    await new DynamoGatewayMeterReader(f.db, TABLE, ISS).monthSpend(A, "2026-11", [P(1)]);
    expect(f.commands.every((c) => c.name === "BatchGetCommand")).toBe(true);
  });
  it("retries keys DynamoDB left unprocessed, and gives up (an error, never a partial answer) when they never finish", async () => {
    const rows = [meterRow(A, P(1), "2026-11", 1_000_000), meterRow(A, P(2), "2026-11", 2_000_000)];
    const retried = fake(rows, { unprocessedOnce: true });
    expect([...await new DynamoGatewayMeterReader(retried.db, TABLE, ISS).monthSpend(A, "2026-11", [P(1), P(2)])].sort()).toEqual([[P(1), 1_000_000], [P(2), 2_000_000]]);
    expect(retried.commands.length).toBe(3);
    await expect(new DynamoGatewayMeterReader(fake(rows, { neverFinish: true }).db, TABLE, ISS).monthSpend(A, "2026-11", [P(1)])).rejects.toThrow("meter unavailable");
  });
  it("refuses a row that is not exactly the one asked for", async () => {
    const good = meterRow(A, P(1), "2026-11", 5);
    const cases: Row[] = [
      { ...good, company: B }, { ...good, item: "project" }, { ...good, item: undefined }, { ...good, pk: meterPartition(ISS, B) }, { ...good, pk: meterPartition("https://other.example/v1/auth", A) },
      { ...good, spentMicros: -1 }, { ...good, spentMicros: 1.5 }, { ...good, spentMicros: "5" }, { ...good, spentMicros: undefined }, { ...good, spentMicros: Number.MAX_SAFE_INTEGER + 2 },
    ];
    for (const bad of cases) await expect(new DynamoGatewayMeterReader(fake([], { extra: [bad] }).db, TABLE, ISS).monthSpend(A, "2026-11", [P(1)]), JSON.stringify(bad)).rejects.toThrow("meter unavailable");
    // A row that was not asked for comes back anyway (another person, another company): refused.
    await expect(new DynamoGatewayMeterReader(fake([good], { extra: [meterRow(B, P(9), "2026-11", 1)] }).db, TABLE, ISS).monthSpend(A, "2026-11", [P(1)])).rejects.toThrow("meter unavailable");
  });
  it("refuses a company, month or person that is not in the expected format before anything is sent", async () => {
    const f = fake([]);
    const reader = new DynamoGatewayMeterReader(f.db, TABLE, ISS);
    for (const [company, month, ids] of [["nope", "2026-11", [P(1)]], [A, "2026-13", [P(1)]], [A, "2026-1", [P(1)]], [A, "2026-11", ["abc"]], [A, "2026-11", [`${P(1).slice(0, 63)}"`]]] as const) await expect(reader.monthSpend(company, month, ids)).rejects.toThrow("meter unavailable");
    expect(f.commands).toEqual([]);
    expect(await reader.monthSpend(A, "2026-11", [])).toEqual(new Map());
    expect(() => new DynamoGatewayMeterReader(f.db, "", ISS)).toThrow();
    expect(() => new DynamoGatewayMeterReader(f.db, TABLE, "")).toThrow();
  });
  it("builds the meter's key shape: the partition and row names the gateway's meter writes (its dynamo-meter.ts)", () => {
    expect(meterPartition(ISS, A)).toBe(`CO#${JSON.stringify([ISS, A])}`);
    expect(personMonthSort(P(1), "2026-11")).toBe(`ROW#${JSON.stringify(["person", P(1), "2026-11"])}`);
  });
});

it("reads the company's optional provisional total with the existing exact-key BatchGet and rejects cross-company or invalid rows", async () => {
  const sk = `ROW#${JSON.stringify(["company", "2026-11"])}`;
  const row = { pk: meterPartition(ISS, A), sk, item: "company", company: A, provisionalMicros: 42 };
  const f = fake([row], { noPartition: true });
  expect(await new DynamoGatewayMeterReader(f.db, TABLE, ISS).provisionalTotal(A, "2026-11")).toBe(42);
  expect(f.commands[0]!.input.RequestItems![TABLE]!.Keys).toEqual([{ pk: row.pk, sk }]);
  expect(await new DynamoGatewayMeterReader(fake([{ ...row, provisionalMicros: undefined }], { noPartition: true }).db, TABLE, ISS).provisionalTotal(A, "2026-11")).toBeUndefined();
  for (const bad of [{ ...row, company: B }, { ...row, provisionalMicros: -1 }, { ...row, provisionalMicros: 0.5 }]) await expect(new DynamoGatewayMeterReader(fake([bad], { noPartition: true }).db, TABLE, ISS).provisionalTotal(A, "2026-11")).rejects.toThrow();
});

it("refuses an unverified issuer/partition instead of interpreting every missing person as zero", async () => {
  const f = fake([meterRow(A, P(1), "2026-11", 5)]);
  await expect(new DynamoGatewayMeterReader(f.db, TABLE, "https://wrong.example/v1/auth").monthSpend(A, "2026-11", [P(1)])).rejects.toThrow("meter unavailable");
  await expect(new DynamoGatewayMeterReader(fake([], { noPartition: true }).db, TABLE, ISS).monthSpend(A, "2026-11", [P(1)])).rejects.toThrow("meter unavailable");
  for (const over of [{ company: B }, { item: "person" }, { spentMicros: -1 }, { pk: meterPartition(ISS, B) }]) {
    await expect(new DynamoGatewayMeterReader(fake([companyRow(A, "2026-11", over)], { noPartition: true }).db, TABLE, ISS).monthSpend(A, "2026-11", [P(1)])).rejects.toThrow("meter unavailable");
  }
});

it("reads the company-month totals with exact keys and distinguishes absent rows from foreign, malformed or unfinished reads", async () => {
 const row = companyRow(A, "2026-11", { spentMicros: 20_000_000, estimatedMicros: 4_000_000, reservedMicros: 2_000_000, committed: 22_000_000, provisionalMicros: 1_230_000 });
 const f = fake([row], { noPartition: true });
 expect(await new DynamoGatewayMeterReader(f.db, TABLE, ISS).companyMonth(A, "2026-11")).toEqual({ spentMicros: 20_000_000, reservedMicros: 2_000_000, committed: 22_000_000, provisionalMicros: 1_230_000 });
 expect(f.commands[0]!.input.RequestItems![TABLE]).toEqual({ Keys: [{ pk: meterPartition(ISS, A), sk: `ROW#["company","2026-11"]` }], ConsistentRead: true });
 for (const patch of [{ company: B }, { pk: meterPartition(ISS, B) }, { sk: `ROW#["company","2026-10"]` }, { item: "person" }, { spentMicros: -1 }, { committed: 1.1 }, { reservedMicros: undefined }, { provisionalMicros: -1 }, { spentMicros: Number.MAX_SAFE_INTEGER + 1 }]) {
  await expect(new DynamoGatewayMeterReader(fake([], { noPartition: true, extra: [{ ...row, ...patch }] }).db, TABLE, ISS).companyMonth(A, "2026-11")).rejects.toThrow();
 }
 await expect(new DynamoGatewayMeterReader(fake([], { noPartition: true }).db, TABLE, ISS).companyMonth(A, "2026-11")).resolves.toBeUndefined();
 for (const send of [async () => { throw new Error("read failed"); }, async () => ({})]) {
  await expect(new DynamoGatewayMeterReader({ send } as never, TABLE, ISS).companyMonth(A, "2026-11")).rejects.toThrow();
 }
 await expect(new DynamoGatewayMeterReader(fake([row], { neverFinish: true }).db, TABLE, ISS).companyMonth(A, "2026-11")).rejects.toThrow();
 const reader = new DynamoGatewayMeterReader(fake([row], { noPartition: true }).db, TABLE, ISS);
 await expect(reader.companyMonth("bad", "2026-11")).rejects.toThrow(); await expect(reader.companyMonth(A, "2026-13")).rejects.toThrow();
});

// AI-STORES V3-5c: the stop rows that stop one project, read by exact key (no Scan, no Query), the project's own row and the older company-wide rows.
describe("DynamoGatewayMeterReader.projectStops", () => {
  const stopRow = (sk: string, over: Row = {}, company = A): Row => ({ pk: meterPartition(ISS, company), sk, source: sk.split("#")[1], stopped: true, stoppedAt: 1_800_000_000_000, ...over });
  const product = (source: string, project = "web"): Row => stopRow(`SOURCESTOP#${source}#product#${project}`, { routeClass: "product", pid: project });

  it("asks for exactly this company's project rows and the old company-wide rows of both sources, by key, with consistent reads", async () => {
    const f = fake([]);
    expect(await new DynamoGatewayMeterReader(f.db, TABLE, ISS).projectStops(A, "web")).toEqual([]);
    const keys = (f.commands[0]!.input.RequestItems![TABLE]!.Keys as Array<{ pk: string; sk: string }>);
    expect(keys.map((k) => k.sk).sort()).toEqual(["SOURCESTOP#bedrock_byo", "SOURCESTOP#bedrock_byo#product", "SOURCESTOP#bedrock_byo#product#web", "SOURCESTOP#openrouter", "SOURCESTOP#openrouter#product", "SOURCESTOP#openrouter#product#web"]);
    expect(new Set(keys.map((k) => k.pk))).toEqual(new Set([meterPartition(ISS, A)]));
    expect(f.commands[0]!.input.RequestItems![TABLE]!.ConsistentRead).toBe(true);
    expect(f.commands).toHaveLength(1);
  });

  it("a project stop stops that project only: another project's row is never asked for or counted", async () => {
    const f = fake([product("openrouter", "web"), product("openrouter", "api")], { noPartition: true });
    const reader = new DynamoGatewayMeterReader(f.db, TABLE, ISS);
    expect(await reader.projectStops(A, "web")).toEqual([{ source: "openrouter", scope: "project", stoppedAt: 1_800_000_000_000 }]);
    expect(await reader.projectStops(A, "docs")).toEqual([]);
  });

  it("an older company-wide stop counts for every project, a cleared row (stopped false) counts for none, and another company's row is never read", async () => {
    const f = fake([stopRow("SOURCESTOP#bedrock_byo#product", { routeClass: "product" }), stopRow("SOURCESTOP#openrouter", { stopped: false }), product("openrouter", "web")].slice(0, 2).concat([stopRow("SOURCESTOP#openrouter#product#web", { routeClass: "product", pid: "web" }, B)]), { noPartition: true });
    expect(await new DynamoGatewayMeterReader(f.db, TABLE, ISS).projectStops(A, "web")).toEqual([{ source: "bedrock_byo", scope: "company", stoppedAt: 1_800_000_000_000 }]);
  });

  it("a row that is not exactly the key's (another source, another project, another class, a non-boolean stopped) fails the whole read", async () => {
    for (const over of [{ source: "bedrock_byo" }, { pid: "api" }, { routeClass: "agent" }, { stopped: "yes" }] as Row[]) {
      const f = fake([{ ...product("openrouter"), ...over }], { noPartition: true });
      await expect(new DynamoGatewayMeterReader(f.db, TABLE, ISS).projectStops(A, "web"), JSON.stringify(over)).rejects.toThrow("meter unavailable");
    }
  });

  it("refuses a company or project name that is not the shape, and unprocessed keys fail the read", async () => {
    const reader = new DynamoGatewayMeterReader(fake([]).db, TABLE, ISS);
    await expect(reader.projectStops("not-a-company", "web")).rejects.toThrow("meter unavailable");
    await expect(reader.projectStops(A, "Web Project")).rejects.toThrow("meter unavailable");
    await expect(new DynamoGatewayMeterReader(fake([], { neverFinish: true }).db, TABLE, ISS).projectStops(A, "web")).rejects.toThrow("meter unavailable");
  });
});

// AI-STORES V3-5: the product meter's company-month row (the company ceiling for app AI), one exact GetItem in the ProductMeter table (the only action the web stack may use on it), only where
// that table is configured.
describe("DynamoGatewayMeterReader.productCompanyMonth", () => {
  const PRODUCT = "gateway-product-meter";
  const productRow = (company = A, over: Row = {}): Row => ({ pk: meterPartition(ISS, company), sk: `ROW#${JSON.stringify(["company", "2026-11"])}`, item: "company", company, spentMicros: 7_000_000, reservedMicros: 0, committed: 1, ...over });
  function twoTables(rows: Record<string, Row[]>) {
    const asked: Array<{ name: string; table: string; key: { pk: string; sk: string }; consistent: boolean | undefined }> = [];
    const db = { async send(command: unknown) {
      if (!(command instanceof GetCommand)) throw new Error("only a GetItem may be sent to the ProductMeter table");
      const { TableName: table, Key: key, ConsistentRead } = command.input;
      asked.push({ name: command.constructor.name, table: table!, key: key as { pk: string; sk: string }, consistent: ConsistentRead });
      const found = (rows[table!] ?? []).find((row) => row["pk"] === key!["pk"] && row["sk"] === key!["sk"]);
      return found === undefined ? {} : { Item: found };
    } };
    return { db: db as never, asked };
  }

  it("reads the one company-month key from the product table with one consistent GetItem and nothing else", async () => {
    const t = twoTables({ [PRODUCT]: [productRow(), productRow(B, { spentMicros: 99 })], [TABLE]: [productRow(A, { spentMicros: 1 })] });
    const reader = new DynamoGatewayMeterReader(t.db, TABLE, ISS, PRODUCT);
    expect(reader.readsProductMeter).toBe(true);
    expect(await reader.productCompanyMonth(A, "2026-11")).toEqual({ spentMicros: 7_000_000 });
    expect(t.asked).toEqual([{ name: "GetCommand", table: PRODUCT, key: { pk: meterPartition(ISS, A), sk: `ROW#${JSON.stringify(["company", "2026-11"])}` }, consistent: true }]);
  });

  it("an absent row is no spend yet; a row of another company, kind or shape fails the read", async () => {
    const reader = (rows: Row[]) => new DynamoGatewayMeterReader(twoTables({ [PRODUCT]: rows }).db, TABLE, ISS, PRODUCT);
    expect(await reader([]).productCompanyMonth(A, "2026-11")).toBeUndefined();
    for (const over of [{ company: B }, { item: "person" }, { spentMicros: -1 }, { spentMicros: "7" }, { committed: "x" }] as Row[]) {
      await expect(reader([productRow(A, over)]).productCompanyMonth(A, "2026-11"), JSON.stringify(over)).rejects.toThrow("meter unavailable");
    }
    await expect(reader([]).productCompanyMonth("not-a-company", "2026-11")).rejects.toThrow("meter unavailable");
    await expect(reader([]).productCompanyMonth(A, "2026-13")).rejects.toThrow("meter unavailable");
  });

  it("without a product table it reads nothing and says so", async () => {
    const t = twoTables({});
    for (const reader of [new DynamoGatewayMeterReader(t.db, TABLE, ISS), new DynamoGatewayMeterReader(t.db, TABLE, ISS, "")]) {
      expect(reader.readsProductMeter).toBe(false);
      await expect(reader.productCompanyMonth(A, "2026-11")).rejects.toThrow("meter unavailable");
    }
    expect(t.asked).toEqual([]);
  });
});
