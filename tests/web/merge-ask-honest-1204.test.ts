// Batch 1204Y fixes: the merge ask's words say "Ready to merge" only when the Merge section's own facts say so; each other lock says what it is.
import { expect, it } from "vitest";
import { SessionViewReaderSchema } from "@agentx/contracts/web";
import { mergeAskWords, type MergeAskInput } from "../../packages/ui/src/screens/session/stream/merge-ask-state.js";
import { workspaceTask } from "../../packages/ui/src/screens/session/workspace-types.js";
import { pullRowsOf } from "../../packages/ui/src/screens/session/merge-facts.js";
import { workspaceFixture } from "./support/workspace-fixture.js";

const sha = "a".repeat(40), URL = "https://github.com/acme/payments/pull/42";
const tracked = (extra: Record<string, unknown> = {}) => ({ orgId: "org_aaaaaaaaaaaaaaaaaaaa", taskId: "11111111-1111-4111-8111-111111111111", repositoryId: "acme/payments", number: 42, version: 1, headSha: sha, draft: false, state: "open", baseBranch: "main", ci: "passing", ciBasis: "required", checksEverSeen: true, failingChecks: [], review: "approved", branch: "up_to_date", headByRovara: true, nudges: { count: 0 }, syncs: { day: "2026-12-04", count: 0 }, decisionDigest: "b".repeat(64), observedAt: "2026-12-04T10:00:00.000Z", ...extra });
const pull = (extra: Record<string, unknown> = {}) => pullRowsOf(workspaceTask(SessionViewReaderSchema.parse(workspaceFixture({}, { pullRequests: [{ repository: "acme/payments", number: 42, url: URL, state: "open" }], mergeTracking: [tracked(extra)] })))!, undefined);
const words = (extra: Partial<MergeAskInput> = {}, tracking: Record<string, unknown> = {}) => mergeAskWords({ pulls: pull(tracking), merge: undefined, view: undefined, reading: false, held: undefined, draftReason: () => "", ...extra });
it("the other locks: a reviewer's request, a conflict, a moved head, a read still in flight, Code's own not-ready words", () => {
 expect(words({ merge: { ready: true } }, { review: "changes_requested" }).kind).toBe("changes");
 expect(words({ merge: { ready: true } }, { branch: "conflicted" }).kind).toBe("conflict");
 expect(words({ pulls: pull().map(row => ({ ...row, drift: true })), merge: { ready: true } }).kind).toBe("changed");
 expect(words({ reading: true }).kind).toBe("checking");
 const notReady = words({ merge: { ready: false, message: "Checks haven't passed on the latest code." } });
 expect(notReady).toMatchObject({ kind: "not_ready", reason: "Checks haven't passed on the latest code." });
 expect(words({ merge: { ready: true } }).kind).toBe("ready");
 expect(words({ pulls: [] }).kind).toBe("unknown");
});
