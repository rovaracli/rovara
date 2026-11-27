// Against the REAL stacks: synthesizes web and app with the contexts the pipeline itself passes (ops/pipeline/switches.json, both rows), so ops/pipeline/protected.json can
// never drift from the infra: every listed logical id exists with the listed type, every stateful resource is listed, and the web stack's DeployedCloudSha output appears only
// when the context names the commit. Needs `npm run build:web` first (like the other Cloud synth tests). No AWS.
import { readFileSync } from "node:fs";
import type { Stack } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { buildAgentXApp } from "../../infra/lib/app.js";
import { parseProtected } from "../../ops/pipeline/lib/protected.ts";
import { contextArgs } from "../../ops/pipeline/switches.ts";

type Resource = { Type: string };
type Doc = { Resources: Record<string, Resource>; Outputs?: Record<string, unknown> };
const list = parseProtected(readFileSync(new URL("../../ops/pipeline/protected.json", import.meta.url), "utf8"));
const account = { resolved: "123456789012", expected: "123456789012" };
const SHA = "a".repeat(40);

const web = (env: "beta" | "production", extra: Record<string, string> = {}): Record<string, Doc> => {
  const app = buildAgentXApp({ ...contextArgs(env, undefined, account), ...extra });
  return { web: Template.fromStack(app.node.findChild("RovaraCloudWeb") as Stack).toJSON() as Doc, app: Template.fromStack(app.node.findChild("RovaraCloudApp") as Stack).toJSON() as Doc };
};

const variants: Array<[string, Record<string, Doc>]> = [["beta", web("beta")], ["production", web("production")]];

describe("protected.json against the synthesized stacks", () => {
  it("every listed logical id exists with the listed type in at least one variant, and never with another type", () => {
    for (const [part, ids] of Object.entries(list.parts)) {
      for (const [id, type] of Object.entries(ids)) {
        const seen = variants.map(([, docs]) => docs[part]?.Resources[id]?.Type).filter((t): t is string => t !== undefined);
        expect(seen.length, `${part}/${id} is in no synthesized template`).toBeGreaterThan(0);
        expect(new Set(seen), `${part}/${id}`).toEqual(new Set([type]));
      }
    }
  });

  it("every resource of a stateful type is on the list (the type backstop is a safety net, not the plan)", () => {
    for (const [name, docs] of variants) {
      for (const [part, doc] of Object.entries(docs)) {
        for (const [id, resource] of Object.entries(doc.Resources)) {
          if (list.statefulTypes.includes(resource.Type)) expect(Object.hasOwn(list.parts[part] ?? {}, id), `${name}: ${part}/${id} (${resource.Type}) is stateful but not on the list`).toBe(true);
        }
      }
    }
  });

  it("lists what another stack holds as a hand-set parameter, and the web and app stacks' data", () => {
    expect(Object.keys(list.parts.web!)).toContain("ServerServiceRole3DA1B1D6"); // the gateway's CloudSettingsRoleArn
    expect(Object.keys(list.parts.web!)).toEqual(expect.arrayContaining(["State1C20CC9A", "CompaniesAF68172A", "Assets9A31D427", "Distribution830FAC52", "SignInKey10D719B2"]));
    expect(Object.keys(list.parts.app!)).toEqual(["CodeClientSecretE7B5CF94"]);
    expect(Object.keys(list.parts).sort()).toEqual(["app", "web"]);
  });

});

describe("the pipeline's own output on the web stack", () => {
  it("absent without the context: a hand deploy and every pinned template are unchanged", () => {
    for (const doc of Object.values(web("beta"))) expect(Object.keys(doc.Outputs ?? {})).not.toContain("DeployedCloudSha");
  });

  it("DeployedCloudSha on the web stack with the context; the app stack carries none, and an output adds no resource", () => {
    const w = web("beta", { rovaraCloudSha: SHA });
    expect(w.web!.Outputs).toHaveProperty("DeployedCloudSha.Value", SHA);
    expect(Object.keys(w.app!.Outputs ?? {})).not.toContain("DeployedCloudSha");
    expect(Object.keys(w.web!.Resources)).toEqual(Object.keys(web("beta").web!.Resources));
  });

  it("refuses a context that is not a 40-hex sha", () => {
    for (const bad of ["main", "ABCDEF", "a".repeat(39), "g".repeat(40)]) expect(() => web("beta", { rovaraCloudSha: bad }), bad).toThrow(/40-character lowercase hex/);
  });
});
