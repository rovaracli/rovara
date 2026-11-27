// The release pipeline's own gates (#381): web-live (the proof) and contract-drift (the pinned snapshot, as CI runs it), and the rollback plan it prints.
import { describe, expect, it } from "vitest";
import { TEXT_RULES_READ, gate as contractDrift } from "../../ops/pipeline/gates/contract-drift.gate.ts";
import { gate as webLive } from "../../ops/pipeline/gates/web-live.gate.ts";
import { buildLastGood, parseLastGood } from "../../ops/pipeline/lib/lastgood.ts";
import { CLOUD_RELEASE_PIPELINE_NAME, planRollback } from "../../ops/pipeline/lib/rollbackplan.ts";
import type { GateInput, Manifest } from "../../ops/pipeline/types.ts";
import { EXEC8, EXEC_ID, config, liveStack, makePorts, newState, seedLastGood, sha, stackFor } from "./pipeline-stage-fakes.ts";
import type { FakeState } from "./pipeline-stage-fakes.ts";

const manifest = (tag = "v0.13.10", at = sha("4")): Manifest => ({
  schema: 1, executionId: EXEC_ID, exec8: EXEC8, createdAt: "x", mode: "release",
  cloud: { tag, sha: at, ref: "pushed-tag", trunk: "cloud/next", liveSha: { beta: sha("3"), production: null } }, stages: {},
});
const world = (): FakeState => {
  const state = newState();
  liveStack(state, stackFor("beta", "web"), { outputs: { CloudUrl: "https://beta.cloud.example.test/app", DeployedCloudSha: sha("3") } });
  return state;
};
const input = (state: FakeState, over: Partial<GateInput> = {}): GateInput => ({
  env: "beta", phase: "proof", region: "us-east-1", config, changeSets: [], ports: makePorts(state), log: () => undefined,
  dirs: { pipeline: "/pipeline", cloud: "/work/cloud", out: "out", work: "/work" }, manifest: manifest(), ...over,
});

describe("gate web-live", () => {
  it("passes when the web stack runs the release, the page answers 200 and the API refuses a caller with no session", async () => {
    const state = world();
    state.stacks[stackFor("beta", "web")]!.outputs.DeployedCloudSha = sha("4");
    const asked: string[] = [];
    state.http = (url) => { asked.push(url); return url.endsWith("/v1/web/me") ? 401 : 200; };
    expect((await webLive.run(input(state))).result).toBe("pass");
    expect(asked).toEqual(["https://beta.cloud.example.test/app", "https://beta.cloud.example.test/v1/web/me"]);
  });

  it("fails on another commit, a signed-out 200, a 5xx, no connection or no address; skips (holding last-good) in a dry run", async () => {
    const state = world();
    state.http = (url) => (url.endsWith("/v1/web/me") ? 401 : 200);
    expect(await webLive.run(input(state))).toMatchObject({ result: "fail", failures: [expect.stringMatching(/not the release v0.13.10/u) as unknown] });
    state.stacks[stackFor("beta", "web")]!.outputs.DeployedCloudSha = sha("4");
    for (const [answer, text] of [[() => 200, /\/v1\/web\/me answered 200, not 401/u], [(url: string) => (url.endsWith("/app") ? 502 : 401), /\/app answered 502/u], [() => 0, /no connection/u]] as const) {
      state.http = answer;
      expect(await webLive.run(input(state))).toMatchObject({ result: "fail", failures: expect.arrayContaining([expect.stringMatching(text)]) as unknown });
    }
    delete state.stacks[stackFor("beta", "web")]!.outputs.CloudUrl;
    expect(await webLive.run(input(state))).toMatchObject({ result: "fail", failures: [expect.stringMatching(/no CloudUrl/u) as unknown] });
    expect(await webLive.run(input(state, { dryRun: true }))).toMatchObject({ result: "skipped", data: { holdsLastGood: true } });
  });
});

describe("gate contract-drift", () => {
  const ok = "Code ae914d62b (ae914d62b) against this repository: 92 schemas compared\nCode text ae914d62b (ae914d62b): 48 sentences read, 0 refused by Cloud's strict parsers.";

  it("runs the candidate's own check against its pinned snapshot, without AWS credentials, and needs the Code text line", async () => {
    expect(TEXT_RULES_READ.test(ok.split("\n")[1]!)).toBe(true);
    const state = world();
    state.exec = (cmd, args) => (cmd === "npm" && args.join(" ") === "run contract:drift -- check" ? { code: 0, stdout: ok, stderr: "" } : { code: 0, stdout: "", stderr: "" });
    state.files["/work/cloud/package.json"] = '{"scripts":{"contract:drift":"tsx scripts/contract-drift.ts"}}';
    expect((await contractDrift.run(input(state, { phase: "preflight" }))).result).toBe("pass");
    const run = state.execRuns!.find((r) => r.cmd === "npm")!;
    expect(run).toMatchObject({ cwd: "/work/cloud", awsRemoved: true });
    expect(run.args).not.toContain("--code-ref");
    state.exec = () => ({ code: 0, stdout: ok.split("\n")[0]!, stderr: "" });
    expect(await contractDrift.run(input(state, { phase: "preflight" }))).toMatchObject({ result: "fail", failures: [expect.stringMatching(/never read Code's sentences/u) as unknown] });
    state.exec = () => ({ code: 1, stdout: "DRIFT runs.get: field x", stderr: "" });
    expect(await contractDrift.run(input(state, { phase: "preflight" }))).toMatchObject({ result: "fail", failures: ["contract:drift exited 1", "DRIFT runs.get: field x"] });
    delete state.files["/work/cloud/package.json"];
    expect(await contractDrift.run(input(state, { phase: "preflight" }))).toMatchObject({ result: "fail", failures: [expect.stringMatching(/no contract:drift script/u) as unknown] });
  });
});

describe("rollback-plan", () => {
  it("plans a rollback as one hand-started run of the pipeline with the older tag, checked against the live Cloud and the floors", async () => {
    const state = world();
    state.stacks[stackFor("beta", "web")]!.outputs.DeployedCloudSha = sha("4");
    seedLastGood(state, "beta");
    const previous = parseLastGood(state.ssm["/rovara-cloud/beta/cloud-release/last-good"]!);
    state.ssm["/rovara-cloud/beta/cloud-release/last-good"] = JSON.stringify(buildLastGood(manifest(), "beta", [], previous, new Date(0)));
    state.files["/pipeline/ops/pipeline/rollback-floors.json"] = JSON.stringify({ schema: 1, floors: {} });
    const lines = await planRollback({ ports: makePorts(state), config, env: "beta", which: "previous", pipelineDir: "/pipeline" });
    expect(lines.join("\n")).toContain(`aws codepipeline start-pipeline-execution --name ${CLOUD_RELEASE_PIPELINE_NAME} --source-revisions actionName=GitHub,revisionType=COMMIT_ID,revisionValue=${sha("3")} --variables name=PIPELINE_MODE,value=rollback   (v0.13.9)`);
    await expect(planRollback({ ports: makePorts(state), config, env: "beta", which: "last-good", pipelineDir: "/pipeline" })).rejects.toThrow(/already what beta runs/u);
    state.files["/pipeline/ops/pipeline/rollback-floors.json"] = JSON.stringify({ schema: 1, floors: { web: [{ sha: sha("4"), reason: "readers older than this refuse the stored state" }] } });
    await expect(planRollback({ ports: makePorts(state), config, env: "beta", which: "previous", pipelineDir: "/pipeline" })).rejects.toThrow(/below the web floor/u);
  });
});
