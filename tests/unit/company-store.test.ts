// Cloud's company data (company-store.ts, company-dynamo.ts): the same cases against the memory store, the DynamoDB store on an
// in-memory table that evaluates the store's own condition expressions, and the DynamoDB store on DynamoDB Local in Docker (when Docker
// runs, as on CI). Company isolation is checked per row: a row whose company attribute is not the one its key names reads as nothing.
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { ConditionalCheckFailedException, CreateTableCommand, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PERSON_REQUESTS_PER_HOUR } from "../../packages/cloud-server/src/public-access.js";
import {
  COMPANY_TABLE, CompanyStoreConflict, companySettings, ensureCompanySettings, saveDefaultCompanyLimit, DynamoCompanyStore, LocalCompanyStore, StoreCompanyRules, StoreHookInstalls, cloudDocumentClient, defaultCompanySettings, hookRulesOf,
  validHookInstall, type CompanyStore, type HookInstall, type InviteRecord, type PendingSettingsChange,
} from "../../packages/cloud-server/src/index.js";

const A = "org_aaaaaaaaaaaaaaaaaaaa";
const B = "org_bbbbbbbbbbbbbbbbbbbb";
const NOW = Date.parse("2026-11-15T12:00:00.000Z");
const iso = (ms: number) => new Date(ms).toISOString();
const DAY = 86_400_000;

// ---- An in-memory table that runs the store's own expressions (the small grammar the store uses, and nothing more) ----
type Item = Record<string, unknown>;
function memoryTable() {
  const items = new Map<string, Item>();
  const key = (k: { pk: unknown; sk: unknown }) => `${String(k.pk)}\u0000${String(k.sk)}`;
  const holds = (expression: string | undefined, item: Item | undefined, values: Record<string, unknown> = {}): boolean => {
    if (expression === undefined) return true;
    return expression.split(" OR ").some((any) => any.split(" AND ").every((atom) => {
      const exists = /^attribute_(not_)?exists\((\w+)\)$/u.exec(atom.trim());
      if (exists !== null) return (item?.[exists[2]!] === undefined) === (exists[1] !== undefined);
      const compare = /^(\w+) (=|<=|<|>=|>) (:\w+)$/u.exec(atom.trim());
      if (compare === null) throw new Error(`the fake table can't read: ${atom}`);
      const left = item?.[compare[1]!], right = values[compare[3]!];
      if (left === undefined) return false;
      if (compare[2] === "=") return left === right;
      const [l, r] = [left as number, right as number];
      return compare[2] === "<=" ? l <= r : compare[2] === "<" ? l < r : compare[2] === ">=" ? l >= r : l > r;
    }));
  };
  const failed = () => new ConditionalCheckFailedException({ message: "The conditional request failed", $metadata: {} });
  const json = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
  interface Op {
    Item?: Item & { pk: unknown; sk: unknown }; Key?: { pk: unknown; sk: unknown }; ConditionExpression?: string; ExpressionAttributeValues?: Record<string, unknown>;
    KeyConditionExpression?: string; ReturnValues?: string; TransactItems?: Array<{ Put?: Op; Delete?: Op }>;
  }
  const send = async (command: { constructor: { name: string }; input: Op }) => {
    const input = command.input;
    switch (command.constructor.name) {
      case "GetCommand": { const item = items.get(key(input.Key!)); return { Item: item === undefined ? undefined : json(item) }; }
      case "PutCommand": {
        if (!holds(input.ConditionExpression, items.get(key(input.Item!)), input.ExpressionAttributeValues)) throw failed();
        items.set(key(input.Item!), json(input.Item!)); return {};
      }
      case "DeleteCommand": {
        const before = items.get(key(input.Key!));
        if (!holds(input.ConditionExpression, before, input.ExpressionAttributeValues)) throw failed();
        items.delete(key(input.Key!)); return input.ReturnValues === "ALL_OLD" ? { Attributes: before } : {};
      }
      case "QueryCommand": {
        const match = /^pk = :pk(?: AND begins_with\(sk, :prefix\))?$/u.exec(input.KeyConditionExpression ?? "");
        if (match === null) throw new Error("the fake table can't read the key condition");
        const pk = input.ExpressionAttributeValues?.[":pk"], prefix = (input.ExpressionAttributeValues?.[":prefix"] as string | undefined) ?? "";
        const found = [...items.values()].filter((item) => item.pk === pk && String(item.sk).startsWith(prefix)).sort((a, b) => String(a.sk).localeCompare(String(b.sk)));
        return { Items: json(found) };
      }
      case "TransactWriteCommand": {
        const writes = input.TransactItems ?? [];
        const reasons = writes.map((write) => {
          const op = (write.Put ?? write.Delete)!;
          const target = items.get(key(write.Put !== undefined ? op.Item! : op.Key!));
          return holds(op.ConditionExpression, target, op.ExpressionAttributeValues) ? { Code: "None" } : { Code: "ConditionalCheckFailed" };
        });
        if (reasons.some((reason) => reason.Code !== "None")) throw Object.assign(new Error("Transaction cancelled"), { name: "TransactionCanceledException", CancellationReasons: reasons });
        for (const write of writes) {
          if (write.Put !== undefined) items.set(key(write.Put.Item!), json(write.Put.Item!));
          else items.delete(key(write.Delete!.Key!));
        }
        return {};
      }
      default: throw new Error(`the fake table has no ${command.constructor.name}`);
    }
  };
  return { send, items };
}

// ---- Fixtures ----
let made = 0;
const invite = (companyId: string, overrides: Partial<InviteRecord> = {}): InviteRecord => {
  made += 1;
  const n = String(made).padStart(12, "0");
  return {
    companyId, inviteId: `00000000-0000-4000-8000-${n}`, requestId: `11111111-0000-4000-8000-${n}`, role: "member", email: `p${n}@example.com`, tokenHash: randomBytes(32).toString("hex"),
    createdBy: "a".repeat(64), createdAt: iso(NOW + made), expiresAt: iso(NOW + 7 * DAY), state: "unconfirmed", revision: 0, ...overrides,
  };
};
const change = (companyId: string, baseVersion: number, overrides: Partial<PendingSettingsChange> = {}): PendingSettingsChange => ({
  companyId, changeId: `chg_${randomBytes(10).toString("hex")}`, settings: { ...defaultCompanySettings(), evalBudgetUsdMicros: 7 }, baseVersion, proposedBy: "dev_a",
  proposedAt: iso(NOW), expiresAt: iso(NOW + 7 * DAY), ...overrides,
});
const jwk = () => {
  const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const { n, e } = publicKey.export({ format: "jwk" }) as { n: string; e: string };
  return { kty: "RSA" as const, n, e, kid: `k${randomBytes(4).toString("hex")}` };
};
const KEY = jwk();
const install = (overrides: Partial<HookInstall> = {}): HookInstall => ({ issuer: "https://code.example.test", keys: [KEY], companyIds: [A], updatedAt: iso(NOW), ...overrides });

function contract(name: string, make: () => CompanyStore) {
  describe(name, () => {
    it("saves settings under a version, guarding every write, one company at a time", async () => {
      const store = make();
      expect(await store.settings(A)).toBeUndefined();
      const settings = { ...defaultCompanySettings(), evalBudgetUsdMicros: 1 };
      expect(await store.putSettings(A, settings, 0, "dev_a", iso(NOW))).toBe(1);
      await expect(store.putSettings(A, settings, 0, "dev_a", iso(NOW))).rejects.toBeInstanceOf(CompanyStoreConflict);
      await expect(store.putSettings(A, settings, 2, "dev_a", iso(NOW))).rejects.toBeInstanceOf(CompanyStoreConflict);
      expect(await store.putSettings(A, { ...settings, evalBudgetUsdMicros: 2 }, 1, "dev_b", iso(NOW + 1))).toBe(2);
      // AI-ALLOWANCE 1214: the first save's time is the company's set-up time, kept by every later save.
      expect(await store.settings(A)).toEqual({ companyId: A, settings: { ...settings, evalBudgetUsdMicros: 2 }, version: 2, updatedAt: iso(NOW + 1), updatedBy: "dev_b", createdAt: iso(NOW) });
      expect(await store.settings(B)).toBeUndefined();
      expect(await store.putSettings(B, settings, 0, "dev_x", iso(NOW))).toBe(1);
      expect((await store.settings(A))!.version).toBe(2);
    });

    it("keeps one change waiting per company, until it is applied, dropped or expires", async () => {
      const store = make();
      const first = change(A, 0);
      await store.proposeChange(first, NOW);
      expect(await store.pendingChange(A, NOW)).toEqual(first);
      expect(await store.pendingChange(B, NOW)).toBeUndefined();
      await expect(store.proposeChange(change(A, 0), NOW)).rejects.toBeInstanceOf(CompanyStoreConflict);
      await store.proposeChange(change(B, 0), NOW);
      expect(await store.dropChange(A, "chg_00000000000000000000")).toBe(false);
      expect(await store.dropChange(B, first.changeId)).toBe(false);
      expect(await store.pendingChange(A, NOW + 7 * DAY)).toBeUndefined();
      const later = change(A, 0, { expiresAt: iso(NOW + 14 * DAY) });
      await store.proposeChange(later, NOW + 7 * DAY);
      expect(await store.dropChange(A, later.changeId)).toBe(true);
      expect(await store.pendingChange(A, NOW)).toBeUndefined();
    });

    it("keeps the last key test of each provider on a project, per company and project, newest write wins", async () => {
      const store = make();
      expect(await store.keyTests(A, "web")).toEqual({});
      await store.putKeyTest(A, "web", "anthropic", { at: NOW, result: "accepted" });
      await store.putKeyTest(A, "web", "vertex", { at: NOW + 1, result: "refused" });
      await store.putKeyTest(A, "web-two", "anthropic", { at: NOW + 2, result: "accepted" });
      await store.putKeyTest(B, "web", "openai", { at: NOW + 3, result: "accepted" });
      expect(await store.keyTests(A, "web")).toEqual({ anthropic: { at: NOW, result: "accepted" }, vertex: { at: NOW + 1, result: "refused" } });
      await store.putKeyTest(A, "web", "anthropic", { at: NOW + 9, result: "refused" });
      expect((await store.keyTests(A, "web")).anthropic).toEqual({ at: NOW + 9, result: "refused" });
      expect(await store.keyTests(A, "web-two")).toEqual({ anthropic: { at: NOW + 2, result: "accepted" } });
      expect(await store.keyTests(B, "web")).toEqual({ openai: { at: NOW + 3, result: "accepted" } });
      await expect(store.putKeyTest(A, "web", "nope" as never, { at: NOW, result: "accepted" })).rejects.toThrow();
      await expect(store.putKeyTest(A, "Web", "anthropic", { at: NOW, result: "accepted" })).rejects.toThrow();
      await expect(store.putKeyTest(A, "web", "anthropic", { at: -1, result: "accepted" })).rejects.toThrow();
      await expect(store.putKeyTest(A, "web", "anthropic", { at: NOW, result: "maybe" as never })).rejects.toThrow();
    });

    it("applies a change only on its own base version, dropping it in the same write", async () => {
      const store = make();
      const waiting = change(A, 0);
      await store.proposeChange(waiting, NOW);
      await store.putSettings(A, defaultCompanySettings(), 0, "dev_a", iso(NOW));
      await expect(store.applyChange(waiting, "dev_b", iso(NOW))).rejects.toBeInstanceOf(CompanyStoreConflict);
      expect((await store.settings(A))!.version).toBe(1);
      expect(await store.pendingChange(A, NOW)).toEqual(waiting);
      expect(await store.dropChange(A, waiting.changeId)).toBe(true);
      const fresh = change(A, 1);
      await store.proposeChange(fresh, NOW);
      expect(await store.applyChange(fresh, "dev_b", iso(NOW + 5))).toBe(2);
      expect(await store.settings(A)).toEqual({ companyId: A, settings: fresh.settings, version: 2, updatedAt: iso(NOW + 5), updatedBy: "dev_b", createdAt: iso(NOW) });
      expect(await store.pendingChange(A, NOW)).toBeUndefined();
      await expect(store.applyChange(fresh, "dev_b", iso(NOW))).rejects.toBeInstanceOf(CompanyStoreConflict);
    });

    it("keeps a profile under a version", async () => {
      const store = make();
      expect(await store.profile(A)).toBeUndefined();
      expect(await store.putProfile({ companyId: A, name: "Acme", plan: "pilot" }, 0)).toBe(1);
      await expect(store.putProfile({ companyId: A, name: "Acme 2", plan: "pilot" }, 0)).rejects.toBeInstanceOf(CompanyStoreConflict);
      expect(await store.profile(A)).toEqual({ companyId: A, name: "Acme", plan: "pilot", version: 1 });
      expect(await store.profile(B)).toBeUndefined();
    });

    it("stores an invite once per request, finds it by request and token, and only in its company", async () => {
      const store = make();
      const one = invite(A);
      await store.createInvite(one);
      await expect(store.createInvite({ ...invite(A), requestId: one.requestId })).rejects.toBeInstanceOf(CompanyStoreConflict);
      expect(await store.invite(A, one.inviteId)).toEqual(one);
      expect(await store.invite(B, one.inviteId)).toBeUndefined();
      expect(await store.inviteByRequest(A, one.requestId)).toEqual(one);
      expect(await store.inviteByRequest(B, one.requestId)).toBeUndefined();
      expect(await store.inviteByToken(one.tokenHash)).toEqual(one);
      expect(await store.inviteByToken("0".repeat(64))).toBeUndefined();
      // The same request id in another company is that company's own.
      const theirs = invite(B, { requestId: one.requestId });
      await store.createInvite(theirs);
      const two = invite(A);
      await store.createInvite(two);
      expect((await store.invites(A)).invites.map((each) => each.inviteId)).toEqual([two.inviteId, one.inviteId]);
      expect(await store.invites(B)).toEqual({ invites: [theirs], partial: false });
    });

    it("changes an invite only from the revision and state it was read at", async () => {
      const store = make();
      const one = invite(A);
      await store.createInvite(one);
      await expect(store.updateInvite({ ...one, state: "pending" }, { revision: 1, state: "unconfirmed" })).rejects.toBeInstanceOf(CompanyStoreConflict);
      await expect(store.updateInvite({ ...one, state: "pending" }, { revision: 0, state: "pending" })).rejects.toBeInstanceOf(CompanyStoreConflict);
      await expect(store.updateInvite({ ...one, companyId: B, state: "pending" }, { revision: 0, state: "unconfirmed" })).rejects.toBeInstanceOf(CompanyStoreConflict);
      await store.updateInvite({ ...one, state: "pending" }, { revision: 0, state: "unconfirmed" });
      expect((await store.invite(A, one.inviteId))!.state).toBe("pending");
      // Confirmed: taking it back does nothing.
      await store.removeInvite(one);
      expect(await store.invite(A, one.inviteId)).toBeDefined();
      const two = invite(A);
      await store.createInvite(two);
      await store.removeInvite(two);
      expect(await store.invite(A, two.inviteId)).toBeUndefined();
      expect(await store.inviteByRequest(A, two.requestId)).toBeUndefined();
      expect(await store.inviteByToken(two.tokenHash)).toBeUndefined();
      // Its request id may be used again.
      await store.createInvite({ ...invite(A), requestId: two.requestId });
    });

    it("confirms an unconfirmed invite under Code's token hash in one write: the old hash names nothing, the new one names it (DEC 254h)", async () => {
      const store = make();
      const one = invite(A);
      await store.createInvite(one);
      const next = randomBytes(32).toString("hex");
      const confirmed: InviteRecord = { ...one, state: "pending", tokenHash: next, codeSecret: true };
      // Only from unconfirmed at its revision.
      await expect(store.confirmInvite({ ...one, revision: 1 }, { ...confirmed, revision: 1 })).rejects.toBeInstanceOf(CompanyStoreConflict);
      // Never another invite, another company, or a state other than pending.
      await expect(store.confirmInvite(one, { ...confirmed, inviteId: invite(A).inviteId })).rejects.toThrow();
      await expect(store.confirmInvite(one, { ...confirmed, companyId: B })).rejects.toThrow();
      await expect(store.confirmInvite(one, { ...confirmed, state: "accepted" })).rejects.toThrow();
      await expect(store.confirmInvite(one, { ...confirmed, requestId: invite(A).requestId })).rejects.toThrow();
      // Another invite already holds the new hash.
      const other = invite(A);
      await store.createInvite(other);
      await expect(store.confirmInvite(one, { ...confirmed, tokenHash: other.tokenHash })).rejects.toBeInstanceOf(CompanyStoreConflict);
      expect(await store.invite(A, one.inviteId)).toEqual(one);
      await store.confirmInvite(one, confirmed);
      expect(await store.invite(A, one.inviteId)).toEqual(confirmed);
      expect(await store.inviteByToken(next)).toEqual(confirmed);
      expect(await store.inviteByToken(one.tokenHash)).toBeUndefined();
      // Once: it isn't unconfirmed any more.
      await expect(store.confirmInvite(one, { ...confirmed, tokenHash: randomBytes(32).toString("hex") })).rejects.toBeInstanceOf(CompanyStoreConflict);
      expect(await store.inviteByToken(next)).toEqual(confirmed);
      // An invite already made pending (under its own token) is never re-keyed.
      const own = invite(A);
      await store.createInvite(own);
      await store.updateInvite({ ...own, state: "pending" }, { revision: 0, state: "unconfirmed" });
      await expect(store.confirmInvite(own, { ...own, state: "pending", tokenHash: randomBytes(32).toString("hex") })).rejects.toBeInstanceOf(CompanyStoreConflict);
      expect(await store.inviteByToken(own.tokenHash)).toMatchObject({ inviteId: own.inviteId, state: "pending" });
      // The other company's invite is untouched.
      expect(await store.inviteByToken(other.tokenHash)).toEqual(other);
    });

    it("keeps the hook's install allow-list, refusing an install that does not read", async () => {
      const store = make();
      expect(await store.hookInstall(install().issuer)).toBeUndefined();
      await store.putHookInstall(install());
      expect(await store.hookInstall(install().issuer)).toEqual(install());
      expect(await store.hookInstall("https://other.example.test")).toBeUndefined();
      await expect(store.putHookInstall(install({ companyIds: ["acme"] }))).rejects.toThrow();
      await store.removeHookInstall(install().issuer);
      expect(await store.hookInstall(install().issuer)).toBeUndefined();
    });

    it("unlocks a company's trial for the first company that connects a GitHub account, and never moves it (L2-8)", async () => {
      const store = make();
      expect(await store.trial(A)).toBeUndefined();
      expect(await store.unlockTrial(4242, A, iso(NOW))).toBe("unlocked");
      expect(await store.trial(A)).toEqual({ companyId: A, githubUserId: 4242, unlockedAt: iso(NOW) });
      // A replay changes nothing (the first time stays).
      expect(await store.unlockTrial(4242, A, iso(NOW + 1))).toBe("held");
      expect(await store.trial(A)).toEqual({ companyId: A, githubUserId: 4242, unlockedAt: iso(NOW) });
      // Another company with the same GitHub account gets no trial; nothing is written for it.
      expect(await store.unlockTrial(4242, B, iso(NOW + 2))).toBe("used");
      expect(await store.trial(B)).toBeUndefined();
      expect(await store.unlockTrial(4242, A, iso(NOW + 3))).toBe("held");
      // A different GitHub account for B still can.
      expect(await store.unlockTrial(7, B, iso(NOW))).toBe("unlocked");
      expect(await store.trial(B)).toEqual({ companyId: B, githubUserId: 7, unlockedAt: iso(NOW) });
      await expect(store.unlockTrial(0, A, iso(NOW))).rejects.toThrow();
      await expect(store.unlockTrial(1.5, A, iso(NOW))).rejects.toThrow();
      await expect(store.unlockTrial(9, "acme", iso(NOW))).rejects.toThrow();
      await expect(store.trial("acme")).rejects.toThrow();
    });

    it("gives a company one trial only: a second GitHub account of an unlocked company claims nothing (L2-8)", async () => {
      const store = make();
      expect(await store.unlockTrial(1, A, iso(NOW))).toBe("unlocked");
      expect(await store.unlockTrial(2, A, iso(NOW + 1))).toBe("already");
      expect((await store.trial(A))!.githubUserId).toBe(1);
      // GitHub account 2 was not claimed by A's second try: B can still unlock with it.
      expect(await store.unlockTrial(2, B, iso(NOW + 2))).toBe("unlocked");
      // A held-by-another account and an unlocked company: the company's own trial is the answer, not "used".
      expect(await store.unlockTrial(2, A, iso(NOW + 3))).toBe("already");
    });

    it("lets exactly one of many companies racing for one GitHub account unlock, and one GitHub account of one company win (L2-8)", async () => {
      const store = make();
      const companies = ["c", "d", "e", "f", "g", "h"].map((letter) => `org_${letter.repeat(20)}`);
      const answers = await Promise.all(companies.map((company, index) => store.unlockTrial(555, company, iso(NOW + index))));
      expect(answers.filter((answer) => answer === "unlocked")).toHaveLength(1);
      expect(answers.filter((answer) => answer === "used")).toHaveLength(companies.length - 1);
      const holders = (await Promise.all(companies.map((company) => store.trial(company)))).filter((trial) => trial !== undefined);
      expect(holders).toHaveLength(1);
      // One company, many GitHub accounts at once: one trial, and the losers' accounts stay free for others.
      const accounts = [11, 12, 13, 14];
      const mine = await Promise.all(accounts.map((account) => store.unlockTrial(account, A, iso(NOW))));
      expect(mine.filter((answer) => answer === "unlocked")).toHaveLength(1);
      expect(mine.filter((answer) => answer === "already")).toHaveLength(accounts.length - 1);
      const won = (await store.trial(A))!.githubUserId;
      const losers = accounts.filter((one) => one !== won);
      expect(await store.unlockTrial(losers[0]!, B, iso(NOW))).toBe("unlocked");
    });

    // PRICING-CLOUD-A-1202 (owner: existing companies with no saved limit get the $500 default, in code, once).
    describe("the $500 default for a company with no saved settings", () => {
      const limitOf = (read: Awaited<ReturnType<typeof ensureCompanySettings>>) => read?.settings.budgets.companyMonthlyUsdMicros;
      it("creates the row with 500,000,000 micro-dollars when none exists, and logs one line with the company id only", async () => {
        const store = make(), lines: string[] = [], spy = vi.spyOn(console, "log").mockImplementation((line: unknown) => { lines.push(String(line)); });
        try {
          const read = await ensureCompanySettings(store, A);
          expect(limitOf(read)).toBe(500_000_000);
          expect(read?.version).toBe(1);
          expect(await ensureCompanySettings(store, A)).toEqual(read);
        } finally { spy.mockRestore(); }
        expect(lines).toEqual([JSON.stringify({ event: "cloud.company_default_limit_saved", companyId: A })]);
        expect(limitOf(await companySettings(store, B))).toBeNull();
      });
      it("never changes a saved number: a low limit, zero and a higher limit all stay as saved", async () => {
        for (const [company, saved] of [[A, 1_000_000], [B, 0], ["org_cccccccccccccccccccc", 900_000_000]] as const) {
          const store = make(), settings = defaultCompanySettings();
          settings.budgets = { ...settings.budgets, companyMonthlyUsdMicros: saved, learningMonthlyUsdMicros: Math.min(settings.budgets.learningMonthlyUsdMicros, saved ?? Infinity) };
          await store.putSettings(company, settings, 0, "dev", iso(NOW));
          const read = await ensureCompanySettings(store, company);
          expect(limitOf(read)).toBe(saved);
          expect(read?.version).toBe(1);
          expect(await saveDefaultCompanyLimit(store, company, "system", new Date(NOW))).toBe(false);
        }
      });
      it("fills a saved row whose monthly limit is unset (the gateway refuses it like a missing row), keeping every other saved setting", async () => {
        const store = make(), lines: string[] = [], spy = vi.spyOn(console, "log").mockImplementation((line: unknown) => { lines.push(String(line)); });
        const settings = { ...defaultCompanySettings(), start: { allow: false, maxEstimateUsdMicros: 5_000_000 }, locks: { extra_review: true }, featureGates: { beta: true } };
        await store.putSettings(A, settings, 0, "dev", iso(NOW));
        try {
          const read = await ensureCompanySettings(store, A);
          expect(limitOf(read)).toBe(500_000_000);
          expect(read?.version).toBe(2);
          expect(read?.settings).toEqual({ ...settings, budgets: { ...settings.budgets, companyMonthlyUsdMicros: 500_000_000 } });
          expect(await ensureCompanySettings(store, A)).toEqual(read);
        } finally { spy.mockRestore(); }
        expect(lines).toEqual([JSON.stringify({ event: "cloud.company_default_limit_saved", companyId: A })]);
      });
      it("changes an unset limit exactly once when many runs race, and leaves a row that does not read alone", async () => {
        const store = make(), lines: string[] = [], spy = vi.spyOn(console, "log").mockImplementation((line: unknown) => { lines.push(String(line)); });
        await store.putSettings(A, defaultCompanySettings(), 0, "dev", iso(NOW));
        await store.putSettings(B, { ...defaultCompanySettings(), locks: { not_a_field: 1 } }, 0, "dev", iso(NOW));
        try {
          const reads = await Promise.all(Array.from({ length: 8 }, () => ensureCompanySettings(store, A)));
          for (const read of reads) { expect(limitOf(read)).toBe(500_000_000); expect(read?.version).toBe(2); }
          expect(await ensureCompanySettings(store, B)).toBeUndefined();
        } finally { spy.mockRestore(); }
        expect(lines.filter((line) => line.includes("cloud.company_default_limit_saved"))).toHaveLength(1);
        expect((await store.settings(A))?.version).toBe(2);
        expect((await store.settings(B))?.version).toBe(1);
      });
      it("creates exactly one row when many runs race", async () => {
        const store = make(), lines: string[] = [], spy = vi.spyOn(console, "log").mockImplementation((line: unknown) => { lines.push(String(line)); });
        try {
          const reads = await Promise.all(Array.from({ length: 8 }, () => ensureCompanySettings(store, A)));
          for (const read of reads) { expect(limitOf(read)).toBe(500_000_000); expect(read?.version).toBe(1); }
        } finally { spy.mockRestore(); }
        expect(lines.filter((line) => line.includes("cloud.company_default_limit_saved"))).toHaveLength(1);
        expect((await store.settings(A))?.version).toBe(1);
      });
      it("leaves an unreadable company id alone", async () => {
        const store = make();
        expect(await saveDefaultCompanyLimit(store, "acme", "system", new Date(NOW))).toBe(false);
        expect(await store.settings("acme")).toBeUndefined();
      });
    });

    it("answers the hook from the store: defaults, saved settings, and nothing for a row that does not read", async () => {
      const store = make();
      const rules = new StoreCompanyRules(store);
      expect(await rules.read(A)).toEqual(hookRulesOf(defaultCompanySettings()));
      expect(await rules.read("acme")).toBeUndefined();
      // The hook's first question about a company with no saved row saved the $500 default (version 1): the next save is made against it.
      await store.putSettings(A, { ...defaultCompanySettings(), start: { allow: false, maxEstimateUsdMicros: null }, locks: { extra_review: true } }, 1, "dev", iso(NOW));
      expect(await rules.read(A)).toEqual({ start: { allow: false }, decisions: [{ what: "setting.loosen", secondPerson: true }], locks: { extra_review: true } });
      expect(await rules.read(B)).toEqual(hookRulesOf(defaultCompanySettings()));
      await store.putSettings(B, { ...defaultCompanySettings(), locks: { not_a_field: 1 } }, 1, "dev", iso(NOW));
      expect(await rules.read(B)).toBeUndefined();
      const installs = new StoreHookInstalls(store);
      await store.putHookInstall(install());
      expect(await installs.keysFor(install().issuer)).toEqual({ keys: [KEY], companyIds: [A] });
      expect(await installs.keysFor("https://code.example.test/")).toBeUndefined();
    });
  });
}

contract("LocalCompanyStore", () => new LocalCompanyStore());
contract("DynamoCompanyStore (in-memory table)", () => new DynamoCompanyStore(memoryTable() as never, "companies"));
// DEC 254zzz84(4): the agent AI row's saved order (first choice + fallback), on both stores.
describe("DynamoCompanyStore: the settings' set-up time (AI-ALLOWANCE 1214)", () => {
  it("an item saved before the set-up time was kept (a company set up before the cutoff) never gains one, by a save or by an applied change", async () => {
    const table = memoryTable();
    const store = new DynamoCompanyStore(table as never, "companies");
    const db = table as never as { send: (command: unknown) => Promise<unknown> };
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: "SETTINGS", companyId: A, settings: defaultCompanySettings(), version: 1, updatedAt: iso(NOW), updatedBy: "dev_a" } }));
    expect(await store.putSettings(A, defaultCompanySettings(), 1, "dev_b", iso(NOW + 1))).toBe(2);
    expect(await store.settings(A)).not.toHaveProperty("createdAt");
    const waiting = change(A, 2);
    await store.proposeChange(waiting, NOW);
    expect(await store.applyChange(waiting, "dev_b", iso(NOW + 2))).toBe(3);
    expect(await store.settings(A)).not.toHaveProperty("createdAt");
    // A company set up now keeps its first save's time through a change.
    expect(await store.putSettings(B, defaultCompanySettings(), 0, "dev_x", iso(NOW + 3))).toBe(1);
    const next = change(B, 1);
    await store.proposeChange(next, NOW);
    await store.applyChange(next, "dev_x", iso(NOW + 4));
    expect(await store.settings(B)).toMatchObject({ version: 2, createdAt: iso(NOW + 3) });
  });
});

for (const [name, make] of [["LocalCompanyStore", () => new LocalCompanyStore()], ["DynamoCompanyStore", () => new DynamoCompanyStore(memoryTable() as never, "companies")]] as const) describe(`${name}: the agent AI order`, () => {
  it("saves and reads the fallback; a row without one carries none; an invalid one is refused before writing", async () => {
    const store: CompanyStore = make();
    await store.putAgentAi({ companyId: A, source: "anthropic_key", fallback: ["rovara"], updatedAt: iso(NOW), updatedBy: "d".repeat(64) }, 0);
    expect(await store.agentAi(A)).toEqual({ companyId: A, source: "anthropic_key", fallback: ["rovara"], version: 1, updatedAt: iso(NOW), updatedBy: "d".repeat(64) });
    await store.putAgentAi({ companyId: A, source: "rovara", fallback: [], updatedAt: iso(NOW), updatedBy: "d".repeat(64) }, 1);
    expect(await store.agentAi(A)).toEqual({ companyId: A, source: "rovara", version: 2, updatedAt: iso(NOW), updatedBy: "d".repeat(64) });
    for (const fallback of [["rovara"], ["anthropic_key", "anthropic_key"], ["x"]] as never[]) await expect(store.putAgentAi({ companyId: A, source: "rovara", fallback, updatedAt: iso(NOW), updatedBy: "d".repeat(64) }, 2)).rejects.toThrow();
    expect(await store.agentAi(A)).toMatchObject({ version: 2 });
    expect(await store.agentAi(B)).toBeUndefined();
  });
});
describe("DynamoCompanyStore: an agent AI row with an unreadable fallback is an outage, never a partial order", () => {
  it("throws on a fallback that repeats the first choice, repeats itself or names an unknown source", async () => {
    const table = memoryTable();
    const store = new DynamoCompanyStore(table as never, "companies");
    const db = table as never as { send: (command: unknown) => Promise<unknown> };
    for (const fallback of [["anthropic_key"], ["rovara", "rovara"], ["openai"], "rovara"]) {
      await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: "AGENT_AI", companyId: A, source: "anthropic_key", fallback, version: 1, updatedAt: iso(NOW), updatedBy: "d".repeat(64) } }));
      await expect(store.agentAi(A)).rejects.toThrow();
    }
  });
});


describe("DynamoCompanyStore: a row's company is checked on every read", () => {
  it("reads nothing from a row whose company attribute is not the one its key names", async () => {
    const table = memoryTable();
    const store = new DynamoCompanyStore(table as never, "companies");
    const db = table as never as { send: (command: unknown) => Promise<unknown> };
    const theirs = invite(B, { state: "pending" });
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: "SETTINGS", companyId: B, settings: defaultCompanySettings(), version: 1 } }));
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: `INVITE#${theirs.inviteId}`, companyId: A, invite: theirs, revision: 0, inviteState: "pending" } }));
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: "PROFILE", companyId: A, profile: { companyId: B, name: "x", plan: "y" }, version: 1 } }));
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: "PENDING", companyId: A, change: change(B, 0), pendingUntil: NOW / 1000 + 100 } }));
    // A token row that names company A while the invite it points at is B's.
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `INVITETOKEN#${theirs.tokenHash}`, sk: "INVITE", companyId: A, inviteId: theirs.inviteId } }));
    expect(await store.settings(A)).toBeUndefined();
    expect(await store.invite(A, theirs.inviteId)).toBeUndefined();
    expect((await store.invites(A)).invites).toEqual([]);
    expect(await store.profile(A)).toBeUndefined();
    expect(await store.pendingChange(A, NOW)).toBeUndefined();
    expect(await store.inviteByToken(theirs.tokenHash)).toBeUndefined();
    // A token row that points at a real invite of its own company, but not the invite that token belongs to.
    const mine = invite(A, { state: "pending" });
    await store.createInvite(mine);
    const forged = "f".repeat(64);
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `INVITETOKEN#${forged}`, sk: "INVITE", companyId: A, inviteId: mine.inviteId } }));
    expect(await store.inviteByToken(forged)).toBeUndefined();
    expect(await store.inviteByToken(mine.tokenHash)).toEqual(mine);
  });

  it("lets TTL remove every invite in the end: 90 days after it closed, or after it lapsed, with its request and token rows", async () => {
    const table = memoryTable();
    const store = new DynamoCompanyStore(table as never, "companies");
    const open = invite(A);
    await store.createInvite(open);
    await store.updateInvite({ ...open, state: "pending" }, { revision: 0, state: "unconfirmed" });
    const row = () => [...table.items.values()].find((item) => item.sk === `INVITE#${open.inviteId}`)!;
    // Open: 90 days after it lapses (it is never sent to Code or accepted once lapsed).
    expect(row().expiresAt).toBe(Date.parse(open.expiresAt) / 1000 + 90 * 86_400);
    for (const sk of [`INVITEREQUEST#${open.requestId}`, "INVITE"]) expect([...table.items.values()].find((item) => item.sk === sk)!.expiresAt).toBe(Date.parse(open.expiresAt) / 1000 + 90 * 86_400);
    await store.updateInvite({ ...open, state: "revoked", revision: 1, revokedAt: iso(NOW) }, { revision: 0, state: "pending" });
    expect(row().expiresAt).toBe(NOW / 1000 + 90 * 86_400);
  });

  it("unlocks a trial in one transaction: the account's claim and the company's trial are written together or not at all (L2-8)", async () => {
    const table = memoryTable();
    const store = new DynamoCompanyStore(table as never, "companies");
    const db = table as never as { send: (command: unknown) => Promise<unknown> };
    expect(await store.unlockTrial(4242, A, iso(NOW))).toBe("unlocked");
    expect([...table.items.values()].map((item) => `${String(item.pk)}|${String(item.sk)}`).sort()).toEqual([`COMPANY#${A}|TRIAL`, "GITHUBTRIAL#4242|TRIAL"]);
    // B loses on the account: it leaves no trial row for B and no second claim.
    expect(await store.unlockTrial(4242, B, iso(NOW + 1))).toBe("used");
    expect(table.items.size).toBe(2);
    // A second account of A loses on A's own trial: it claims nothing (account 9 stays free).
    expect(await store.unlockTrial(9, A, iso(NOW + 2))).toBe("already");
    expect(table.items.size).toBe(2);
    expect(await store.unlockTrial(9, B, iso(NOW + 3))).toBe("unlocked");
    // The first #92 build wrote only the account's claim: its company unlocks from it, any other company is still refused.
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: "GITHUBTRIAL#31", sk: "TRIAL", companyId: A, githubUserId: 31, claimedAt: iso(NOW) } }));
    expect(await store.unlockTrial(31, B, iso(NOW))).toBe("already");
    const fresh = "org_" + "d".repeat(20);
    expect(await store.unlockTrial(31, fresh, iso(NOW))).toBe("used");
    const stale = "org_" + "e".repeat(20);
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: "GITHUBTRIAL#33", sk: "TRIAL", companyId: stale, githubUserId: 33, claimedAt: iso(NOW) } }));
    expect(await store.unlockTrial(33, stale, iso(NOW))).toBe("unlocked");
    expect(await store.trial(stale)).toEqual({ companyId: stale, githubUserId: 33, unlockedAt: iso(NOW) });
    // A replay of an unlocked company, or a second account of it, is answered from its own trial row and sends no write.
    const sent: string[] = [];
    const watched = new DynamoCompanyStore({ send: async (command: { constructor: { name: string } }) => { sent.push(command.constructor.name); return db.send(command); } } as never, "companies");
    expect(await watched.unlockTrial(33, stale, iso(NOW + 5))).toBe("held");
    expect(await watched.unlockTrial(34, stale, iso(NOW + 5))).toBe("already");
    expect(sent).toEqual(["GetCommand", "GetCommand"]);
    // A claim row that does not name a company is never a free trial.
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: "GITHUBTRIAL#32", sk: "TRIAL" } }));
    expect(await store.unlockTrial(32, fresh, iso(NOW))).toBe("used");
    expect(await store.trial(fresh)).toBeUndefined();
  });

  it("asks again when another transaction was on the same rows, never answering \"used\" for a race nobody decided (L2-8)", async () => {
    const table = memoryTable();
    const db = table as never as { send: (command: unknown) => Promise<unknown> };
    const busy = (times: number) => {
      let left = times;
      return new DynamoCompanyStore({ send: async (command: { constructor: { name: string } }) => {
        if (command.constructor.name === "TransactWriteCommand" && left > 0) {
          left -= 1;
          throw Object.assign(new Error("Transaction cancelled"), { name: "TransactionCanceledException", CancellationReasons: [{ Code: "TransactionConflict" }, { Code: "TransactionConflict" }] });
        }
        return db.send(command);
      } } as never, "companies");
    };
    expect(await busy(2).unlockTrial(77, A, iso(NOW))).toBe("unlocked");
    expect(await busy(2).unlockTrial(77, B, iso(NOW))).toBe("used");
    expect(await busy(2).unlockTrial(78, A, iso(NOW))).toBe("already");
    // Never decided in time: an error (the connect carries on with no trial), not a guessed answer, and nothing written.
    const before = table.items.size;
    await expect(busy(99).unlockTrial(79, B, iso(NOW))).rejects.toThrow();
    expect(table.items.size).toBe(before);
  });

  it("reads a company's trial only from a row that is its own and names a GitHub account (L2-8)", async () => {
    const table = memoryTable();
    const store = new DynamoCompanyStore(table as never, "companies");
    const db = table as never as { send: (command: unknown) => Promise<unknown> };
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${A}`, sk: "TRIAL", companyId: B, githubUserId: 5, unlockedAt: iso(NOW) } }));
    expect(await store.trial(A)).toBeUndefined();
    // A row that does not read leaves the company without a free trial: the unlock answers "used" and writes nothing.
    expect(await store.unlockTrial(5, A, iso(NOW))).toBe("used");
    expect(table.items.size).toBe(1);
    await db.send(new PutCommand({ TableName: "companies", Item: { pk: `COMPANY#${B}`, sk: "TRIAL", companyId: B, githubUserId: "5", unlockedAt: iso(NOW) } }));
    expect(await store.trial(B)).toBeUndefined();
  });

  it("reads an install by a hash of its issuer and checks the issuer it holds", async () => {
    const table = memoryTable();
    const store = new DynamoCompanyStore(table as never, "companies");
    await store.putHookInstall(install());
    const [row] = [...table.items.values()];
    expect(String(row!.pk)).toMatch(/^HOOKINSTALL#[0-9a-f]{64}$/u);
    row!.install = { ...install(), issuer: "https://evil.example.test" };
    expect(await store.hookInstall(install().issuer)).toBeUndefined();
  });
});

describe("validHookInstall", () => {
  const cases: Array<[string, unknown]> = [
    ["an http issuer", install({ issuer: "http://code.example.test" })],
    ["no keys", install({ keys: [] })],
    ["three keys", install({ keys: [KEY, { ...KEY, kid: "k2" }, { ...KEY, kid: "k3" }] })],
    ["a repeated kid", install({ keys: [KEY, { ...KEY }] })],
    ["a short modulus", install({ keys: [{ ...KEY, n: KEY.n.slice(0, 200) }] })],
    ["an EC key", install({ keys: [{ ...KEY, kty: "EC" } as never] })],
    ["another algorithm", install({ keys: [{ ...KEY, alg: "RS512" } as never] })],
    ["an extra key field", install({ keys: [{ ...KEY, d: "private" } as never] })],
    ["no companies", install({ companyIds: [] })],
    ["a company id that does not read", install({ companyIds: ["acme"] })],
    ["a repeated company", install({ companyIds: [A, A] })],
    ["an extra field", { ...install(), jwksUrl: "https://x" }],
    ["a bad time", install({ updatedAt: "yesterday" })],
  ];
  for (const [name, value] of cases) it(`refuses ${name}`, () => { expect(validHookInstall(value)).toBe(false); });
});

const docker = (() => { try { execFileSync("docker", ["info"], { stdio: "ignore" }); return true; } catch { return false; } })();
if (!docker) console.warn("company-store.test.ts: Docker isn't running, so the DynamoDB store is not tested on DynamoDB Local here.");
describe.skipIf(!docker)("DynamoCompanyStore on DynamoDB Local", () => {
  let container = "", client: DynamoDBClient | undefined, tables = 0;
  beforeAll(async () => {
    container = execFileSync("docker", ["run", "-d", "--rm", "-p", "127.0.0.1::8000", "amazon/dynamodb-local:2.6.1", "-jar", "DynamoDBLocal.jar", "-inMemory"], { encoding: "utf8" }).trim();
    const port = execFileSync("docker", ["port", container, "8000/tcp"], { encoding: "utf8" }).trim().split(":").at(-1)!;
    client = new DynamoDBClient({ endpoint: `http://127.0.0.1:${port}`, region: "us-east-1", credentials: { accessKeyId: "local", secretAccessKey: "local" } });
    for (let tries = 0; ; tries += 1) {
      try { await client.send(new CreateTableCommand({ TableName: "ready", BillingMode: "PAY_PER_REQUEST", AttributeDefinitions: [{ AttributeName: "pk", AttributeType: "S" }], KeySchema: [{ AttributeName: "pk", KeyType: "HASH" }] })); break; }
      catch (error) { if (tries > 50) throw error; await new Promise((resolve) => setTimeout(resolve, 200)); }
    }
  }, 60_000);
  afterAll(() => { if (container) execFileSync("docker", ["rm", "-f", container], { stdio: "ignore" }); });
  const fresh = async (seed: Record<string, unknown>[] = []) => {
    const name = `companies-${String(tables++)}`;
    await client!.send(new CreateTableCommand({
      TableName: name, BillingMode: "PAY_PER_REQUEST",
      AttributeDefinitions: [{ AttributeName: COMPANY_TABLE.partitionKey, AttributeType: "S" }, { AttributeName: COMPANY_TABLE.sortKey, AttributeType: "S" }],
      KeySchema: [{ AttributeName: COMPANY_TABLE.partitionKey, KeyType: "HASH" }, { AttributeName: COMPANY_TABLE.sortKey, KeyType: "RANGE" }],
    }));
    const db = cloudDocumentClient(client!);
    for (const Item of seed) await db.send(new PutCommand({ TableName: name, Item }));
    return new DynamoCompanyStore(db, name);
  };
  // Each case gets its own table; the store is made lazily so `contract` can stay synchronous.
  const lazy = (): CompanyStore => {
    let store: Promise<DynamoCompanyStore> | undefined;
    return new Proxy({} as CompanyStore, { get: (_target, name) => async (...args: unknown[]) => { store ??= fresh(); const real = await store; return (real as never as Record<string, (...a: unknown[]) => unknown>)[name as string]!(...args); } });
  };
  contract("on DynamoDB Local", lazy);
  it("commits the final public grant once across concurrent verified owners", async () => {
    const store = await fresh([
      { pk: "COMPANY#PUBLIC_POLICY", sk: "V1", version: 1, grants: true, runs: true },
      { pk: "PUBLIC_GRANTS#V1", sk: "TOTAL", total: 39, lastDay: "2026-12-24", dailyCount: 19 },
      { pk: "PUBLIC_GRANTS#V1", sk: "2026-12-24", total: 19 },
    ]);
    const now = new Date("2026-12-24T14:00:00Z");
    const gate = store.publicAccess;
    const a = "org_plg1aaaaaaaaaaaaaaaa", b = "org_inv1bbbbbbbbbbbbbbbb";
    const [left, right] = await Promise.all([gate.grant(a, 123, 1, now, "verified"), gate.grant(b, 456, 2, now, "verified")]);
    expect([left, right].sort()).toEqual(["capacity", "granted"]);
    const winner = left === "granted" ? a : b, loser = winner === a ? b : a;
    const human = winner === a ? 123 : 456;
    expect(await gate.status(winner, now)).toBe("granted");
    expect(await gate.status(loser, now)).toBe("capacity");
    expect(await gate.grant(winner, human, 3, now, "verified")).toBe("held");
    expect(await gate.grant(loser, human, 4, now, "verified")).toBe("used");
    expect((await store.rovaraAiAllowance(winner))?.allowanceUsdMicros).toBe(50_000_000);
    expect(await store.rovaraAiAllowance(loser)).toBeUndefined();
    expect(await store.trial(loser)).toBeUndefined();
    expect(await gate.status(undefined, new Date("2026-12-25T01:00:00Z"))).toBe("capacity");
  });
  it("persists the network challenge without counting retries twice", async () => {
    const gate = (await fresh()).publicAccess;
    const now = new Date("2026-12-24T14:00:00Z");
    // Five distinct requests a person: one person's own hour ends before the shared network's does.
    const attempt = (n: number, time = now) => gate.network("bucket", `user-${Math.floor(n / PERSON_REQUESTS_PER_HOUR)}`, String(n), time.toISOString(), now);
    for (let i = 0; i < 10; i++) {
      expect(await attempt(i)).toBe("ok");
      expect(await attempt(i)).toBe("ok");
    }
    expect(await attempt(10)).toBe("challenge");
    expect(await attempt(10, new Date(now.getTime() + 1000))).toBe("ok");
    // A sixth distinct request by one person is refused, on another network too; a retry of an earlier one is not.
    expect(await gate.network("bucket", "user-0", "sixth", now.toISOString(), now)).toBe("limited");
    expect(await gate.network("elsewhere", "user-0", "sixth", now.toISOString(), now)).toBe("limited");
    expect(await attempt(0)).toBe("ok");
  });
});
