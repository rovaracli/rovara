// UI-COMPOSER-1: the smart Just answer has no deployment switch. The web stack has no AnswersEnabled parameter, the server gets no ROVARA_ANSWERS_ENABLED, and nothing in the server or its scripts reads one.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App } from "aws-cdk-lib";
import { Code } from "aws-cdk-lib/aws-lambda";
import { Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { ANSWERS_ROUTES } from "../../packages/cloud-server/src/answers-routes.js";
import { ROUTES } from "../../packages/cloud-server/src/routes.js";
import { CloudWebStack } from "../../infra/lib/cloud-web.js";

const built = (() => { const dir = mkdtempSync(join(tmpdir(), "cloud-web-answers-")); mkdirSync(join(dir, "assets")); writeFileSync(join(dir, "index.html"), "<!doctype html>"); return dir; })();
const synth = (environmentName: string, productAi?: boolean) => Template.fromStack(new CloudWebStack(new App(), "RovaraCloudWeb", {
  environmentName, env: { region: "us-east-1" }, appDirectory: built, code: Code.fromInline("export const handler = async () => ({});"), ...(productAi === undefined ? {} : { productAi }),
  ...(environmentName === "production" && productAi === true ? { aiSourceKinds: "openai" } : {}),
})).toJSON() as { Parameters: Record<string, unknown> };

describe("Cloud web: no answers switch", () => {
  it.each([["staging", undefined], ["staging", true], ["test", undefined], ["production", undefined], ["production", true]] as const)("%s (productAi %s): the template has no answers parameter or variable", (env, productAi) => {
    const template = synth(env, productAi);
    expect(Object.keys(template.Parameters)).not.toContain("AnswersEnabled");
    expect(JSON.stringify(template)).not.toMatch(/ANSWERS_ENABLED|AnswersEnabled/u);
  });

  it("the answers routes are registered and nothing reads a switch for them", () => {
    const matches = ROUTES.filter((route) => route.method === "POST" && route.path.test("/projects/demo/answers"));
    expect(matches).toHaveLength(1);
    expect(ANSWERS_ROUTES).toContain(matches[0]);
    for (const file of ["scripts/cloud-lambda.ts", "scripts/cloud-server.ts", "packages/cloud-server/src/handler.ts", "packages/cloud-server/src/routes.ts", "packages/cloud-server/src/answers-routes.ts", "packages/contracts/src/app-nav.ts"]) {
      expect(readFileSync(join(process.cwd(), file), "utf8"), file).not.toMatch(/ANSWERS_ENABLED|answersEnabled/u);
    }
  });
});
