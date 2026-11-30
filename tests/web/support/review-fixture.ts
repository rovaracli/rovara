import { createHash } from "node:crypto";
import { workspaceWorkflow } from "./workspace-fixture.js";

const REPOSITORIES = [{ repositoryId: "payments", commitSha: "2".repeat(40), treeSha: "3".repeat(40), baseCommitSha: "1".repeat(40) }];
// The candidate's digest is the SHA-256 of its canonical manifest, as the contract checks it.
export const DIGEST = createHash("sha256").update(JSON.stringify({ schemaVersion: 1, repositories: REPOSITORIES })).digest("hex");
const review = (role: string, findings: unknown[]) => ({ candidateDigest: DIGEST, operationId: "6a756d44-f9d4-43f2-bc1c-8298e1296d5b", provider: "amazon-bedrock", readOnly: true, recordedAt: "2026-11-15T01:17:00.000Z", role, status: findings.length === 0 ? "PASS" : "FINDINGS", version: "us.anthropic.claude-sonnet-4-6", findings });
export function blockedByFindings(findings: unknown[], security: unknown[] = []) {
 return { workflow: { ...workspaceWorkflow(), stage: "REVIEW", state: "BLOCKED", blockReason: "the code review did not pass", candidate: { schemaVersion: 1, digest: DIGEST, repositories: REPOSITORIES }, reviews: [review("CRITIC", findings), review("SECURITY", security)] } };
}
export const FINDINGS = [
 { advisory: false, origin: "INTRODUCED", severity: "LOW", file: "src/pages/Blog.jsx", text: "Blog.jsx injects blog.css after first render." },
 { advisory: true, origin: "INTRODUCED", severity: "LOW", text: "An advisory note that does not block." },
];
export const SECURITY = [{ advisory: true, origin: "INTRODUCED", severity: "LOW", text: "A security finding always blocks." }];
