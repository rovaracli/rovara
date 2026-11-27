// L4-HARD (a), owner 2026-11-18: ONE Bedrock external id scheme (the HMAC `rvb-` one). Here, Cloud's side of it: (1) the customer role template Cloud
// ships (docs/bedrock/rovara-bedrock-role.json, linked from the settings page) names the same scheme as the gateway's external ids, and (2) the Code-side
// default boundary's `rovara-org_*` ceiling (access-policies.ts AssumeOrgRoles) is for the CloudWatch / test-account roles only and never covers the Bedrock
// broker. The broker role itself, and its boundary, are in the gateway's stacks, which Rovara Code deploys and tests (#385).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultBoundaryStatements, brokerRoleName } from "@agentx/contracts";
import { globMatch } from "../../infra/lib/cloud-boundary-check.js";
import { BEDROCK_EXTERNAL_ID } from "../../packages/cloud-server/src/gateway-client/bedrock-byo.js";

const ENV = "staging";
const ACCOUNT = "123456789012";
const REGION = "us-west-2";
const EXT = `rvb-${"a1".repeat(20)}`;
/** The gateway's broker role, at its fixed name (Code's infra/lib/model-gateway.ts bedrockBrokerRoleName), and the customer roles it assumes. */
const BROKER_ROLE = `RovaraBedrockBroker-${ENV}`;
const CUSTOMER_ROLE_PREFIX = "RovaraBedrockInvoke-";

describe("Bedrock external ids: Cloud's side of the one scheme", () => {
  it("the shipped customer role template names the same scheme: rvb- external id parameter, the broker role pattern, session name = company id", () => {
    const template = JSON.parse(readFileSync(new URL("../../docs/bedrock/rovara-bedrock-role.json", import.meta.url), "utf8")) as {
      Parameters: Record<string, { AllowedPattern?: string }>; Resources: { RovaraBedrockInvokeRole: { Properties: { RoleName?: unknown; AssumeRolePolicyDocument: { Statement: Array<Record<string, unknown>> } } } };
    };
    expect(new RegExp(template.Parameters.ExternalId!.AllowedPattern!, "u").source).toBe(BEDROCK_EXTERNAL_ID.source);
    expect(new RegExp(template.Parameters.BrokerRoleArn!.AllowedPattern!, "u").test(`arn:aws:iam::${ACCOUNT}:role/${BROKER_ROLE}`)).toBe(true);
    const [trust] = template.Resources.RovaraBedrockInvokeRole.Properties.AssumeRolePolicyDocument.Statement;
    expect(trust).toMatchObject({ Effect: "Allow", Action: "sts:AssumeRole", Principal: { AWS: { Ref: "BrokerRoleArn" } }, Condition: { StringEquals: { "sts:ExternalId": { Ref: "ExternalId" }, "sts:RoleSessionName": { Ref: "CompanyId" } } } });
    expect(JSON.stringify(template)).not.toMatch(/rovara-org_|rovara-\$\{/u);
    // A role built from the template with the broker's own grant: the roles Rovara assumes are named RovaraBedrockInvoke-<company>.
    expect(template.Resources.RovaraBedrockInvokeRole.Properties).toMatchObject({ RoleName: { "Fn::Sub": `${CUSTOMER_ROLE_PREFIX}${"${CompanyId}"}` } });
  });

  it("the Code-side default boundary's AssumeOrgRoles ceiling (`rovara-org_*`) names the CloudWatch / test-account / probe roles only: never the Bedrock broker, and an rvb- id does not pass it", () => {
    const boundary = defaultBoundaryStatements({ env: ENV, partition: "aws", region: REGION, account: ACCOUNT, cloudFormationRoleName: "agentx-staging-cloudformation" });
    const ceiling = boundary.find((s) => s.Sid === "AssumeOrgRoles")! as unknown as { Condition: { ArnLike: { "aws:PrincipalArn": string[] }; StringLike: Record<string, string> } };
    expect(ceiling.Condition.StringLike).toEqual({ "sts:ExternalId": "rovara-org_*" });
    const principals = ceiling.Condition.ArnLike["aws:PrincipalArn"];
    expect(principals).toHaveLength(3);
    expect(principals.some((p) => p.endsWith(`/${brokerRoleName(ENV)}`))).toBe(true);
    // The Bedrock broker is not a principal of this ceiling (it carries Cloud's boundary instead, above), so this pattern can never be asked of it.
    expect(principals.some((p) => p.includes("RovaraBedrockBroker"))).toBe(false);
    expect(globMatch(ceiling.Condition.StringLike["sts:ExternalId"]!, EXT)).toBe(false);
  });
});
