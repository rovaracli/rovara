// Cloud -> gateway service calls (PRODUCT-VERTEX-CLOUD-CONNECT). Only the gateway's serving role may assume the Vertex federation
// role, so Cloud's settings route cannot run the Vertex connection test itself. It asks the gateway: "test this Vertex federation
// setup for this company". The gateway mints a token for the company and checks that the customer's pool REFUSES a canary
// company (VertexTokens.probe), and answers only the probe's fixed result. Cloud then seals the record in its own store
// transaction, as for every other key (ProductKeyStore.connect / rotate with vertexCheck): the gateway stays read-only on keys.
//
// Authentication: an HMAC from the product key store's KMS HMAC key (ProductKeysMacKey). Cloud's settings role may only
// GenerateMac; the gateway's serving role may only VerifyMac; the key never leaves KMS. The MAC covers a fixed purpose (apart
// from the key fingerprints the same key makes: product-seal.ts uses PRODUCT_KEY_PURPOSE), the path, the time and the body's
// SHA-256, so a call can't be moved to another path, company or credential. The gateway takes a call for a minute either side
// of its clock. A replay inside that window only re-runs the same test (no state changes on the gateway).
//
// Every failure is one fixed word: nothing from the request or from KMS/Google is echoed or logged.
//
// This file is Cloud's side: it signs the call and reads the answer. The gateway's side (verifying, probing, answering, its limits) is the
// gateway's, in Rovara Code (#385).
import { createHash } from "node:crypto";
import { COMPANY, record } from "./model-gateway-token.js";
import type { BedrockCheck, VertexCheck } from "./product-keys.js";
import { BEDROCK_EXTERNAL_ID, BEDROCK_MODEL_CHECKS, bedrockConnectionIds, type BedrockModelCheck } from "./bedrock-byo.js";
import type { ProbeResult } from "./probe-results.js";
import type { VertexCredential } from "./product-vertex-credential.js";

export const SERVICE_CALL_PURPOSE = "rovara-gateway-service-call/v1";
export const VERTEX_CHECK_PATH = "/v1/service/vertex-check";
export const SERVICE_CALL_AT_HEADER = "x-rovara-call-at";
export const SERVICE_CALL_MAC_HEADER = "x-rovara-call-mac";
/** Cloud's wait for the gateway's answer (the probe makes up to four Google/AWS calls of 5 s each). */
export const SERVICE_CALL_TIMEOUT_MS = 25_000;
const RESULTS: readonly ProbeResult[] = ["ok", "too_open", "refused", "unavailable"];

export interface MacSigner { generateMac(input: { KeyId: string; Message: Uint8Array }): Promise<{ Mac?: Uint8Array }> }

/** What the MAC covers: sha256 of [purpose, path, time, sha256(body)]. 32 bytes, under KMS's 4,096-byte message limit. */
export function serviceCallMessage(path: string, at: number, body: Buffer): Uint8Array {
  const bodyHash = createHash("sha256").update(body).digest("hex");
  return createHash("sha256").update(JSON.stringify([SERVICE_CALL_PURPOSE, path, at, bodyHash])).digest();
}

/** The body of a Vertex check: the install, the company, and the federation setup the customer typed. */
export interface VertexCheckBody { iss: string; cid: string; credential: Extract<VertexCredential, { scheme: "federation" }> }

export interface GatewayVertexCheckOptions {
  /** The gateway's address (https://host, no path). */
  address: string;
  /** The Code install's token issuer the key rows are bound to (the gateway refuses another). */
  issuer: string;
  kms: MacSigner;
  macKeyId: string;
  fetch?: typeof fetch;
  now?: () => number;
}

/**
 * Cloud's side: the store's VertexCheck, answered by the gateway. Only a federation setup is sent (a key file never leaves Cloud
 * this way); anything the gateway does not answer with one of the four results is "unavailable" (nothing is saved).
 */
export function gatewayVertexCheck(options: GatewayVertexCheckOptions): VertexCheck {
  const send = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  return async (cid, credential) => {
    if (credential.scheme !== "federation" || !COMPANY.test(cid)) return "unavailable";
    try {
      const body = Buffer.from(JSON.stringify({ iss: options.issuer, cid, credential: { scheme: "federation", projectId: credential.projectId, location: credential.location, audience: credential.audience, ...(credential.serviceAccount === undefined ? {} : { serviceAccount: credential.serviceAccount }) } } satisfies VertexCheckBody));
      const at = now();
      const signed = await options.kms.generateMac({ KeyId: options.macKeyId, Message: serviceCallMessage(VERTEX_CHECK_PATH, at, body) });
      if (signed.Mac === undefined || signed.Mac.length !== 32) return "unavailable";
      const answer = await send(new URL(VERTEX_CHECK_PATH, options.address), {
        method: "POST", body, redirect: "error", signal: AbortSignal.timeout(SERVICE_CALL_TIMEOUT_MS),
        headers: { "content-type": "application/json", [SERVICE_CALL_AT_HEADER]: String(at), [SERVICE_CALL_MAC_HEADER]: Buffer.from(signed.Mac).toString("base64url") },
      });
      if (answer.status !== 200) return "unavailable";
      const text = await answer.text();
      if (text.length > 256) return "unavailable";
      const result = record(JSON.parse(text) as unknown)?.result;
      return RESULTS.find((r) => r === result) ?? "unavailable";
    } catch { return "unavailable"; }
  };
}

export const BEDROCK_SETUP_PATH = "/v1/service/bedrock-setup";
export const BEDROCK_CHECK_PATH = "/v1/service/bedrock-check";
const PROBE_RESULTS = ["ok", "too_open", "refused", "unavailable"] as const;
export interface BedrockSetup { externalId: string; brokerRoleArn: string }
async function signedPost(options: GatewayVertexCheckOptions, path: string, payload: Record<string, unknown>): Promise<unknown> {
  const send = options.fetch ?? fetch;
  const body = Buffer.from(JSON.stringify(payload));
  const at = (options.now ?? Date.now)();
  const signed = await options.kms.generateMac({ KeyId: options.macKeyId, Message: serviceCallMessage(path, at, body) });
  if (signed.Mac === undefined || signed.Mac.length !== 32) throw new Error("unavailable");
  const answer = await send(new URL(path, options.address), {
    method: "POST", body, redirect: "error", signal: AbortSignal.timeout(SERVICE_CALL_TIMEOUT_MS),
    headers: { "content-type": "application/json", [SERVICE_CALL_AT_HEADER]: String(at), [SERVICE_CALL_MAC_HEADER]: Buffer.from(signed.Mac).toString("base64url") },
  });
  if (answer.status !== 200) throw new Error("unavailable");
  const text = await answer.text();
  if (text.length > 4096) throw new Error("unavailable");
  return JSON.parse(text) as unknown;
}
/** Cloud's side: the company's external id and Rovara's broker role, from the gateway. Undefined when it can't answer. */
export function gatewayBedrockSetup(options: GatewayVertexCheckOptions): (cid: string) => Promise<BedrockSetup | undefined> {
  return async (cid) => {
    if (!COMPANY.test(cid)) return undefined;
    try {
      const answer = record(await signedPost(options, BEDROCK_SETUP_PATH, { iss: options.issuer, cid }));
      if (answer === undefined || typeof answer.externalId !== "string" || !BEDROCK_EXTERNAL_ID.test(answer.externalId) || typeof answer.brokerRoleArn !== "string" || !/^arn:aws:iam::[0-9]{12}:role\/RovaraBedrockBroker-[a-z0-9-]{1,32}$/u.test(answer.brokerRoleArn)) return undefined;
      return { externalId: answer.externalId, brokerRoleArn: answer.brokerRoleArn };
    } catch { return undefined; }
  };
}
/** Cloud's side: the store's BedrockCheck, answered by the gateway. Anything but a well-formed answer is "unavailable" (nothing saved). */
export function gatewayBedrockCheck(options: GatewayVertexCheckOptions): BedrockCheck {
  return async (cid, connection) => {
    if (!COMPANY.test(cid)) return { result: "unavailable" };
    try {
      const answer = record(await signedPost(options, BEDROCK_CHECK_PATH, { iss: options.issuer, cid, connection: { scheme: "assume_role", roleArn: connection.roleArn, region: connection.region, models: connection.models, allowGlobal: connection.allowGlobal, ...(connection.productModels === undefined ? {} : { productModels: connection.productModels }) } }));
      const result = PROBE_RESULTS.find((r) => r === answer?.result) ?? "unavailable";
      if (result !== "ok") return { result };
      const models = record(answer?.models);
      const out: Record<string, BedrockModelCheck> = {};
      // The agents' picks and the product models: every id the connection names, so the store reads each one's own answer.
      for (const id of bedrockConnectionIds(connection)) { const state = models?.[id]; out[id] = BEDROCK_MODEL_CHECKS.find((c) => c === state) ?? "unavailable"; }
      return { result, models: out };
    } catch { return { result: "unavailable" }; }
  };
}

/** One rate-limited service endpoint: at most SERVICE_CALL_OPEN at once and SERVICE_CALL_PER_MINUTE per minute, per path. */
