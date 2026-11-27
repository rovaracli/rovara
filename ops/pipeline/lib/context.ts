// What every step gets: the environment, its settings row, the config, the inputs (flags and env), the ports and a logger.
import type { PipelineConfig } from "../config.ts";
import type { SwitchesRow } from "../switches.ts";
import type { Gate, Manifest, PipelineEnv, Ports, StackPart, StepName } from "../types.ts";

export interface Inputs {
  execId: string;
  /** CLOUD_SOURCE_COMMIT: the commit the run was started from (the trigger's, or the source revision a hand-started run names). Beta's preflight releases the one release tag on it. */
  cloudSourceCommit: string | null;
  /** PIPELINE_MODE=rollback: a declared rollback (an older tag, started by hand). A pushed tag never rolls back on its own. */
  declaredRollback: boolean;
  /** PIPELINE_MODE=adopt (or --adopt / PIPELINE_ADOPT=1): the check-only run. Every change set must be empty; it records the live release as last good. */
  adopt: boolean;
  /** rollback-plan only (--target): which recorded release to plan the rollback to. */
  target: string | null;
  dryRun: boolean;
  region: string | null;
  /** The account this stage deploys into (ROVARA_EXPECTED_DEPLOY_ACCOUNT): from a pipeline variable, never from git. Reached only through its CDK bootstrap roles. */
  expectedAccount: string | null;
  manifestPath: string | null;
  outDir: string;
  workDir: string;
}

export interface StepContext {
  env: PipelineEnv;
  step: StepName;
  config: PipelineConfig;
  row: SwitchesRow;
  /** The cdk context of the web and app stacks, from switches.json. Injected so tests need no file. */
  contextFor(): Record<string, string>;
  codeUrl: string;
  /** The account STS reported for this run (set by the runner after the check); null before. */
  account: string | null;
  inputs: Inputs;
  ports: Ports;
  gates: readonly Gate[];
  /** The gate names each phase must have. */
  requiredGates: Record<string, string[]>;
  pipelineDir: string;
  /** Runs the commands of the common build (and the web build when `web`) in the candidate tree. */
  log: (line: string) => void;
}

export const PARTS_OF_WEB_APP: readonly StackPart[] = ["app", "web"];

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function exec8Of(execId: string): string {
  return execId.slice(0, 8);
}

export type { Manifest };
