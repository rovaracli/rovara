import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { GetCommand, TransactGetCommand, TransactWriteCommand, type DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

export const isPublicCompany = (id: string) => /^org_(?:plg1|inv1)[a-z0-9]{16}$/u.test(id);
export const PUBLIC_ALLOWANCE = 50_000_000;
const POLICY = { pk: "COMPANY#PUBLIC_POLICY", sk: "V1" };
const positive = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) > 0;
const count = (v: unknown): v is number => positive(v) || v === 0;
const absent = "attribute_not_exists(pk)";
type Row = Record<string, unknown>;
type Key = { pk: string; sk: string };
type NetworkResult = "ok" | "challenge" | "limited";
export type GrantResult = "byok" | "granted" | "held" | "used" | "capacity" | "pending" | "mismatch";
export type PublicStatus = "byok" | "granted" | "used" | "pending" | "capacity" | "paused";
/** One person may open this many distinct create requests an hour. Counted before the shared network, so one person cannot use up a network's hour. */
export const PERSON_REQUESTS_PER_HOUR = 5;
/**
 * Busy tries wait a short random time before they read again, so contenders for the same counters stop meeting in lockstep. Only the wait changes: every try is still the same
 * guarded write, so a lost race never grants. The longest total wait is well inside the function's 30 second limit.
 */
export interface Retry { tries: number; waitMs(attempt: number): number; /** One call gives up once it has been trying this long. */ budgetMs: number }
export const BUSY_RETRY: Retry = { tries: 12, waitMs: attempt => Math.random() * 40 * (attempt + 1), budgetMs: 8_000 };
const pause = (ms: number) => new Promise<void>(resolve => { setTimeout(resolve, ms); });
export interface PublicAccess {
  network(bucket: string, person: string, requestId: string, signedInAt: string, now: Date): Promise<NetworkResult>;
  grant(companyId: string, githubUserId: number, installationId: number, now: Date, mode: "verified" | "byok"): Promise<GrantResult>;
  status(companyId: string | undefined, now: Date): Promise<PublicStatus>;
}

/** Only the viewer-request function may set this header. IPv6 privacy addresses share a /64. */
export function networkBucket(address: string | undefined, secret: string | undefined): string | undefined {
  if (!address || !secret) return undefined;
  const family = isIP(address);
  if (family === 0 || address.includes("%")) return undefined;
  const network = family === 4 ? address : new URL(`https://[${address}]/`).hostname.slice(1, -1)
    .split("::");
  let key = address;
  if (typeof network !== "string") {
    const left = network[0] ? network[0].split(":") : [];
    const right = network[1] ? network[1].split(":") : [];
    key = [...left, ...Array<string>(8 - left.length - right.length).fill("0"), ...right].slice(0, 4).join(":");
  }
  return createHmac("sha256", secret).update("public-create/network/v1/" + key).digest("hex");
}

function busy(error: unknown) {
  const e = error as { name?: string; CancellationReasons?: { Code?: string }[] };
  return e?.name === "TransactionConflictException" || (e?.name === "TransactionCanceledException" &&
    e.CancellationReasons?.some(r => r.Code === "ConditionalCheckFailed" || r.Code === "TransactionConflict"));
}

const isoDate = (v: unknown) => typeof v === "string" && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v;
function validateHolder(holder: Row | undefined, companyId: string, githubUserId: unknown) {
  if (!holder || holder.githubUserId !== githubUserId || typeof holder.companyId !== "string" ||
      !/^org_[0-9a-z]{20}$/u.test(holder.companyId) || holder.companyId === companyId || !isoDate(holder.claimedAt))
    throw new Error("Unreadable GitHub trial");
}

function validateDecision(row: Row, companyId: string, holder?: Row, trial?: Row, amount?: Row) {
  if (row.companyId !== companyId || row.version !== 1 || !positive(row.githubUserId) || !positive(row.installationId) || !isoDate(row.at))
    throw new Error("Unreadable public decision");
  if (row.state === "granted") return validateGrant(row, holder, trial, amount);
  if (trial || amount) throw new Error("Conflicting public funding");
  if (row.state === "used") return validateHolder(holder, companyId, row.githubUserId);
  if (row.state !== "byok" || !companyId.startsWith("org_inv1")) throw new Error("Unreadable grant");
}

function validateGrant(row: Row, holder?: Row, trial?: Row, amount?: Row) {
  if (typeof row.at !== "string" || !Number.isFinite(Date.parse(row.at)) ||
    trial?.companyId !== row.companyId || trial?.githubUserId !== row.githubUserId || trial?.unlockedAt !== row.at ||
    holder?.companyId !== row.companyId || holder?.githubUserId !== row.githubUserId || holder?.claimedAt !== row.at ||
    amount?.companyId !== row.companyId || amount?.allowanceUsdMicros !== PUBLIC_ALLOWANCE || amount.version !== 1 ||
    amount.updatedAt !== row.at || amount.updatedBy !== "system:public-trial") throw new Error("Inconsistent public grant");
}

/** The Companies table already permits conditional PutItem and ConditionCheckItem.
 * No scans, unguarded increments, new broad IAM rights or best-effort grants. */
export class DynamoPublicAccess implements PublicAccess {
  constructor(private readonly db: Pick<DynamoDBDocumentClient, "send">, private readonly table: string, private readonly retry: Retry = BUSY_RETRY) {}
  /** The random wait before the next busy try; past the call's time budget it gives up instead (the caller then reports the same busy error as before). */
  private async wait(attempt: number, since: number) {
    const ms = this.retry.waitMs(attempt);
    if (Date.now() - since + ms > this.retry.budgetMs) throw new Error("Public access busy");
    await pause(ms);
  }
  private async get(key: Key): Promise<Row | undefined> {
    return (await this.db.send(new GetCommand({ TableName: this.table, Key: key, ConsistentRead: true }))).Item;
  }
  // Independent consistent reads can straddle another grant and look like a corrupt ledger.
  private async snapshot(...keys: Key[]): Promise<(Row | undefined)[]> {
    const since = Date.now();
    for (let attempt = 0; attempt < 5; attempt++) {
      if (attempt > 0) await this.wait(attempt - 1, since);
      try {
        const { Responses } = await this.db.send(new TransactGetCommand({
          TransactItems: keys.map(Key => ({ Get: { TableName: this.table, Key } })),
        }));
        if (Responses?.length !== keys.length) throw new Error("Incomplete grant read");
        return Responses.map(response => response.Item);
      } catch (error) { if (!busy(error)) throw error; }
    }
    throw new Error("Grant read busy");
  }
  private put(item: Row, condition = absent, values?: Row) {
    return { Put: { TableName: this.table, Item: item, ConditionExpression: condition,
      ...(values ? { ExpressionAttributeNames: { "#n": "total" }, ExpressionAttributeValues: values } : {}) } };
  }
  private next(key: Key, before: Row | undefined, extra: Row = {}) {
    if (before && !count(before.total)) throw new Error("Unreadable counter");
    return this.put({ ...key, ...extra, total: Number(before?.total ?? 0) + 1 },
      before ? "#n = :before" : absent, before ? { ":before": before.total } : undefined);
  }
  async network(bucket: string, person: string, requestId: string, signedInAt: string, now: Date): Promise<NetworkResult> {
    const hour = Math.floor(now.getTime() / 3_600_000);
    const key = { pk: `PUBLIC_NETWORK#${bucket}#${hour}`, sk: "COUNT" };
    const mine = { pk: `PUBLIC_PERSON#${person}#${hour}`, sk: "COUNT" };
    const intent = { pk: key.pk, sk: `REQUEST#${person}#${requestId}` };
    const expiresAt = (hour + 2) * 3600;
    const since = Date.now();
    for (let i = 0; i < this.retry.tries; i++) {
      if (i > 0) await this.wait(i - 1, since);
      const [seen, previous, own] = await this.snapshot(intent, key, mine);
      if (seen) {
        if (!count(seen.challengeAfter)) throw new Error("Unreadable challenge");
        return seen.challengeAfter === 0 || Date.parse(signedInAt) > seen.challengeAfter ? "ok" : "challenge";
      }
      if (previous && !count(previous.total)) throw new Error("Unreadable network counter");
      if (own && !count(own.total)) throw new Error("Unreadable person counter");
      // A new request by a person who has used up their own hour is refused here, before it counts against the shared network.
      if (Number(own?.total ?? 0) >= PERSON_REQUESTS_PER_HOUR) return "limited";
      const used = Number(previous?.total ?? 0);
      if (used >= 30) return "limited";
      try {
        await this.db.send(new TransactWriteCommand({ TransactItems: [
          this.next(key, previous, { expiresAt }), this.next(mine, own, { expiresAt }), this.put({ ...intent, expiresAt, challengeAfter: used >= 10 ? now.getTime() : 0 }),
        ] }));
        return used >= 10 ? "challenge" : "ok";
      } catch (error) { if (!busy(error)) throw error; }
    }
    throw new Error("Network counter busy");
  }

  private async campaign(now: Date) {
    const lifetime = { pk: "PUBLIC_GRANTS#V1", sk: "TOTAL" };
    const daily = { pk: lifetime.pk, sk: now.toISOString().slice(0, 10) };
    const [policy, cohort, day] = await this.snapshot(POLICY, lifetime, daily);
    // The permanent counter must be seeded once as part of a reviewed launch. Missing never means empty.
    // A missing daily row means "new day" only if the durable cohort receipt agrees.
    const consistent = cohort?.total === 0 ? day === undefined && cohort.lastDay === undefined && cohort.dailyCount === undefined
      : typeof cohort?.lastDay === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(cohort.lastDay) &&
        Number.isFinite(Date.parse(cohort.lastDay)) && new Date(cohort.lastDay).toISOString().slice(0, 10) === cohort.lastDay &&
        positive(cohort.dailyCount) && cohort.dailyCount <= 20 && cohort.dailyCount <= Number(cohort.total) &&
        (cohort.lastDay === daily.sk ? day?.total === cohort.dailyCount : cohort.lastDay < daily.sk && day === undefined);
    const status = !consistent || policy?.version !== 1 || policy.grants !== true || policy.runs !== true ||
      !count(cohort?.total) || (day !== undefined && (!count(day.total) || day.total > cohort.total)) ? "paused" :
      cohort.total >= 40 || Number(day?.total ?? 0) >= 20 ? "capacity" : "pending";
    return { status, lifetime, daily, cohort, day } as const;
  }

  async status(companyId: string | undefined, now: Date): Promise<PublicStatus> {
    if (companyId !== undefined) {
      const row = await this.get({ pk: "COMPANY#" + companyId, sk: "PUBLIC_ACCESS" });
      if (row) {
        if (!positive(row.githubUserId)) throw new Error("Unreadable public decision");
        const pk = "COMPANY#" + companyId;
        const [policy, holder, trial, amount] = await this.snapshot(POLICY, { pk: "GITHUBTRIAL#" + String(row.githubUserId), sk: "TRIAL" },
          { pk, sk: "TRIAL" }, { pk, sk: "ROVARA_AI_ALLOWANCE" });
        if (policy?.version !== 1 || policy.runs !== true) return "paused";
        validateDecision(row, companyId, holder, trial, amount);
        if (row.state !== "granted" && row.state !== "used" && row.state !== "byok") throw new Error("Unreadable grant");
        return row.state;
      }
    }
    return (await this.campaign(now)).status;
  }

  async grant(companyId: string, githubUserId: number, installationId: number, now: Date, mode: "verified" | "byok"): Promise<GrantResult> {
    if (mode !== "verified" && !(mode === "byok" && companyId.startsWith("org_inv1"))) throw new Error("Missing identity verification");
    if (!isPublicCompany(companyId) || !positive(githubUserId) || !positive(installationId)) throw new Error("Invalid trial identity");
    const pk = "COMPANY#" + companyId, at = now.toISOString();
    const access = { pk, sk: "PUBLIC_ACCESS" };
    const claim = { pk: "GITHUBTRIAL#" + String(githubUserId), sk: "TRIAL" };
    const trial = { pk, sk: "TRIAL" };
    const allowance = { pk, sk: "ROVARA_AI_ALLOWANCE" };
    const since = Date.now();
    for (let attempt = 0; attempt < this.retry.tries; attempt++) {
      if (attempt > 0) await this.wait(attempt - 1, since);
      const [decision, holder, own, amount] = await this.snapshot(access, claim, trial, allowance);
      if (decision) {
        if (decision.companyId !== companyId || decision.githubUserId !== githubUserId || decision.version !== 1) return "mismatch";
        validateDecision(decision, companyId, holder, own, amount);
        return decision.state === "granted" ? "held" : decision.state === "used" ? "used" : "byok";
      }
      if (own || amount) throw new Error("Existing funding needs reconciliation");
      if (holder) validateHolder(holder, companyId, githubUserId);
      const state = mode === "byok" ? "byok" : holder ? "used" : "granted";
      const grant = { ...access, companyId, version: 1, githubUserId, installationId, state, at };
      const audit = this.put({ ...grant, sk: "AUDIT#PUBLIC_TRIAL#V1", action: "public_trial_" + state });
      try {
        if (state === "byok") {
          await this.db.send(new TransactWriteCommand({ TransactItems: [this.put(grant), audit] }));
          return "byok";
        }
        if (holder) {
          await this.db.send(new TransactWriteCommand({ TransactItems: [
            { ConditionCheck: { TableName: this.table, Key: claim, ConditionExpression: "companyId = :holder AND githubUserId = :user",
              ExpressionAttributeValues: { ":holder": holder.companyId, ":user": githubUserId } } }, this.put(grant), audit,
          ] }));
          return "used";
        }
        const c = await this.campaign(now);
        if (c.status !== "pending") return c.status === "capacity" ? "capacity" : "pending";
        await this.db.send(new TransactWriteCommand({ TransactItems: [
          { ConditionCheck: { TableName: this.table, Key: POLICY, ConditionExpression: "#v = :v AND #g = :yes AND #r = :yes",
            ExpressionAttributeNames: { "#v": "version", "#g": "grants", "#r": "runs" },
            ExpressionAttributeValues: { ":v": 1, ":yes": true } } },
          this.next(c.lifetime, c.cohort, { lastDay: c.daily.sk, dailyCount: Number(c.day?.total ?? 0) + 1 }), this.next(c.daily, c.day),
          this.put({ ...claim, companyId, githubUserId, claimedAt: at }), this.put({ ...trial, companyId, githubUserId, unlockedAt: at }),
          this.put({ ...allowance, companyId, allowanceUsdMicros: PUBLIC_ALLOWANCE, version: 1, updatedAt: at, updatedBy: "system:public-trial" }),
          this.put(grant), audit,
        ] }));
        return "granted";
      } catch (error) { if (!busy(error)) throw error; }
    }
    throw new Error("Public grant busy");
  }
}
