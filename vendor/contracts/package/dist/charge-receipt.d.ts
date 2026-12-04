/** ChargeReceiptV1: contracts/shared/charge-receipt.v1.json is canonical in Code and Cloud. */
export type ChargeField<T> = {
    state: "available";
    value: T;
} | {
    state: "unavailable";
    reason: "not_measured" | "missing_price" | "unreadable" | "restricted" | "legacy_data" | "not_applicable";
};
export type ChargeStatus = "final" | "estimated" | "awaiting_usage";
export type ChargeReason = "reported_cost" | "rated_usage" | "derived_rate" | "missing_usage" | "confirmed_not_sent" | "legacy_unknown";
export interface ChargeUsageV1 {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite5m: number;
    cacheWrite1h: number;
    cacheWriteUnknown: number;
}
export interface ChargeReceiptV1 {
    version: 1;
    issuer: string;
    companyId: string;
    project: string;
    taskId: string;
    operationId: string;
    callId: string;
    providerRequestId: ChargeField<string>;
    revision: number;
    replacesRevision: number | null;
    neverConfirmed?: true;
    /** OpenRouter listed no price for the model (a router, an unreadable price): the amount is what the provider reported, or zero when it reported nothing. Only on a customer-paid call. */
    priceUnknown?: true;
    status: ChargeStatus;
    reason: ChargeReason;
    currency: "USD";
    amountMicros: ChargeField<number>;
    originalReservationMicros: ChargeField<number>;
    usage: ChargeField<ChargeUsageV1>;
    usageComplete: boolean;
    price: ChargeField<{
        authority: "gateway" | "local_provider";
        version: string;
        hash: string;
        fetchedAt: string;
    }>;
    model: {
        provider: string;
        modelId: string;
    };
    source: {
        kind: "rovara_ai" | "company_key";
        id: string;
        name: string;
        provider: string;
        connectionRevision: string;
    };
    payer: {
        kind: "member" | "project" | "agent" | "chain";
        id: string;
        name: string;
    } | {
        kind: "mixed";
        name: string;
    };
    requesterId: ChargeField<string>;
    billing: "customer" | "exempt" | "external_provider";
    billableMicros: ChargeField<number>;
    providerCostMicros: ChargeField<number>;
    occurredAt: string;
    accountingDay: string;
    accountingMonth: string;
    recordedAt: string;
}
export interface SettleV2 {
    reservationId: string;
    receipt: ChargeReceiptV1;
}
export interface ApplyChargeResult {
    callId: string;
    appliedRevision: number;
    result: "applied" | "duplicate" | "older";
    deltaMicros: number;
}
export declare const chargeValue: <T>(f: ChargeField<T>) => T | undefined;
/** Strict bounded reader; legacy estimated:false is deliberately not a receipt. */
export declare function parseChargeReceiptV1(value: unknown): ChargeReceiptV1 | undefined;
/** Content comparison independent of property order, used for immutable revision conflict detection. */
export declare function chargeReceiptContent(value: unknown): string;
