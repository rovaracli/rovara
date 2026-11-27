// Gate: the deployed web app is the release, and it answers (the release's proof). Read-only: the web stack's outputs and two signed-out requests.
//   - the web stack's DeployedCloudSha output is the commit of the release tag (what runs is what was approved);
//   - <CloudUrl> answers 200 (the page shell);
//   - <base>/v1/web/me answers 401 signed out (the API is up and still refuses a caller with no session; a 200 there would be a broken sign-in check).
// Any other answer, a missing output or a failed connection fails the gate, so last-good does not move. A dry run executed nothing, so there is nothing to prove: skipped.
import { stackName } from "../config.ts";
import { baseUrlFromOutputs } from "../lib/releasecheck.ts";
import type { Gate } from "../types.ts";

export const WEB_LIVE_CHECKS = [{ path: "/app", status: 200 }, { path: "/v1/web/me", status: 401 }] as const;
const TIMEOUT_MS = 10_000;

export const gate: Gate = {
  name: "web-live",
  phases: ["proof"],
  async run(input) {
    if (input.dryRun === true) return { result: "skipped", skippedReason: "dry run: nothing was deployed, so there is nothing to prove", data: { holdsLastGood: true } };
    const web = stackName(input.config, input.env, "web");
    const stack = await input.ports.cfn.describeStack(web);
    if (stack === null) return { result: "fail", failures: [`${web} does not exist`] };
    const failures: string[] = [];
    const deployed = stack.outputs.DeployedCloudSha;
    if (deployed !== input.manifest.cloud.sha) failures.push(`${web} says it runs ${deployed === undefined ? "no DeployedCloudSha" : deployed.slice(0, 12)}, not the release ${input.manifest.cloud.tag} (${input.manifest.cloud.sha.slice(0, 12)})`);
    const base = baseUrlFromOutputs(stack.outputs);
    if (base === null) failures.push(`${web} has no CloudUrl output to ask`);
    else {
      for (const check of WEB_LIVE_CHECKS) {
        const answer = await input.ports.http.get(`${base}${check.path}`, TIMEOUT_MS);
        if (answer.status !== check.status) failures.push(`${check.path} answered ${answer.status === 0 ? "nothing (no connection)" : answer.status}, not ${check.status}`);
      }
    }
    return failures.length === 0 ? { result: "pass", data: { base, sha: input.manifest.cloud.sha } } : { result: "fail", failures };
  },
};
