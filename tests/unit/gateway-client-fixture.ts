// The product key store as Cloud's server uses it (packages/cloud-server/src/gateway-client, #385): an in-memory table, a local key service,
// and the ids and actors the store tests name. The same values the gateway's own test fixtures used, so the moved tests read as before.
import { generateKeyPairSync, randomBytes, randomUUID } from "node:crypto";
import type { OpenAiKeyCheck } from "../../packages/cloud-server/src/gateway-client/openai-key-check.js";
import { InMemoryProductKeyTable, ProductKeyStore, PRODUCT_COMPANY_OWNER, type BedrockCheck, type LearningKeyProvider, type ProductActor, type TableWrite, type VertexCheck } from "../../packages/cloud-server/src/gateway-client/product-keys.js";
import { hmacFingerprinter, localProductKeyService, ProductKeySealer, type ProductKeyService } from "../../packages/cloud-server/src/gateway-client/product-seal.js";

export const now = 1_800_000_000_000;
export const iss = "https://install-a.example/v1/auth";
export const cid = `org_${"a".repeat(20)}`;
export const pid = "web";
/** Built at runtime: no key-shaped literal in the repository. */
export const geminiKey = (): string => ["AI", "za"].join("") + randomBytes(24).toString("base64url").slice(0, 35);
export const admin: ProductActor = { id: "b".repeat(64), role: "company_admin" };
export const maintainer: ProductActor = { id: "c".repeat(64), role: "project_maintainer" };

export function storeKit(options: { beforeCommit?: (writes: readonly TableWrite[]) => boolean | void; keyService?: ProductKeyService; clock?: () => number; vertexCheck?: VertexCheck; bedrockCheck?: BedrockCheck; openaiCheck?: OpenAiKeyCheck } = {}) {
  const table = new InMemoryProductKeyTable(options.beforeCommit);
  const keyService = options.keyService ?? localProductKeyService(randomBytes(32));
  const fingerprintSecret = randomBytes(32);
  let clock = now;
  const store = new ProductKeyStore({ table, sealer: new ProductKeySealer(keyService), fingerprint: hmacFingerprinter(fingerprintSecret), now: options.clock ?? (() => clock), ...(options.vertexCheck === undefined ? {} : { vertexCheck: options.vertexCheck }), ...(options.bedrockCheck === undefined ? {} : { bedrockCheck: options.bedrockCheck }), ...(options.openaiCheck === undefined ? {} : { openaiCheck: options.openaiCheck }) });
  return { table, store, keyService, fingerprintSecret, advance: (ms: number) => { clock += ms; }, setClock: (ms: number) => { clock = ms; } };
}
export const change = (owner: string, expectedRevision: number, actor: ProductActor = admin) => ({ iss, cid, owner, requestId: randomUUID(), expectedRevision, actor });
export async function connected(kit = storeKit(), key = geminiKey()) {
  await kit.store.connect({ ...change(pid, 0, maintainer), sourceId: "src_gem", provider: "gemini", key });
  return { ...kit, key };
}
export { PRODUCT_COMPANY_OWNER, PRODUCT_COMPANY_OWNER as COMPANY };

/** A Vertex federation audience (the gateway's tests' model-gateway-vertex-fake.ts). */
export const audienceOf = (pool: string, provider = "aws-rovara", project = "123456789012"): string => `//iam.googleapis.com/projects/${project}/locations/global/workloadIdentityPools/${pool}/providers/${provider}`;
/** A service-account key file built at runtime (no key-shaped literal in the repository). */
export function keyFile(email = "tests-runner@acme-tests.iam.gserviceaccount.com", project = "acme-tests") {
  const pair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const file = { type: "service_account", project_id: project, private_key_id: randomBytes(20).toString("hex"), private_key: pem, client_email: email, client_id: "1".repeat(21), auth_uri: "https://accounts.google.com/o/oauth2/auth", token_uri: "https://oauth2.googleapis.com/token", auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs", client_x509_cert_url: `https://www.googleapis.com/robot/v1/metadata/x509/${encodeURIComponent(email)}`, universe_domain: "googleapis.com" };
  return { file, publicKey: pair.publicKey, pem };
}

/**
 * The key Cloud sealed for a company's learning account (the learning document), opened with the same store: what Cloud wrote, read back
 * without the gateway. Undefined when that provider has no connected account.
 */
export async function learningKeyOf(store: Pick<ProductKeyStore, "learningSource" | "useKey">, issuer: string, company: string, provider: LearningKeyProvider): Promise<string | undefined> {
  const saved = await store.learningSource(issuer, company, provider);
  return saved === undefined ? undefined : store.useKey(issuer, company, saved);
}
