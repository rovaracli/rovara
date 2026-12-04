import { z } from "zod";
export declare const POLICY_HOOK_VERSION = 1;
export declare const POLICY_HOOK_ALG = "RS256";
export declare const POLICY_HOOK_QUESTION_TYP = "rovara-policy-question+jwt";
export declare const POLICY_HOOK_ANSWER_TYP = "rovara-policy-answer+jwt";
export declare const POLICY_HOOK_QUESTION_SECONDS = 360;
export declare const POLICY_HOOK_ANSWER_MAX_SECONDS = 300;
export declare const POLICY_HOOK_SKEW_SECONDS = 30;
export declare const POLICY_HOOK_MAX_BODY_BYTES = 8192;
export declare const POLICY_HOOK_PINNED_KEYS_MAX = 2;
/** Two 200-character URLs and two 43-character thumbprints in compact JSON (DEC 246b). */
export declare const POLICY_HOOK_PARAMETER_MAX_LENGTH = 532;
export declare const POLICY_HOOK_TIMEOUT_SECONDS = 5;
export declare const POLICY_HOOK_START_HOLD_SECONDS = 300;
export declare const POLICY_HOOK_VALUES_GRACE_SECONDS = 300;
export declare const POLICY_HOOK_CONTENT_TYPE = "application/jose";
export declare const POLICY_HOOK_PATTERNS: Readonly<{
    OrgId: RegExp;
    ProjectName: RegExp;
    PersonId: RegExp;
    TaskId: RegExp;
    DecisionKind: RegExp;
    Code: RegExp;
    Kid: RegExp;
    Issuer: RegExp;
}>;
/** Fixed words a person sees. Never the service's text, never a cause. */
export declare const POLICY_HOOK_WORDS: Readonly<{
    startNoAnswer: "the company rules service did not answer; nothing has started";
    startRefused: "the company rules do not allow this task to start";
    decideNoAnswer: "the company rules service did not answer; nothing was decided";
    decideRefused: "the company rules do not allow this decision";
    valuesNoAnswer: "the company rules service did not answer; the strictest settings apply";
}>;
export declare const POLICY_HOOK_KINDS: readonly ["start", "decide", "values"];
export type PolicyHookKind = typeof POLICY_HOOK_KINDS[number];
export declare const PolicyHookStartQuestionSchema: z.ZodObject<{
    cid: z.ZodString;
    pid: z.ZodString;
    per: z.ZodOptional<z.ZodString>;
    tid: z.ZodString;
    path: z.ZodOptional<z.ZodEnum<{
        QUICK: "QUICK";
        FULL: "FULL";
    }>>;
    estUsdMicros: z.ZodOptional<z.ZodNumber>;
    estTokens: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const PolicyHookDecideQuestionSchema: z.ZodObject<{
    cid: z.ZodString;
    pid: z.ZodOptional<z.ZodString>;
    stage: z.ZodEnum<{
        verdict: "verdict";
        requirement: "requirement";
    }>;
    what: z.ZodString;
    styp: z.ZodString;
    sid: z.ZodString;
    risk: z.ZodOptional<z.ZodEnum<{
        low: "low";
        medium: "medium";
        high: "high";
    }>>;
    by: z.ZodOptional<z.ZodString>;
    per: z.ZodOptional<z.ZodString>;
    auth: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const PolicyHookValuesQuestionSchema: z.ZodObject<{
    cid: z.ZodString;
    pid: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const PolicyHookStartAnswerSchema: z.ZodObject<{
    allow: z.ZodBoolean;
    code: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const PolicyHookDecideAnswerSchema: z.ZodObject<{
    allow: z.ZodBoolean;
    minApprovers: z.ZodNumber;
    secondPerson: z.ZodBoolean;
    selfApproval: z.ZodBoolean;
    signInMaxAgeSeconds: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
/** Values are checked again by the caller against its own field list (`PolicyRowsSchema`); here only their outer shape. */
export declare const PolicyHookValuesAnswerSchema: z.ZodObject<{
    locks: z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>>;
}, z.core.$strict>;
export type PolicyHookStartQuestion = z.infer<typeof PolicyHookStartQuestionSchema>;
export type PolicyHookDecideQuestion = z.infer<typeof PolicyHookDecideQuestionSchema>;
export type PolicyHookValuesQuestion = z.infer<typeof PolicyHookValuesQuestionSchema>;
export type PolicyHookStartAnswer = z.infer<typeof PolicyHookStartAnswerSchema>;
export type PolicyHookDecideAnswer = z.infer<typeof PolicyHookDecideAnswerSchema>;
export type PolicyHookValuesAnswer = z.infer<typeof PolicyHookValuesAnswerSchema>;
export interface PolicyHookQuestions {
    start: PolicyHookStartQuestion;
    decide: PolicyHookDecideQuestion;
    values: PolicyHookValuesQuestion;
}
export interface PolicyHookAnswers {
    start: PolicyHookStartAnswer;
    decide: PolicyHookDecideAnswer;
    values: PolicyHookValuesAnswer;
}
export declare const PolicyHookQuestionClaimsSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    iss: z.ZodString;
    rid: z.ZodString;
    iat: z.ZodNumber;
    exp: z.ZodNumber;
    kind: z.ZodEnum<{
        values: "values";
        start: "start";
        decide: "decide";
    }>;
    q: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>;
export declare const PolicyHookAnswerClaimsSchema: z.ZodObject<{
    v: z.ZodLiteral<1>;
    rid: z.ZodString;
    qh: z.ZodString;
    iat: z.ZodNumber;
    exp: z.ZodNumber;
    kind: z.ZodEnum<{
        values: "values";
        start: "start";
        decide: "decide";
    }>;
    a: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>;
export type PolicyHookQuestionClaims = z.infer<typeof PolicyHookQuestionClaimsSchema>;
export type PolicyHookAnswerClaims = z.infer<typeof PolicyHookAnswerClaimsSchema>;
/** A pinned public key, as a JWK. Only RS256 RSA keys of at least 2048 bits. */
export declare const PolicyHookPinnedKeySchema: z.ZodObject<{
    kty: z.ZodLiteral<"RSA">;
    n: z.ZodString;
    e: z.ZodString;
    kid: z.ZodString;
    alg: z.ZodLiteral<"RS256">;
    use: z.ZodOptional<z.ZodLiteral<"sig">>;
}, z.core.$strict>;
export type PolicyHookPinnedKey = z.infer<typeof PolicyHookPinnedKeySchema>;
/** The install's settings for the hook (the owner's config file). Absent: no hook, and Code behaves exactly as before. */
export declare const PolicyHookSettingsSchema: z.ZodObject<{
    address: z.ZodString;
    keys: z.ZodArray<z.ZodObject<{
        kty: z.ZodLiteral<"RSA">;
        n: z.ZodString;
        e: z.ZodString;
        kid: z.ZodString;
        alg: z.ZodLiteral<"RS256">;
        use: z.ZodOptional<z.ZodLiteral<"sig">>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PolicyHookSettings = z.infer<typeof PolicyHookSettingsSchema>;
/** Hosted-only settings. Code's config file continues to carry inline pinned keys. */
export declare const HostedPolicyHookSettingsSchema: z.ZodObject<{
    address: z.ZodString;
    jwks: z.ZodString;
    thumbprints: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type HostedPolicyHookSettings = z.infer<typeof HostedPolicyHookSettingsSchema>;
/** RFC 7638 SHA-256 thumbprint, using only the required RSA members in lexicographic order. */
export declare function policyHookKeyThumbprint(key: Pick<PolicyHookPinnedKey, "e" | "kty" | "n">): string;
export declare function policyHookAddressAllowed(value: string): boolean;
/** The `qh` of an answer: base64url SHA-256 of the exact question JWS text that was sent. */
export declare function policyHookQuestionHash(questionJws: string): string;
/** The JWS signing input for a header and claims (the caller signs it with RS256). */
export declare function policyHookSigningInput(header: {
    alg: string;
    typ: string;
    kid: string;
}, claims: unknown): string;
/** Reads a compact JWS whose header is exactly { alg: RS256, typ, kid }. Undefined for anything else. Does not check the signature. */
export declare function readPolicyHookJws(text: unknown, typ: string): {
    kid: string;
    claims: unknown;
    signingInput: string;
    signature: Buffer;
} | undefined;
/** True when `signature` is a valid RS256 signature of `signingInput` by this JWK. False for a key that cannot be read or is under 2048 bits. */
export declare function policyHookSignatureValid(key: Pick<PolicyHookPinnedKey, "kty" | "n" | "e">, signingInput: string, signature: Buffer): boolean;
export type PolicyHookAnswerCheck<K extends PolicyHookKind> = {
    ok: true;
    answer: PolicyHookAnswers[K];
    expiresAt: number;
    kid: string;
} | {
    ok: false;
};
/**
 * Checks an answer. Every failure is the same `{ ok: false }` (no answer): unsigned, signed by a key that is not pinned, a header other than
 * exactly { alg: RS256, typ: answer, kid }, an unknown claim, a lifetime over 300 s, expired at `nowSeconds`, issued more than 30 s ahead, or bound to
 * another request id, question text or kind.
 */
export declare function checkPolicyHookAnswer<K extends PolicyHookKind>(input: {
    text: unknown;
    pinned: readonly PolicyHookPinnedKey[];
    requestId: string;
    questionJws: string;
    kind: K;
    nowSeconds: number;
}): PolicyHookAnswerCheck<K>;
/** Checks a question's shape and lifetime (the answering side also checks its signature against the asking install's keys). */
export declare function readPolicyHookQuestion(text: unknown, nowSeconds: number): {
    kid: string;
    claims: PolicyHookQuestionClaims;
    signingInput: string;
    signature: Buffer;
} | undefined;
/** The question of a kind, checked; undefined when it does not fit. */
export declare function parsePolicyHookQuestion<K extends PolicyHookKind>(kind: K, value: unknown): PolicyHookQuestions[K] | undefined;
