// AI-STORES V3-5: the web stack reads the gateway's ProductMeter table so the page can say that the company's app-AI ceiling is reached. The grant is ONE action (GetItem) on that ONE table,
// on company keys only, in both the role's policy and the permission boundary; no Query, batch, Scan or write; no other table gains anything; and with no table name there is no grant target
// and no environment variable.
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { Code } from "aws-cdk-lib/aws-lambda";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { CloudWebStack } from "../../infra/lib/cloud-web.js";
import { globMatch, resolvedBoundaries, roleCases, type CfnTemplate } from "../../infra/lib/cloud-boundary-check.js";
import { meterPartition } from "../../packages/cloud-server/src/gateway-meter-read.js";

const built = mkdtempSync(join(tmpdir(), "cloud-product-meter-"));
mkdirSync(join(built, "assets"));
writeFileSync(join(built, "index.html"), "<!doctype html>");
writeFileSync(join(built, "assets/index-abc.js"), "export {};");
afterAll(() => rmSync(built, { recursive: true, force: true }));
const scope = { env: "staging", partition: "aws", region: "us-east-1", account: "123456789012" };
const stackName = "rovara-cloud-staging-web";
const template = Template.fromStack(new CloudWebStack(new App(), "RovaraCloudWeb", {
  environmentName: scope.env, stackName, env: { region: scope.region, account: scope.account },
  appDirectory: built, code: Code.fromInline("export const handler = async () => ({});"),
})).toJSON() as CfnTemplate & { Parameters: Record<string, unknown> };
type Statement = { Sid?: string; Effect: string; Action: string | string[]; Resource: unknown; Condition?: Record<string, Record<string, unknown>> };
const resources = template.Resources as Record<string, { Type: string; Properties: Record<string, unknown> }>;
const server = Object.values(resources).find((r) => r.Type === "AWS::Lambda::Function" && JSON.stringify(r.Properties).includes("CLOUD_TABLE"))!.Properties;
const role = (server.Role as { "Fn::GetAtt": string[] })["Fn::GetAtt"][0]!;
const policies = Object.values(resources).filter((r) => r.Type === "AWS::IAM::Policy");
const statements = policies.flatMap((p) => (p.Properties.PolicyDocument as { Statement: Statement[] }).Statement);
const expectedArn = { "Fn::Join": ["", ["arn:", { Ref: "AWS::Partition" }, ":dynamodb:us-east-1:123456789012:table/", { Ref: "GatewayProductMeterTableName" }]] };
const GRANT = {
  Sid: "GatewayProductMeterCompanyReads", Effect: "Allow", Action: "dynamodb:GetItem", Resource: expectedArn,
  Condition: { "ForAllValues:StringLike": { "dynamodb:LeadingKeys": ["CO#*"] }, Null: { "dynamodb:LeadingKeys": "false" } },
};

function conditionsMatch(condition: Statement["Condition"], keys: string[] | undefined): boolean {
  return Object.entries(condition ?? {}).every(([operator, entries]) => Object.entries(entries).every(([key, expected]) => {
    expect(key).toBe("dynamodb:LeadingKeys");
    if (operator === "Null") return (keys === undefined || keys.length === 0) === (expected === "true");
    if (operator === "ForAllValues:StringLike") return (keys ?? []).every((value) => [expected].flat().some((pattern) => globMatch(String(pattern), value)));
    throw new Error(`unsupported condition operator: ${operator}`);
  }));
}

describe("Cloud reads the gateway's ProductMeter table by one GetItem of a company key", () => {
  it("grants exactly GetItem on the ProductMeter ARN, with LeadingKeys and Null, only to the server and only in the policy and the boundary", () => {
    const grant = statements.find((s) => s.Sid === "GatewayProductMeterCompanyReads");
    expect(grant).toEqual(GRANT);
    expect(statements.filter((s) => JSON.stringify(s.Resource).includes("GatewayProductMeterTableName") || s.Resource === "*")).toEqual([grant]);
    expect(policies.filter((p) => (p.Properties.PolicyDocument as { Statement: Statement[] }).Statement.includes(grant!)).map((p) => p.Properties.Roles)).toEqual([[{ Ref: role }]]);
    const boundary = (resources.RoleBoundary!.Properties.PolicyDocument as { Statement: Statement[] }).Statement;
    expect(boundary.filter((s) => JSON.stringify(s.Resource).includes("GatewayProductMeterTableName"))).toEqual([GRANT]);
  });

  it("gives the server the table name only when it is set, and deploys without it", () => {
    expect(template.Parameters.GatewayProductMeterTableName).toMatchObject({ Type: "String", Default: "", AllowedPattern: "^(|[A-Za-z0-9_.-]{3,255})$" });
    expect((template as { Conditions?: Record<string, unknown> }).Conditions?.GatewayProductMeterTableNameSet).toEqual({ "Fn::Not": [{ "Fn::Equals": [{ Ref: "GatewayProductMeterTableName" }, ""] }] });
    const variables = (server.Environment as { Variables: Record<string, unknown> }).Variables;
    expect(variables.CLOUD_GATEWAY_PRODUCT_METER_TABLE).toEqual({ "Fn::If": ["GatewayProductMeterTableNameSet", { Ref: "GatewayProductMeterTableName" }, { Ref: "AWS::NoValue" }] });
    // The Meter table's own grant and variable are untouched.
    expect(variables.CLOUD_GATEWAY_METER_TABLE).toEqual({ "Fn::If": ["GatewayMeterTableNameSet", { Ref: "GatewayMeterTableName" }, { Ref: "AWS::NoValue" }] });
  });

  it("intersects the synthesized identity policy and the boundary: GetItem on company keys of that table is allowed; every other action, key, index and table is denied", () => {
    const stacks = [{ stackName, template }];
    const allCases = roleCases(stacks, scope);
    const cases = allCases.filter((c) => c.role === role);
    const boundary = resolvedBoundaries(stacks, scope)[stackName]!.Statement;
    const product = "arn:aws:dynamodb:us-east-1:123456789012:table/rovara-cloud-staging-gateway-ProductMeter-SAMPLE0000AA";
    const other = (name: string) => `arn:aws:dynamodb:us-east-1:123456789012:table/rovara-cloud-staging-gateway-${name}-SAMPLE0000AA`;
    // Of all the actions the server's role has, only one is on the ProductMeter table.
    expect(allCases.filter((c) => globMatch(c.resource, product)).map((c) => ({ role: c.role, action: c.action, resource: c.resource }))).toEqual([{ role, action: "dynamodb:GetItem", resource: product }]);
    const allowed = (action: string, keys: string[] | undefined, resource = product) => {
      const matches = (s: { Action?: string | string[]; Resource?: unknown; Condition?: unknown }) => [s.Action ?? []].flat().some((a) => globMatch(a, action))
        && [s.Resource].flat().some((r) => typeof r === "string" && globMatch(r, resource)) && conditionsMatch(s.Condition as Statement["Condition"], keys);
      const identity = cases.some((c) => globMatch(c.action, action) && globMatch(c.resource, resource) && conditionsMatch(GRANT.Condition, keys));
      return identity && boundary.some((s) => s.Effect === "Allow" && matches(s)) && !boundary.some((s) => s.Effect === "Deny" && matches(s));
    };
    const a = meterPartition("https://code.example/v1/auth", `org_${"a".repeat(20)}`), b = meterPartition("https://code.example/v1/auth", `org_${"b".repeat(20)}`);
    expect(allowed("dynamodb:GetItem", [a])).toBe(true);
    expect(allowed("dynamodb:GetItem", [a, b])).toBe(true);
    for (const keys of [["OTHER#c"], [a, "OTHER#c"], [], undefined]) expect(allowed("dynamodb:GetItem", keys)).toBe(false);
    for (const action of ["dynamodb:Query", "dynamodb:Scan", "dynamodb:BatchGetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem", "dynamodb:BatchWriteItem", "dynamodb:TransactWriteItems"]) expect(allowed(action, [a]), action).toBe(false);
    expect(allowed("dynamodb:GetItem", [a], `${product}/index/anything`)).toBe(false);
    // No other gateway table gained anything from this change: the ProductMeter name is the only new resource, and the Ledger, Markers and Learning/Answers meters are untouched.
    for (const name of ["ProductLedger", "ProductMarkers", "LearningMeter", "AnswersMeter", "ProductKeys"]) expect(allowed("dynamodb:GetItem", [a], other(name)), name).toBe(false);
  });
});
