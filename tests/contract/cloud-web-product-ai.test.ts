// B7's Cloud stack side: with -c rovaraModelGatewayProductAi=on (named test environments only) the server may write the gateway's
// product key table by company keys and seal keys (GenerateDataKey, GenerateMac), never Decrypt. Off, the Cloud web template is
// byte for byte what it was, for production and for staging, apart from the approved meter reads below (the answers switch is gone: tests/contract/cloud-web-no-answers-switch.test.ts).
import { createHash } from "node:crypto";
import { withoutRoleBoundary } from "../support/without-role-boundary.js";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App } from "aws-cdk-lib";
import { Code } from "aws-cdk-lib/aws-lambda";
import { Template } from "aws-cdk-lib/assertions";
import { describe, expect, it } from "vitest";
import { PRODUCT_AI_CONTEXT_KEY, buildAgentXApp } from "../../infra/lib/app.js";
import { BEDROCK_ROLE_TEMPLATE_URL, CLOUD_BEDROCK_TEMPLATE_URL_ENV, CLOUD_PRODUCT_AI_ENV, CloudWebStack } from "../../infra/lib/cloud-web.js";
import { bedrockRoleTemplateSha256, bedrockRoleTemplateText, validTemplateUrl } from "@preplabsai/rovara-gateway-client/bedrock-byo";

type Statement = { Sid?: string; Effect: string; Action: string | string[]; Resource: unknown; Condition?: unknown };
const built = (() => { const dir = mkdtempSync(join(tmpdir(), "cloud-web-app-")); mkdirSync(join(dir, "assets")); writeFileSync(join(dir, "index.html"), "<!doctype html>"); writeFileSync(join(dir, "assets", "index-abc.js"), "export {};"); return dir; })();
const synthRaw = (environmentName: string, productAi?: boolean) => Template.fromStack(new CloudWebStack(new App(), "RovaraCloudWeb", {
  environmentName, env: { region: "us-east-1" }, appDirectory: built, code: Code.fromInline("export const handler = async () => ({});"), ...(productAi === undefined ? {} : { productAi }),
  // DEC 254zzz520: production with product AI names its kinds (the release pipeline passes "openai").
  ...(environmentName === "production" && productAi === true ? { aiSourceKinds: "openai" } : {}),
})).toJSON() as { Resources: Record<string, { Type: string; Properties: Record<string, unknown> }>; Parameters: Record<string, unknown>; Outputs: Record<string, unknown> };
// 2026-12-13 (aws-cdk-lib 2.279.0, asset-awscli-v1 2.2.298): the AWS CLI layer zip, a library-owned asset, is now 5282dd88... (it was fa8e14e7... under 2.278.0). It is the ONLY change in these templates:
// synthesized under both library versions, every pinned digest below is reproduced exactly once this one key is mapped back. The pinned digests therefore keep the key they were computed with; the next library bump that moves it changes only these two constants.
const AWS_CLI_LAYER_KEY = { current: "5282dd8834f72989d02d8e1285759607802733a5bc576f84714b2e486d797fef.zip", pinned: "fa8e14e761e0a29058a42409f160eea065c3dd13909951db47e4a0f1c44f01aa.zip" };
const synth = (environmentName: string, productAi?: boolean) => JSON.parse(JSON.stringify(synthRaw(environmentName, productAi)).split(AWS_CLI_LAYER_KEY.current).join(AWS_CLI_LAYER_KEY.pinned)) as ReturnType<typeof synthRaw>;
// 2026-12-03 (aws-cdk-lib 2.278.0): every pinned digest below was recomputed. The ONLY change in these templates is two library-owned asset keys: the AWS CLI layer zip (98f62bef... -> fa8e14e7...) and the BucketDeployment handler zip (35328da1... -> a12efc82...). With those two keys mapped back, the previous digests (06021826.../e82fdcba... METER_READ, ae8e407d.../67347f50... BEFORE, db67fcbb.../2520e7cd... BEFORE_CONDITION_CHECK) reproduce exactly.
/** The Cloud web templates at cloud/next d7d1edbb8, before this change (same stand-in app and code): SHA-256 of their JSON. */
// 2026-11-17 (role boundary): the one other change is the BucketDeployment function's own log group (AppFilesLogs, cloud-web.ts):
// with that line removed these were f01b90f0... (production) and bfcde946... (staging), the hashes from d7d1edbb8.
const BEFORE_CONDITION_CHECK = { production: "6d9be016db625f843fc3f018b58caa193cdbae0e2370652f33250b77a33092bd", staging: "c63267aab97e35a06f3e59e934418c77211b59f9881b1170c53c66576e8170c3" };
// DEC 254zzz27: only ConditionCheckItem was added to the Companies-table grant; the test below proves the old digests too.
const BEFORE = { production: "d0fbbe7355edbab48fb83bfc9670c414b21ba4224b888772d0dc52a7a4bc6ff1", staging: "dd86165fbea9f22c0cfb46d23cdd2e7bf2d7d4c91f77c24b2b9687da39c3ed90" };
// cp-iam + live switches: full merged templates, INCLUDING the boundary. Removing only the meter changes restores BEFORE.
// GatewayMeterTableName optional (empty default, the env variable only when set) for an install with no gateway.
// Owner 2026-12-01: plus the ProductMeter read (GatewayProductMeterTableName, its variable and the two GetItem grants); withoutMeterRead takes them out again, and the digest BEFORE below still holds. Before it: b43beba1... (production) and 0c49e4f9... (staging).
// Owner 2026-11-19: plus Cloud's own name (withoutCustomDomain below takes it out again); before it, 9a1d27ac... (production) and 1ce02d6d... (staging).
const METER_READ = { production: "84c2a126daf4e64395007bbe535a32d5821510557b9f15e2a17778b8cf6d8527", staging: "583cb215269d52a64ad66c242e5e8cc9b7ce07cb0357c2adbad9fa21e0cf24a7" };
// Less the role boundary (2026-11-17), which every template now carries (tests/contract/cloud-role-boundary.test.ts).
const sha = (value: Parameters<typeof withoutRoleBoundary>[0]) => createHash("sha256").update(JSON.stringify(withoutRoleBoundary(value))).digest("hex");
function withoutMeterRead(template: ReturnType<typeof synth>): ReturnType<typeof synth> {
  const t = structuredClone(template);
  expect(t.Parameters).toHaveProperty("GatewayMeterTableName");
  delete t.Parameters.GatewayMeterTableName;
  // AI-STORES V3-5 (owner 2026-12-01): the web stack also reads the gateway's ProductMeter table (one GetItem on company keys: the company's app-AI ceiling). Its parameter, condition,
  // server variable and the two grants (identity policy and boundary) are the only addition; taken out again, the template is what it was.
  expect(t.Parameters).toHaveProperty("GatewayProductMeterTableName");
  delete t.Parameters.GatewayProductMeterTableName;
  const conditions = (t as { Conditions?: Record<string, unknown> }).Conditions;
  if (conditions !== undefined) { delete conditions.GatewayMeterTableNameSet; delete conditions.GatewayProductMeterTableNameSet; if (Object.keys(conditions).length === 0) delete (t as { Conditions?: unknown }).Conditions; }
  let grants = 0; let productGrants = 0; let variables = 0; let productVariables = 0;
  for (const resource of Object.values(t.Resources)) {
    const env = (resource.Properties.Environment as { Variables?: Record<string, unknown> } | undefined)?.Variables;
    if (env?.CLOUD_GATEWAY_METER_TABLE !== undefined) { delete env.CLOUD_GATEWAY_METER_TABLE; variables++; }
    if (env?.CLOUD_GATEWAY_PRODUCT_METER_TABLE !== undefined) { delete env.CLOUD_GATEWAY_PRODUCT_METER_TABLE; productVariables++; }
    if (resource.Type !== "AWS::IAM::Policy" && resource.Type !== "AWS::IAM::ManagedPolicy") continue;
    const policy = resource.Properties.PolicyDocument as { Statement: Statement[] };
    policy.Statement = policy.Statement.filter((s) => {
      if (s.Sid === "GatewayProductMeterCompanyReads") { productGrants++; return false; }
      if (s.Sid !== "GatewayMeterCompanyReads") return true;
      grants++; return false;
    });
  }
  expect(grants).toBe(2); expect(variables).toBe(1); expect(productGrants).toBe(2); expect(productVariables).toBe(1);
  return t;
}
/**
 * Auth phase 0 (design 2026-12-09, item 10 and 12): a named test environment's server also gets CLOUD_ENVIRONMENT_LABEL (its name as a word), production
 * does not; production alone gets CLOUD_SLACK_LINK_COMMAND "on" (the `/rovara` slash command is installed on the production Slack app only). Taken out again (each label checked to be on every
 * server function of a named environment and on none of production's; the command setting on production's and on none of any other's), the template hashes to what it was: so nothing else moved.
 */
function withoutEnvironmentWords(template: ReturnType<typeof synth>, environmentName: string): ReturnType<typeof synth> {
  const t = structuredClone(template);
  // Assert the complete public-mode delta before checking the original template digests.
  const flags = {
    ROVARA_PUBLIC_SIGNUP: "RovaraPublicSignup", ROVARA_PUBLIC_GRANTS: "RovaraPublicGrants",
    ROVARA_FUNNEL: "RovaraFunnel", ROVARA_FUNNEL_PILOTS: "RovaraFunnelPilots", ROVARA_SUPPORT_EMAIL: "RovaraSupportEmail",
  };
  for (const key of Object.values(flags)) {
    if (key === "RovaraSupportEmail") expect(t.Parameters[key]).toMatchObject({ Type: "String", Default: "" });
    else if (key === "RovaraFunnelPilots") expect(t.Parameters[key]).toMatchObject({ Type: "String", Default: "", NoEcho: true, MaxLength: 900 });
    else expect(t.Parameters[key]).toEqual({ Type: "String", Default: "off", AllowedValues: ["off", "on"] });
    delete t.Parameters[key];
  }
  let found = 0, servers = 0, command = 0, edge = 0, grants = 0;
  for (const resource of Object.values(t.Resources)) {
    if (resource.Type === "AWS::CloudFront::Function") {
      const code = (resource.Properties.FunctionCode as { "Fn::Sub": [string, unknown] })["Fn::Sub"];
      const lines = code[0].split("\n");
      expect(lines.splice(3, 2)).toEqual([
        "  delete request.headers['x-rovara-viewer-ip'];",
        "  if (event.viewer && event.viewer.ip && request.uri === '/v1/web/companies') request.headers['x-rovara-viewer-ip'] = { value: event.viewer.ip };",
      ]);
      code[0] = lines.join("\n");
      edge++;
    }
    if (resource.Type === "AWS::IAM::Policy") {
      const doc = resource.Properties.PolicyDocument as { Statement: Statement[] };
      doc.Statement = doc.Statement.filter(statement => {
        if (!JSON.stringify(statement.Condition)?.includes("FUNNEL#*")) return true;
        expect(statement.Action).toEqual(["dynamodb:GetItem", "dynamodb:PutItem"]);
        expect(statement.Condition).toEqual({ "ForAllValues:StringLike": { "dynamodb:LeadingKeys": "FUNNEL#*" }, Null: { "dynamodb:LeadingKeys": "false" } });
        grants++;
        return false;
      });
    }
    const variables = (resource.Properties.Environment as { Variables?: Record<string, unknown> } | undefined)?.Variables;
    if (resource.Type !== "AWS::Lambda::Function" || variables === undefined || !("CLOUD_ORIGIN_PARAMETER" in variables)) continue;
    servers++;
    for (const [name, key] of Object.entries(flags)) {
      expect(variables[name]).toEqual({ Ref: key });
      delete variables[name];
    }
    // The `/rovara link` hint is on in production only (the slash command is installed on the production Slack app, not the beta one).
    if (environmentName === "production") { expect(variables.CLOUD_SLACK_LINK_COMMAND).toBe("on"); delete variables.CLOUD_SLACK_LINK_COMMAND; command++; }
    else expect(variables).not.toHaveProperty("CLOUD_SLACK_LINK_COMMAND");
    if ("CLOUD_ENVIRONMENT_LABEL" in variables) {
      expect(variables.CLOUD_ENVIRONMENT_LABEL).toBe(environmentName === "staging" ? "Staging" : environmentName);
      delete variables.CLOUD_ENVIRONMENT_LABEL; found++;
    }
  }
  expect({ edge, grants }).toEqual({ edge: 1, grants: 1 });
  expect(servers).toBeGreaterThan(0);
  expect(found).toBe(environmentName === "production" ? 0 : servers);
  expect(command).toBe(environmentName === "production" ? servers : 0);
  return t;
}
/**
 * DEC 253z removed exactly two things from the web template: the CompanyId parameter and the server's CLOUD_COMPANY_ID setting. Put back as
 * they were (same place, same words), the template must hash to BEFORE: so nothing else moved.
 */
function withOldCompanySetting(template: ReturnType<typeof synth>): ReturnType<typeof synth> {
  const parameters: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(template.Parameters)) {
    parameters[key] = value;
    if (key === "CodeUrl") parameters["CompanyId"] = { Type: "String", Default: "", AllowedPattern: "^(org_[0-9a-z]{20})?$", ConstraintDescription: "empty, or a company id: org_ and 20 lower-case letters or digits", Description: "The one company of a single-company Rovara Code, used only when Code's access check names none. Empty: such a Code gets no company routes." };
  }
  const resources: Record<string, unknown> = {};
  for (const [id, resource] of Object.entries(template.Resources)) {
    const variables = (resource.Properties.Environment as { Variables?: Record<string, unknown> } | undefined)?.Variables;
    if (resource.Type !== "AWS::Lambda::Function" || variables === undefined || !("COMPANY_TABLE" in variables)) { resources[id] = resource; continue; }
    const next: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(variables)) { next[key] = value; if (key === "COMPANY_TABLE") next["CLOUD_COMPANY_ID"] = { Ref: "CompanyId" }; }
    resources[id] = { ...resource, Properties: { ...resource.Properties, Environment: { ...(resource.Properties.Environment as object), Variables: next } } };
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(template)) out[key] = key === "Parameters" ? parameters : key === "Resources" ? resources : value;
  return out as ReturnType<typeof synth>;
}

/**
 * Owner 2026-11-19 (Cloud's own name, app.rovara.dev): the web template gained exactly the two CustomDomain parameters, their rule and
 * condition, the ToCustomDomain function on both behaviors, the conditional Aliases and ViewerCertificate, and Cloud's address as an
 * Fn::If wherever CloudFront's address stood (the SSM parameter, CloudUrl, CallbackUrl, RegisterWithCode). Taken out again (each
 * checked to be there exactly), with CDK's string joins flattened back, the template must hash to what it was: so nothing else moved.
 */
function withoutCustomDomain(template: ReturnType<typeof synth>): ReturnType<typeof synth> {
  const t = structuredClone(template) as ReturnType<typeof synth> & { Conditions: Record<string, unknown>; Rules: Record<string, unknown> };
  expect(Object.keys(t.Parameters)).toEqual(expect.arrayContaining(["CustomDomainName", "CustomDomainCertificateArn"]));
  delete t.Parameters.CustomDomainName; delete t.Parameters.CustomDomainCertificateArn;
  expect(t.Conditions.CustomDomainSet).toBeDefined(); delete t.Conditions.CustomDomainSet;
  if (Object.keys(t.Conditions).length === 0) delete (t as { Conditions?: unknown }).Conditions;
  expect(t.Rules.CustomDomainNeedsCertificate).toBeDefined(); delete t.Rules.CustomDomainNeedsCertificate;
  const functions = Object.keys(t.Resources).filter((id) => t.Resources[id]!.Type === "AWS::CloudFront::Function");
  expect(functions).toHaveLength(1); delete t.Resources[functions[0]!];
  const [distributionId, distribution] = Object.entries(t.Resources).find(([, r]) => r.Type === "AWS::CloudFront::Distribution")!;
  const config = distribution.Properties.DistributionConfig as Record<string, unknown> & { DefaultCacheBehavior: Record<string, unknown>; CacheBehaviors: Array<Record<string, unknown>> };
  for (const behavior of [config.DefaultCacheBehavior, ...config.CacheBehaviors]) {
    expect(behavior.FunctionAssociations).toEqual([{ EventType: "viewer-request", FunctionARN: { "Fn::GetAtt": [functions[0], "FunctionARN"] } }]);
    delete behavior.FunctionAssociations;
  }
  expect(config.Aliases).toBeDefined(); delete config.Aliases;
  expect(config.ViewerCertificate).toBeDefined(); delete config.ViewerCertificate;
  const cloudfront = { "Fn::Join": ["", ["https://", { "Fn::GetAtt": [distributionId, "DomainName"] }]] };
  const chosen = JSON.stringify({ "Fn::If": ["CustomDomainSet", { "Fn::Join": ["", ["https://", { Ref: "CustomDomainName" }]] }, cloudfront] });
  const text = JSON.stringify(t);
  expect(text.split(chosen).length - 1).toBe(4);
  // CDK writes `https://${domain}/app` as one join of strings and tokens, adjacent strings merged: do the same to the nested joins.
  const flatten = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(flatten);
    if (value === null || typeof value !== "object") return value;
    const entries = Object.entries(value).map(([k, v]) => [k, flatten(v)] as const);
    const out = Object.fromEntries(entries) as Record<string, unknown>;
    const join = out["Fn::Join"] as [string, unknown[]] | undefined;
    if (join === undefined || join[0] !== "") return out;
    const parts: unknown[] = [];
    for (const part of join[1].flatMap((p) => { const inner = (p as { "Fn::Join"?: [string, unknown[]] } | null)?.["Fn::Join"]; return inner !== undefined && inner[0] === "" ? inner[1] : [p]; })) {
      if (typeof part === "string" && typeof parts.at(-1) === "string") parts[parts.length - 1] = (parts.at(-1) as string) + part; else parts.push(part);
    }
    return { "Fn::Join": ["", parts] };
  };
  const { Rules: rules, ...rest } = flatten(JSON.parse(text.split(chosen).join(JSON.stringify(cloudfront)))) as Record<string, unknown>;
  // The new rule made CDK write Rules before Outputs; the old template had them last.
  return { ...rest, Rules: rules } as unknown as ReturnType<typeof synth>;
}

describe("Cloud web: product AI settings grants (B7)", () => {
  it("off: only the approved meter reads and own name changed since the pinned templates", () => {
    for (const [env, productAi] of [["production", undefined], ["staging", undefined], ["staging", false]] as const) {
      const t = withoutEnvironmentWords(synth(env, productAi), env);
      expect(createHash("sha256").update(JSON.stringify(t)).digest("hex")).toBe(METER_READ[env]);
      expect(sha(withOldCompanySetting(withoutMeterRead(withoutCustomDomain(t))))).toBe(BEFORE[env]);
    }
    expect(Object.keys(synth("staging").Parameters)).not.toContain("CompanyId");
  });
  it.each(["production", "staging"] as const)("%s: removing only the approved Companies ConditionCheckItem restores the previous template digest", (env) => {
    const t = withOldCompanySetting(withoutMeterRead(withoutCustomDomain(withoutEnvironmentWords(synth(env), env))));
    let changed = 0;
    for (const resource of Object.values(t.Resources)) {
      if (resource.Type !== "AWS::IAM::Policy") continue;
      for (const statement of (resource.Properties.PolicyDocument as { Statement: Statement[] }).Statement) {
        if (!JSON.stringify(statement.Resource).includes("Companies")) continue;
        expect(statement.Action).toContain("dynamodb:ConditionCheckItem");
        statement.Action = (statement.Action as string[]).filter((action) => action !== "dynamodb:ConditionCheckItem");
        changed++;
      }
    }
    expect(changed).toBe(1);
    expect(sha(t)).toBe(BEFORE_CONDITION_CHECK[env]);
  });
  it("is allowed for production (Rovara-cloud#247), and by the app only when the switch is exactly on", () => {
    expect(Object.keys(synth("production", true).Parameters)).toEqual(expect.arrayContaining(["ProductKeysTableName", "ProductKeysKeyArn", "ProductKeysMacKeyArn", "ModelGatewayUrl"]));
    expect(() => buildAgentXApp({ rovaraCloudApp: "staging", [PRODUCT_AI_CONTEXT_KEY]: "maybe" })).toThrow(/must be "on" or absent/u);
  });
  it("on (staging): exactly the table by company keys, GenerateDataKey for this install's sealed rows and GenerateMac; never Decrypt", () => {
    const t = synth("staging", true);
    const statements = Object.values(t.Resources).filter((r) => r.Type === "AWS::IAM::Policy").flatMap((r) => (r.Properties.PolicyDocument as { Statement: Statement[] }).Statement);
    const bySid = Object.fromEntries(statements.filter((s) => s.Sid !== undefined).map((s) => [s.Sid!, s]));
    expect(bySid.ProductKeysCompanyKeys).toEqual({
      Sid: "ProductKeysCompanyKeys", Effect: "Allow", Action: ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:ConditionCheckItem"],
      Resource: { "Fn::Join": ["", ["arn:", { Ref: "AWS::Partition" }, ":dynamodb:us-east-1:", { Ref: "AWS::AccountId" }, ":table/", { Ref: "ProductKeysTableName" }]] },
      Condition: { "ForAllValues:StringLike": { "dynamodb:LeadingKeys": ["CO#*"] }, Null: { "dynamodb:LeadingKeys": "false" } },
    });
    expect(bySid.SealProductKeys).toEqual({ Sid: "SealProductKeys", Effect: "Allow", Action: "kms:GenerateDataKey", Resource: { Ref: "ProductKeysKeyArn" }, Condition: { StringEquals: { "kms:EncryptionContext:purpose": "rovara-product-ai-key", "kms:EncryptionContext:install": { "Fn::Join": ["", [{ Ref: "CodeUrl" }, "/v1/auth"]] } } } });
    expect(bySid.FingerprintProductKeys).toEqual({ Sid: "FingerprintProductKeys", Effect: "Allow", Action: "kms:GenerateMac", Resource: { Ref: "ProductKeysMacKeyArn" } });
    const all = JSON.stringify(statements);
    expect(all).not.toMatch(/"kms:Decrypt"[^}]*ProductKeys|"kms:Encrypt"|"kms:ReEncrypt/u);
    for (const s of statements.filter((x) => JSON.stringify(x.Resource).includes("ProductKeys"))) expect(["ProductKeysCompanyKeys", "SealProductKeys", "FingerprintProductKeys"]).toContain(s.Sid);
    const fn = Object.values(t.Resources).find((r) => r.Type === "AWS::Lambda::Function" && JSON.stringify(r.Properties).includes("CLOUD_TABLE"))!;
    const env = (fn.Properties.Environment as { Variables: Record<string, unknown> }).Variables;
    expect(env[CLOUD_PRODUCT_AI_ENV.keysTable]).toEqual({ Ref: "ProductKeysTableName" });
    expect(env[CLOUD_PRODUCT_AI_ENV.keysKey]).toEqual({ Ref: "ProductKeysKeyArn" });
    expect(env[CLOUD_PRODUCT_AI_ENV.macKey]).toEqual({ Ref: "ProductKeysMacKeyArn" });
    expect(Object.keys(t.Outputs)).toContain("ServerRoleArn");
    // PRODUCT-VERTEX-CLOUD-CONNECT: the gateway's address for its Vertex test (optional, empty by default: a pipeline deploy that
    // passes no new parameter still works), and no new grant (the call is signed with the GenerateMac above).
    expect(env[CLOUD_PRODUCT_AI_ENV.gatewayUrl]).toEqual({ Ref: "ModelGatewayUrl" });
    const gateway = t.Parameters.ModelGatewayUrl as { Default: string; AllowedPattern: string };
    expect(gateway.Default).toBe("");
    const pattern = new RegExp(gateway.AllowedPattern, "u");
    for (const good of ["", "https://gateway.staging.rovara.example"]) expect(pattern.test(good)).toBe(true);
    for (const bad of ["http://gateway.example", "https://gateway.example/v1", "https://a b"]) expect(pattern.test(bad)).toBe(false);
    expect(Object.keys(bySid).sort()).toEqual(expect.not.arrayContaining(["VerifyCloudCalls"]));
  });

  // BYO Bedrock (DEC 238, DEC 254zzz520): no switch and no hand-set parameter; the template address is a constant the server gets with the gateway's address.
  it("the Bedrock template address is derived: no parameter, a valid docs-site address, set exactly when the gateway address is", () => {
    const t = synth("staging", true) as ReturnType<typeof synth> & { Conditions: Record<string, unknown>; Rules?: Record<string, unknown> };
    expect(t.Parameters.BedrockTemplateUrl).toBeUndefined();
    expect(JSON.stringify(t.Rules ?? {})).not.toContain("BedrockTemplateUrl");
    expect(validTemplateUrl(BEDROCK_ROLE_TEMPLATE_URL)).toBe(true);
    expect(BEDROCK_ROLE_TEMPLATE_URL.endsWith("/docs/bedrock/rovara-bedrock-role.json")).toBe(true);
    expect(t.Conditions.ModelGatewayUrlSet).toEqual({ "Fn::Not": [{ "Fn::Equals": [{ Ref: "ModelGatewayUrl" }, ""] }] });
    const fn = Object.values(t.Resources).find((r) => r.Type === "AWS::Lambda::Function" && JSON.stringify(r.Properties).includes("CLOUD_TABLE"))!;
    const env = (fn.Properties.Environment as { Variables: Record<string, unknown> }).Variables;
    // Gateway address set: the address; empty: AWS::NoValue, so CloudFormation leaves the variable out (the routes answer 501).
    expect(env[CLOUD_BEDROCK_TEMPLATE_URL_ENV]).toEqual({ "Fn::If": ["ModelGatewayUrlSet", BEDROCK_ROLE_TEMPLATE_URL, { Ref: "AWS::NoValue" }] });
  });
  it("the derived template address is the file this repo holds (the gateway pins that file's SHA-256, the set-up command checks it)", () => {
    expect(readFileSync(new URL("../../docs/bedrock/rovara-bedrock-role.json", import.meta.url), "utf8")).toBe(bedrockRoleTemplateText());
    expect(createHash("sha256").update(bedrockRoleTemplateText()).digest("hex")).toBe(bedrockRoleTemplateSha256());
  });
  it("the Bedrock template setting exists only with the product AI settings: the off templates stay byte for byte (see the first test)", () => {
    expect(synth("staging", false).Parameters.BedrockTemplateUrl).toBeUndefined();
    expect(synth("production").Parameters.BedrockTemplateUrl).toBeUndefined();
  });
});
