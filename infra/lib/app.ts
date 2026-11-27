import { App, Aspects, Tags } from "aws-cdk-lib";
import { ENVIRONMENT_TAG_KEY, parseSourceKindsSwitch } from "@agentx/contracts";
import { CLOUD_RELEASE_CONTEXT_KEY, CloudReleaseStack, DEPLOY_ACCOUNT_CONTEXT_KEY } from "./cloud-release-pipeline.js";
import { CLOUD_APP_CONTEXT_KEY, CloudAppStack, cloudAppStackName } from "./cloud-app.js";
import { CloudWebStack, cloudWebStackName } from "./cloud-web.js";
import { CLOUD_RELEASE_STACK_NAME, RequireCloudBoundary } from "./cloud-boundary.js";

/**
 * Rovara Cloud's CDK app. What it makes is chosen by context:
 *  - `-c rovaraCloudApp=<environment>`: Rovara Cloud on an existing Rovara Code install: Cloud on CloudFront, Lambda and DynamoDB
 *    (cloud-web.ts), and its first address, which redirects there (cloud-app.ts, #11);
 *  - `-c rovaraCloudRelease=on`: Cloud's own release pipeline (#381; cloud-release-pipeline.ts CloudReleaseStack): a vX.Y.Z tag deploys those to beta, then production.
 * The model gateway is not made here: it is Rovara Code's, and Code's release deploys it (#385).
 * `-c agentxRegion=<region>` picks the region (us-east-1 by default).
 */
export function buildAgentXApp(context: Record<string, unknown> = {}): App {
  const app = new App({ context: { "@aws-cdk/core:defaultCrossStackReferences": "strong", ...context } });
  // Every role of every Cloud stack carries the environment's permissions boundary (cloud-boundary.ts); a stack that forgets it fails here.
  Aspects.of(app).add(new RequireCloudBoundary());
  const deploymentRegion = app.node.tryGetContext("agentxRegion") as string | undefined;
  // Rovara Cloud on an existing Rovara Code install: its own stack only, so a Cloud release synthesizes and deploys
  // nothing of Code's.
  const cloudAppEnv = app.node.tryGetContext(CLOUD_APP_CONTEXT_KEY) as unknown;
  if (cloudAppEnv !== undefined) {
    if (typeof cloudAppEnv !== "string" || cloudAppEnv === "") throw new Error(`${CLOUD_APP_CONTEXT_KEY} must name the Rovara Cloud environment, for example production`);
    // Rovara-cloud#269: a pipeline in another account names the account it deploys into, so cdk goes through that account's bootstrap
    // roles. Absent: the stacks deploy into the account of the credentials, as before.
    const account = app.node.tryGetContext(DEPLOY_ACCOUNT_CONTEXT_KEY) as unknown;
    if (account !== undefined && (typeof account !== "string" || !/^[0-9]{12}$/u.test(account))) throw new Error(`${DEPLOY_ACCOUNT_CONTEXT_KEY} must be a 12-digit AWS account id`);
    const cloudEnv = { region: deploymentRegion ?? "us-east-1", ...(typeof account === "string" ? { account } : {}) };
    // Cloud, with no gap on a release (#11). cloud-app.ts keeps only Cloud's first address, which redirects here.
    const cloudWeb = new CloudWebStack(app, "RovaraCloudWeb", {
      description: `Rovara Cloud ${cloudAppEnv}: the web app on CloudFront and S3, Cloud's server on Lambda, its state in DynamoDB`,
      stackName: cloudWebStackName(cloudAppEnv),
      env: cloudEnv,
      environmentName: cloudAppEnv,
      ...(productAiOn(app.node.tryGetContext(PRODUCT_AI_CONTEXT_KEY), PRODUCT_AI_CONTEXT_KEY) ? { productAi: true } : {}),
      ...aiSourceKindsContext(app.node.tryGetContext(AI_SOURCE_KINDS_CONTEXT_KEY)),
      ...rovaraAiExemptContext(app.node.tryGetContext(ROVARA_AI_EXEMPT_CONTEXT_KEY)),
    });
    Tags.of(cloudWeb).add(ENVIRONMENT_TAG_KEY, cloudAppEnv);
    const cloudApp = new CloudAppStack(app, "RovaraCloudApp", {
      description: `Rovara Cloud ${cloudAppEnv}: its first address, which sends people to its current one`,
      stackName: cloudAppStackName(cloudAppEnv),
      env: cloudEnv,
      environmentName: cloudAppEnv,
      // Its first address only redirects now (#11): every request goes to the same path at Cloud's address.
      movedTo: cloudWeb.origin,
    });
    Tags.of(cloudApp).add(ENVIRONMENT_TAG_KEY, cloudAppEnv);
    // Said outright, not only through the references: the new address and its table exist before the Fargate app copies to them and
    // sends people there.
    cloudApp.addStackDependency(cloudWeb, "its first address sends people to the web stack's address");
    return app;
  }
  // Cloud's own release pipeline (#381): deployed once by hand, in the production account; then every vX.Y.Z tag on cloud/next goes through it.
  const cloudRelease = app.node.tryGetContext(CLOUD_RELEASE_CONTEXT_KEY) as unknown;
  if (cloudRelease !== undefined) {
    if (cloudRelease !== "on") throw new Error(`${CLOUD_RELEASE_CONTEXT_KEY} must be "on": one pipeline deploys both environments`);
    const release = new CloudReleaseStack(app, "RovaraCloudRelease", {
      description: "Rovara Cloud's own release pipeline: a vX.Y.Z tag on cloud/next deploys Cloud's web and app stacks to beta, then production, each after its own approval",
      stackName: CLOUD_RELEASE_STACK_NAME,
      env: { region: deploymentRegion ?? "us-east-1" },
    });
    Tags.of(release).add(ENVIRONMENT_TAG_KEY, "production");
    return app;
  }
  throw new Error(`Name the stack to make: -c ${CLOUD_APP_CONTEXT_KEY}=<environment> (Rovara Cloud) or -c ${CLOUD_RELEASE_CONTEXT_KEY}=on (its release pipeline)`);
}

/**
 * DEC 254t (a): `-c rovaraAiSourceKinds=<kind>,...` names the company AI source kinds the owner switched on after each one's real-key
 * check passed. Cloud's server reads it as CLOUD_AI_SOURCE_KINDS (what an admin may choose); the gateway, deployed by Code, takes the same
 * value as GATEWAY_AI_SOURCE_KINDS (what a call may use). Absent: none switched on.
 */
export const AI_SOURCE_KINDS_CONTEXT_KEY = "rovaraAiSourceKinds";
/**
 * The web stack's other two switches. Their names start with rovaraModelGateway because the gateway takes the same two (Code deploys it);
 * ops/pipeline/switches.json passes them by these exact names, so they never change.
 *  - `-c rovaraModelGatewayProductAi=on`: the project product AI settings (cloud-web.ts productAi).
 *  - `-c rovaraModelGatewayRovaraAiExempt=<org ids>`: the exempt (pilot) companies, words only (cloud-web.ts rovaraAiExempt).
 */
export const PRODUCT_AI_CONTEXT_KEY = "rovaraModelGatewayProductAi";
export const ROVARA_AI_EXEMPT_CONTEXT_KEY = "rovaraModelGatewayRovaraAiExempt";

/** Absent: nothing. A string: the checked list (the contracts' parseSourceKindsSwitch; a bad value stops the synth). Anything else is refused. */
export function aiSourceKindsContext(value: unknown): { aiSourceKinds?: string } {
  if (value === undefined) return {};
  if (typeof value !== "string") throw new Error(`${AI_SOURCE_KINDS_CONTEXT_KEY} must be AI source kinds, comma-separated`);
  try { parseSourceKindsSwitch(value); } catch { throw new Error(`${AI_SOURCE_KINDS_CONTEXT_KEY} must be AI source kinds, comma-separated (anthropic, openai, openrouter, bedrock, endpoint)`); }
  return { aiSourceKinds: value };
}

/**
 * DEC 254zzz3(1): `-c rovaraModelGatewayRovaraAiExempt=<org ids>` goes to Cloud's server (CLOUD_ROVARA_AI_EXEMPT), words only. Absent or empty: nothing.
 * Company ids (org_ and 20 of a-z0-9), at most ten, no repeats; anything else stops the synth.
 */
export function rovaraAiExemptContext(value: unknown): { rovaraAiExempt?: string } {
  if (value === undefined || value === "") return {};
  if (typeof value !== "string") throw new Error(`${ROVARA_AI_EXEMPT_CONTEXT_KEY} must be company ids`);
  const ids = value.split(",");
  if (ids.length > 10 || ids.some((id) => !/^org_[0-9a-z]{20}$/u.test(id)) || new Set(ids).size !== ids.length) throw new Error(`${ROVARA_AI_EXEMPT_CONTEXT_KEY}: give company ids (org_...), comma-separated`);
  return { rovaraAiExempt: value };
}

/** An opt-in switch read from CDK context: absent is off, "on" is on, anything else is refused (never guessed). */
export function productAiOn(value: unknown, name: string): boolean {
  if (value === undefined) return false;
  if (value === "on") return true;
  throw new Error(`${name} must be "on" or absent`);
}
