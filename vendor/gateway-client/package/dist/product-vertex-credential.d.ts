/** Google Cloud project ids: 6 to 30 characters, lower-case letters, digits and hyphens, starting with a letter. */
export declare const GCP_PROJECT: RegExp;
/** A regional Vertex location (us-central1, europe-west4, northamerica-northeast1) or "global". Multi-region (us, eu) is not offered. */
export declare const VERTEX_LOCATION: RegExp;
/** The workload identity pool provider's full resource name (Google STS `audience`), with no https: scheme. */
export declare const WIF_AUDIENCE: RegExp;
/** A Google service account: user-managed, or a project's default compute account. */
export declare const SERVICE_ACCOUNT: RegExp;
export declare const GOOGLE_TOKEN_URI = "https://oauth2.googleapis.com/token";
export type VertexCredential = {
    scheme: "federation";
    projectId: string;
    location: string;
    audience: string;
    serviceAccount?: string;
} | {
    scheme: "service_account_key";
    projectId: string;
    location: string;
    clientEmail: string;
    privateKeyId: string;
    privateKey: string;
};
export type VertexScheme = VertexCredential["scheme"];
/** What Settings may show: never the private key. */
export interface VertexSummary {
    scheme: VertexScheme;
    projectId: string;
    location: string;
    serviceAccount?: string;
}
/**
 * The connect (or rotate) input: JSON text, one of
 * `{"scheme":"federation","projectId","location","audience","serviceAccount"?}` or
 * `{"scheme":"service_account_key","location","projectId"?,"keyFile":<the key file JSON, as an object or as its text>}`.
 */
export declare function parseVertexConnect(text: string): VertexCredential | undefined;
/** The sealed form: only the fields the token flow needs, in a fixed order. */
export declare function serializeVertexCredential(c: VertexCredential): string;
/** Re-checks an unsealed credential as strictly as at connect time. Undefined: unusable (never a guess). */
export declare function parseStoredVertexCredential(text: string): VertexCredential | undefined;
export declare function vertexSummary(c: VertexCredential): VertexSummary;
export declare function validVertexSummary(value: unknown): value is VertexSummary;
/** The AWS session the gateway uses for a company: the federation role, with the company id as session name. */
export declare function vertexSessionArn(awsAccountId: string, roleName: string, cid: string): string;
export interface VertexSetupSteps {
    awsAccountId: string;
    roleName: string;
    sessionArn: string;
    /** The attribute condition the customer pastes into the pool's AWS provider. */
    condition: string;
    steps: Array<{
        title: string;
        detail: string;
    }>;
}
/** The customer's Google Cloud setup for workload identity federation, with the company's own ARN (a pure function for the screens). */
export declare function vertexSetupSteps(input: {
    awsAccountId: string;
    roleName: string;
    cid: string;
}): VertexSetupSteps;
