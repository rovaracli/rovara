// The rollback record: what was live in an environment BEFORE this run (its web and app stacks), captured in its preflight.
import { stackName } from "../config.ts";
import type { PipelineConfig } from "../config.ts";
import type { PipelineEnv, Ports, RollbackRecord, StackPart } from "../types.ts";
import type { Inputs } from "./context.ts";
import { tagOfSha } from "./refs.ts";

export async function captureRollbackRecord(ports: Ports, config: PipelineConfig, env: PipelineEnv, inputs: Inputs, liveSha: string | null): Promise<RollbackRecord> {
  const stacks: RollbackRecord["stacks"] = {};
  for (const part of ["web", "app"] as StackPart[]) {
    const name = stackName(config, env, part);
    const described = await ports.cfn.describeStack(name);
    stacks[part] = described === null ? { status: "ABSENT", templateSha256: null } : { status: described.status, templateSha256: await ports.cfn.liveTemplateSha256(name) };
  }
  return {
    schema: 1,
    env,
    capturedAt: ports.clock.now().toISOString(),
    executionId: inputs.execId,
    cloud: { tag: liveSha === null ? null : await tagOfSha(ports, config, liveSha), sha: liveSha },
    stacks,
  };
}
