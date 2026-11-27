import { describe, expect, it } from "vitest";
import { CLOUD_PIPELINE_BOOTSTRAP_QUALIFIER, CLOUD_PIPELINE_BRANCH } from "../../infra/lib/cloud-release-pipeline.js";
import { cloudReleaseRecordsPrefix } from "../../infra/lib/cloud-boundary.js";
import { cloudAppStackName } from "../../infra/lib/cloud-app.js";
import { cloudWebStackName } from "../../infra/lib/cloud-web.js";
import { changeSetNameFor, lastGoodParameter, parseConfig, parseGatePolicy, releaseTagRegex, ssmPrefixFor, stackName } from "../../ops/pipeline/config.ts";
import { compareTags, decideMode, readLiveCloudSha, resolveTag, tagOfSha } from "../../ops/pipeline/lib/refs.ts";
import type { ResolvedRef } from "../../ops/pipeline/lib/refs.ts";
import { config, liveStack, makePorts, newState, sha, stackFor } from "./pipeline-stage-fakes.ts";
import { readFileSync, readdirSync } from "node:fs";

describe("pipeline stage CLI: layout config", () => {
  it("keeps the trunk and the bootstrap qualifier equal to the pipeline stack's", () => {
    expect(config.trunkBranches).toContain(CLOUD_PIPELINE_BRANCH);
    expect(config.bootstrapQualifier).toBe(CLOUD_PIPELINE_BOOTSTRAP_QUALIFIER);
    expect(config.releaseCheck.paths).toEqual(["/app", "/v1/web/me"]);
  });

  it("derives the stack names the infra uses, for both environments, and names no gateway stack", () => {
    for (const env of ["beta", "production"] as const) {
      expect(stackName(config, env, "web")).toBe(cloudWebStackName(env));
      expect(stackName(config, env, "app")).toBe(cloudAppStackName(env));
    }
    expect(Object.keys(config.stackNames).sort()).toEqual(["app", "web"]);
  });

  it("names every stack id the cdk app builds, and keeps last-good under the prefix the pipeline's roles may write (never the old pipeline's /release/)", () => {
    const app = readFileSync("infra/lib/app.ts", "utf8");
    for (const id of Object.values(config.stackIds)) expect(app).toContain(`"${id}"`);
    expect(lastGoodParameter(config, "beta")).toBe("/rovara-cloud/beta/cloud-release/last-good");
    for (const env of ["beta", "production"] as const) expect(`${ssmPrefixFor(config, env)}/`).toBe(cloudReleaseRecordsPrefix(env));
    expect(changeSetNameFor("1a2b3c4d")).toBe("rovara-pipeline-1a2b3c4d");
  });

  it("refuses a malformed config or gate policy", () => {
    const good = JSON.parse(readFileSync("ops/pipeline/config.json", "utf8")) as Record<string, unknown>;
    expect(() => parseConfig(JSON.stringify({ ...good, schema: 2 }))).toThrow(/schema/u);
    expect(() => parseConfig(JSON.stringify({ ...good, trunkBranches: [] }))).toThrow(/trunkBranches/u);
    expect(() => parseConfig(JSON.stringify({ ...good, ssmPrefix: "rovara/{env}" }))).toThrow(/ssmPrefix/u);
    expect(() => parseConfig(JSON.stringify({ ...good, ssmPrefix: "/rovara-cloud/{env}/release" }))).toThrow(/old pipeline's records/u);
    expect(() => parseConfig(JSON.stringify({ ...good, stackNames: { ...(good.stackNames as object), web: "fixed-name" } }))).toThrow(/stackNames.web/u);
    expect(() => parseGatePolicy(JSON.stringify({ schema: 1, required: { preflight: [] } }))).toThrow(/change-sets/u);
    expect(releaseTagRegex(config).test("v1.2.3")).toBe(true);
    expect(releaseTagRegex(config).test("v1.2.3-rc1")).toBe(false);
  });

  it("requires only gates that exist as files, and the protected-resource gate for change sets", () => {
    const policy = parseGatePolicy(readFileSync("ops/pipeline/gate-policy.json", "utf8"));
    const files = new Set(readdirSync("ops/pipeline/gates").filter((name) => name.endsWith(".gate.ts")).map((name) => name.slice(0, -".gate.ts".length)));
    for (const names of Object.values(policy.required)) for (const name of names) expect(files.has(name), name).toBe(true);
    expect(policy.required).toEqual({ preflight: ["gitleaks", "own-key-backfill", "contract-drift", "rollback-floor"], "change-sets": ["change-set-integrity", "protected"], proof: ["web-live"] });
  });
});

describe("pipeline stage CLI: tags", () => {
  it("compares versions numerically, not as text", () => {
    expect(compareTags("v0.13.10", "v0.13.9")).toBeGreaterThan(0);
    expect(compareTags("v1.0.0", "v0.99.99")).toBeGreaterThan(0);
  });

  it("a named tag (the rollback plan's) must be a release tag, exist and be on the trunk", async () => {
    expect(await resolveTag(makePorts(newState()), config, "v0.13.2")).toEqual({ tag: "v0.13.2", sha: sha("2"), trunk: "cloud/next" });
    const ports = makePorts(newState());
    await expect(resolveTag(ports, config, "cloud/next")).rejects.toMatchObject({ exitName: "REF_FAILED" });
    await expect(resolveTag(ports, config, "v0.15.0-rc1")).rejects.toThrow(/not a release tag/u);
    await expect(resolveTag(ports, config, "v9.9.9")).rejects.toThrow(/does not exist/u);
    await expect(resolveTag(ports, config, "v0.14.0")).rejects.toThrow(/not on cloud\/next/u);
    await expect(resolveTag(makePorts(newState({ branches: { "cloud/next": false } })), config, "v0.13.2")).rejects.toThrow(/none of the trunk branches/u);
  });

  it("tolerates a missing legacy trunk branch when another listed trunk exists (the move to mainline)", async () => {
    const moved = { ...config, trunkBranches: ["cloud/next", "mainline"] };
    expect((await resolveTag(makePorts(newState({ branches: { "cloud/next": false, mainline: true } })), moved, "v0.13.2")).trunk).toBe("mainline");
  });

  it("finds the tag of a sha", async () => {
    const ports = makePorts(newState());
    expect(await tagOfSha(ports, config, sha("3"))).toBe("v0.13.9");
    expect(await tagOfSha(ports, config, sha("5"))).toBeNull();
  });
});

describe("pipeline stage CLI: live Cloud sha and mode", () => {
  const resolved = (tag: string, at: string): ResolvedRef => ({ tag, sha: sha(at), ref: "pushed-tag", trunk: "cloud/next" });
  const decide = (over: { tag?: string; at?: string; liveSha: string | null; adopt?: boolean; declared?: boolean }) =>
    decideMode(makePorts(newState()), { resolved: resolved(over.tag ?? "v0.13.10", over.at ?? "4"), liveSha: over.liveSha, adopt: over.adopt ?? false, env: "beta", declared: over.declared ?? false });

  it("reads DeployedCloudSha from the web stack, and says when it is absent", async () => {
    const state = newState();
    liveStack(state, stackFor("beta", "web"), { outputs: { DeployedCloudSha: sha("3") } });
    expect(await readLiveCloudSha(makePorts(state), stackFor("beta", "web"))).toEqual({ sha: sha("3"), warnings: [] });
    const absent = newState();
    liveStack(absent, stackFor("beta", "web"));
    const none = await readLiveCloudSha(makePorts(absent), stackFor("beta", "web"));
    expect(none.sha).toBeNull();
    expect(none.warnings[0]).toMatch(/unknown/u);
  });

  it("is a release when the tag is newer than or equal to what is live", async () => {
    expect((await decide({ liveSha: sha("3") })).mode).toBe("release");
    expect((await decide({ tag: "v0.13.9", at: "3", liveSha: sha("3") })).mode).toBe("release");
  });

  it("refuses a tag older than what is live unless the run declares a rollback, which then cannot move Cloud forward or change nothing", async () => {
    await expect(decide({ tag: "v0.13.2", at: "2", liveSha: sha("4") })).rejects.toMatchObject({ exitName: "ROLLBACK_REFUSED" });
    expect((await decide({ tag: "v0.13.2", at: "2", liveSha: sha("4"), declared: true })).mode).toBe("rollback");
    await expect(decide({ liveSha: sha("3"), declared: true })).rejects.toThrow(/never moves Cloud forward/u);
    await expect(decide({ liveSha: sha("4"), declared: true })).rejects.toThrow(/changes nothing/u);
    const unknown = await decide({ tag: "v0.13.2", at: "2", liveSha: null, declared: true });
    expect(unknown.mode).toBe("rollback");
    expect(unknown.warnings[0]).toMatch(/cannot be proven/u);
  });

  it("cannot tell a rollback without the live sha, and does not guess when the live sha is not in the repository", async () => {
    expect(await decide({ tag: "v0.13.2", at: "2", liveSha: null })).toEqual({ mode: "release", warnings: [] });
    const notHere = await decide({ tag: "v0.13.2", at: "2", liveSha: sha("7") });
    expect(notHere.mode).toBe("release");
    expect(notHere.warnings[0]).toMatch(/not in this repository/u);
  });

  it("an adoption run takes only the tag that is live, and is never also a rollback", async () => {
    expect((await decide({ tag: "v0.13.9", at: "3", liveSha: sha("3"), adopt: true })).mode).toBe("adoption");
    await expect(decide({ tag: "v0.13.2", at: "2", liveSha: sha("3"), adopt: true })).rejects.toThrow(/not what is live/u);
    await expect(decide({ tag: "v0.13.9", at: "3", liveSha: sha("3"), adopt: true, declared: true })).rejects.toThrow(/cannot also be a rollback/u);
    expect((await decide({ tag: "v0.13.9", at: "3", liveSha: null, adopt: true })).warnings[0]).toMatch(/empty change sets are the proof/u);
  });
});
