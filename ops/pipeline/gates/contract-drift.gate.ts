// Gate: the release's own contract-drift check (#381), as CI runs it: the candidate tree's `npm run contract:drift -- check` against the Code contract snapshot pinned in that tree
// (tests/fixtures/code-contract-snapshot), which compares Code's schemas with Cloud's strict ones and reads Code's pinned sentences with Cloud's strict text parsers.
// It reads no Code install, clone or commit: the snapshot is the tree's own file. The check runs without AWS credentials. It writes nothing.
import { NO_AWS_ENV } from "../lib/gate-env.ts";
import type { Gate } from "../types.ts";

/** The line the drift check prints once it has read Code's sentences: a pass without it proves nothing about them (a tree older than the text rules). */
export const TEXT_RULES_READ = /^Code text [0-9a-f]+ .*sentences read/u;

export const gate: Gate = {
  name: "contract-drift",
  phases: ["preflight"],
  async run(input) {
    const dir = input.dirs.cloud;
    if (dir === null) return { result: "fail", failures: ["no candidate tree to check"] };
    const pkg = `${dir}/package.json`;
    if (!input.ports.fs.exists(pkg) || !input.ports.fs.readText(pkg).includes('"contract:drift"')) return { result: "fail", failures: ["the candidate tree has no contract:drift script, so it cannot vouch for itself"] };
    const run = await input.ports.exec("npm", ["run", "contract:drift", "--", "check"], { cwd: dir, env: NO_AWS_ENV });
    const lines = `${run.stdout}\n${run.stderr}`.split("\n").map((l) => l.trimEnd()).filter((l) => l !== "");
    for (const line of lines.slice(-6)) input.log(line);
    if (run.code !== 0) {
      const findings = lines.filter((l) => /^(DRIFT|STALE|TEXT)\b/u.test(l) || /refused by Cloud/u.test(l)).slice(0, 6).map((l) => l.slice(0, 240));
      return { result: "fail", failures: [`contract:drift exited ${run.code}${findings.length === 0 ? `: ${lines.slice(-2).join(" / ")}` : ""}`, ...findings] };
    }
    if (!lines.some((l) => TEXT_RULES_READ.test(l))) return { result: "fail", failures: ["the drift check passed but never read Code's sentences, so it proves nothing about them"] };
    return { result: "pass", data: { summary: lines.filter((l) => /^Code /u.test(l)).slice(0, 2) } };
  },
};
