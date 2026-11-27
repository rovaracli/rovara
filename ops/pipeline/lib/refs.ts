// The release ref (#381): the one vX.Y.Z tag on the commit the run was started from, on the trunk (config.json trunkBranches). No fallback of any kind.
import { releaseTagRegex } from "../config.ts";
import type { PipelineConfig } from "../config.ts";
import { StageError } from "../types.ts";
import type { PipelineEnv, Ports } from "../types.ts";

export interface ResolvedRef { tag: string; sha: string; ref: "pushed-tag"; trunk: string }

const SHA40 = /^[0-9a-f]{40}$/u;

const versionOf = (tag: string): [number, number, number] => {
  const parts = tag.slice(1).split(".").map((part) => Number(part));
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
};
export function compareTags(a: string, b: string): number {
  const x = versionOf(a);
  const y = versionOf(b);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

async function trunksOf(ports: Ports, config: PipelineConfig): Promise<string[]> {
  await ports.git.fetchTags();
  const trunks: string[] = [];
  for (const branch of config.trunkBranches) if (await ports.git.fetchBranch(branch)) trunks.push(branch);
  if (trunks.length === 0) throw new StageError("REF_FAILED", `none of the trunk branches (${config.trunkBranches.join(", ")}) exists on origin`);
  return trunks;
}

/** The trunk a commit is on, or a refusal: off the trunk, or unknown to git here. */
async function trunkOf(ports: Ports, trunks: readonly string[], commit: string, what: string): Promise<string> {
  let trunk: string | null = null;
  try { for (const branch of trunks) if (trunk === null && await ports.git.isAncestor(commit, `origin/${branch}`)) trunk = branch; } catch {
    throw new StageError("REF_FAILED", `${what} is not known to git here, so it cannot be shown to be on ${trunks.join(" or ")}: nothing is released`);
  }
  if (trunk === null) throw new StageError("REF_FAILED", `${what} is not on ${trunks.join(" or ")}: this pipeline releases only tags cut from the trunk`);
  return trunk;
}

/**
 * The release: the tag that started the run, read from the run's source commit (the trigger's commit, or the tag a hand-started run names as its source revision). The commit must
 * be on the trunk and carry exactly ONE vX.Y.Z tag: a commit with no release tag, or with two, releases nothing.
 */
export async function resolvePushedTag(ports: Ports, config: PipelineConfig, commit: string | null): Promise<ResolvedRef> {
  if (commit === null || !SHA40.test(commit)) throw new StageError("REF_FAILED", "CLOUD_SOURCE_COMMIT, the full 40-character commit the run was started from, is missing or malformed: no release is chosen");
  const pattern = releaseTagRegex(config);
  const trunk = await trunkOf(ports, await trunksOf(ports, config), commit, `the source commit ${commit.slice(0, 9)}`);
  const onCommit: string[] = [];
  for (const tag of (await ports.git.tags()).filter((t) => pattern.test(t)).sort((a, b) => compareTags(b, a))) {
    try { if ((await ports.git.revParse(`refs/tags/${tag}^{commit}`)) === commit) onCommit.push(tag); } catch { /* an unreadable tag is not on this commit */ }
  }
  if (onCommit.length === 0) throw new StageError("REF_FAILED", `the source commit ${commit.slice(0, 9)} carries no vX.Y.Z release tag: this pipeline releases release tags only`);
  if (onCommit.length > 1) throw new StageError("REF_FAILED", `the source commit ${commit.slice(0, 9)} carries ${onCommit.length} release tags (${onCommit.join(", ")}): it is not clear which one to release, so none is`);
  return { tag: onCommit[0]!, sha: commit, ref: "pushed-tag", trunk };
}

/** A named release tag (the rollback plan's target): it must exist, and its commit must be on the trunk. */
export async function resolveTag(ports: Ports, config: PipelineConfig, tag: string): Promise<{ tag: string; sha: string; trunk: string }> {
  if (!releaseTagRegex(config).test(tag)) throw new StageError("REF_FAILED", `${tag} is not a release tag (vX.Y.Z)`);
  const trunks = await trunksOf(ports, config);
  if (!(await ports.git.tags()).includes(tag)) throw new StageError("REF_FAILED", `the release tag ${tag} does not exist`);
  const sha = await ports.git.revParse(`refs/tags/${tag}^{commit}`);
  return { tag, sha, trunk: await trunkOf(ports, trunks, sha, `${tag} (${sha.slice(0, 9)})`) };
}

/** The release tag (if any) whose commit is `sha`: for the rollback record's "live tag". */
export async function tagOfSha(ports: Ports, config: PipelineConfig, sha: string): Promise<string | null> {
  const pattern = releaseTagRegex(config);
  const tags = (await ports.git.tags()).filter((tag) => pattern.test(tag)).sort((a, b) => compareTags(b, a));
  for (const tag of tags) {
    try {
      if ((await ports.git.revParse(`refs/tags/${tag}^{commit}`)) === sha) return tag;
    } catch { /* an unreadable tag is not the one */ }
  }
  return null;
}

/** The Cloud sha live in an environment: the web stack's DeployedCloudSha output; absent is null, never guessed. */
export async function readLiveCloudSha(ports: Ports, web: string): Promise<{ sha: string | null; warnings: string[] }> {
  const stack = await ports.cfn.describeStack(web);
  const value = stack?.outputs.DeployedCloudSha;
  const sha = value !== undefined && SHA40.test(value) ? value : null;
  return { sha, warnings: sha === null ? [`no DeployedCloudSha output on the web stack (${web}): the live Cloud sha is unknown`] : [] };
}

export interface ModeDecision { mode: "release" | "rollback" | "adoption"; warnings: string[] }

/**
 * The run's mode. PIPELINE_MODE=adopt: the tag must be what is live (the check-only run). PIPELINE_MODE=rollback: the tag must be what is live or older (a rollback never moves
 * Cloud forward), and not the live one itself (that changes nothing). Otherwise a release: a tag OLDER than what is live is refused, since a pushed tag never rolls Cloud back
 * on its own. An unknown live sha cannot be judged: a warning, never a guess.
 */
export async function decideMode(ports: Ports, args: { resolved: ResolvedRef; liveSha: string | null; adopt: boolean; env: PipelineEnv; declared: boolean }): Promise<ModeDecision> {
  const { resolved, liveSha, env } = args;
  const warnings: string[] = [];
  const behindLive = async (): Promise<boolean | null> => {
    if (liveSha === null || liveSha === resolved.sha) return false;
    try { return await ports.git.isAncestor(resolved.sha, liveSha); } catch { return null; }
  };
  if (args.adopt) {
    if (args.declared) throw new StageError("REFUSED", "an adoption run cannot also be a rollback");
    if (liveSha !== null && liveSha !== resolved.sha) throw new StageError("REFUSED", `adoption: ${resolved.tag} (${resolved.sha.slice(0, 9)}) is not what is live (${liveSha.slice(0, 9)})`);
    if (liveSha === null) warnings.push("adoption with an unknown live Cloud sha: the empty change sets are the proof");
    return { mode: "adoption", warnings };
  }
  if (args.declared) {
    if (liveSha === null) warnings.push("a rollback is declared but the live Cloud sha is unknown, so it cannot be proven that the tag does not move Cloud forward");
    else if (liveSha === resolved.sha) throw new StageError("ROLLBACK_REFUSED", `PIPELINE_MODE=rollback with ${resolved.tag}, which is what ${env} runs, changes nothing: start the run with an older tag`);
    else if ((await behindLive()) !== true) throw new StageError("ROLLBACK_REFUSED", `PIPELINE_MODE=rollback, but ${resolved.tag} (${resolved.sha.slice(0, 9)}) is not older than the live Cloud (${liveSha.slice(0, 9)}): a rollback never moves Cloud forward`);
    return { mode: "rollback", warnings };
  }
  if (liveSha === null) return { mode: "release", warnings };
  const behind = await behindLive();
  if (behind === null) warnings.push(`the live Cloud sha ${liveSha.slice(0, 9)} is not in this repository, so a rollback cannot be told from a release`);
  if (behind === true) throw new StageError("ROLLBACK_REFUSED", `${resolved.tag} (${resolved.sha.slice(0, 9)}) is older than what ${env} runs (${liveSha.slice(0, 9)}): a tag never rolls Cloud back unless the run says so (start it by hand with that tag as the source revision and PIPELINE_MODE=rollback)`);
  return { mode: "release", warnings };
}
