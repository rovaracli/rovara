const object = (v) => v !== null && typeof v === "object" && !Array.isArray(v) ? v : undefined;
const keys = (v, names) => Object.keys(v).sort().join(",") === names.split(" ").sort().join(",");
const text = (v) => typeof v === "string" && v.length > 0 && v.length <= 2048;
const natural = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const iso = (v) => text(v) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString() === v;
const field = (v, valid) => {
    const f = object(v);
    if (f === undefined)
        return false;
    return f.state === "available" ? keys(f, "state value") && valid(f.value) : keys(f, "state reason") && f.state === "unavailable" && ["not_measured", "missing_price", "unreadable", "restricted", "legacy_data", "not_applicable"].includes(f.reason);
};
export const chargeValue = (f) => f.state === "available" ? f.value : undefined;
/** The two flags a receipt may add: `neverConfirmed` and `priceUnknown` are each only `true`, and `priceUnknown` only on a customer-paid call. */
function flagShapes(r) {
    return (r.neverConfirmed === undefined || r.neverConfirmed === true) && (r.priceUnknown === undefined || (r.priceUnknown === true && r.billing === "external_provider"));
}
const flagged = (receipt) => receipt.neverConfirmed === true || receipt.priceUnknown === true;
/** What each flag allows: a never-confirmed estimate is a bounded missing-usage estimate; an unknown-price receipt is final with the provider's reported cost, or an estimate of exactly zero (nothing was reported); never a rated or a not-sent receipt. */
function flagsRefused(receipt, amount, reservation) {
    if (receipt.neverConfirmed === true && (receipt.status !== "estimated" || receipt.reason !== "missing_usage" || receipt.usageComplete || amount === undefined || reservation === undefined || amount > reservation))
        return true;
    if (receipt.priceUnknown !== true)
        return false;
    return receipt.status === "final" ? receipt.reason !== "reported_cost" : receipt.status !== "estimated" || receipt.reason !== "missing_usage" || amount !== 0;
}
/** Strict bounded reader; legacy estimated:false is deliberately not a receipt. */
export function parseChargeReceiptV1(value) {
    const r = object(value);
    if (r === undefined || !keys(Object.fromEntries(Object.entries(r).filter(([key]) => key !== "neverConfirmed" && key !== "priceUnknown")), "version issuer companyId project taskId operationId callId providerRequestId revision replacesRevision status reason currency amountMicros originalReservationMicros usage usageComplete price model source payer requesterId billing billableMicros providerCostMicros occurredAt accountingDay accountingMonth recordedAt"))
        return undefined;
    if (r.version !== 1 || r.currency !== "USD" || !["issuer", "companyId", "project", "taskId", "operationId", "callId"].every(k => text(r[k])) || !natural(r.revision) || r.revision < 1 || (r.revision === 1 ? r.replacesRevision !== null : r.replacesRevision !== r.revision - 1))
        return undefined;
    if (!["final", "estimated", "awaiting_usage"].includes(r.status) || !["reported_cost", "rated_usage", "derived_rate", "missing_usage", "confirmed_not_sent", "legacy_unknown"].includes(r.reason) || !["customer", "exempt", "external_provider"].includes(r.billing) || typeof r.usageComplete !== "boolean")
        return undefined;
    if (!iso(r.occurredAt) || !iso(r.recordedAt) || r.accountingDay !== r.occurredAt.slice(0, 10) || r.accountingMonth !== r.accountingDay.slice(0, 7))
        return undefined;
    if (!["amountMicros", "originalReservationMicros", "billableMicros", "providerCostMicros"].every(k => field(r[k], natural)) || !field(r.providerRequestId, text) || !field(r.requesterId, text))
        return undefined;
    if (!field(r.usage, v => { const u = object(v); return u !== undefined && keys(u, "input output cacheRead cacheWrite5m cacheWrite1h cacheWriteUnknown") && Object.values(u).every(natural) && Number.isSafeInteger(Object.values(u).reduce((a, n) => a + Number(n), 0)); }))
        return undefined;
    if (!field(r.price, v => { const p = object(v); return p !== undefined && keys(p, "authority version hash fetchedAt") && ["gateway", "local_provider"].includes(p.authority) && text(p.version) && text(p.hash) && iso(p.fetchedAt); }))
        return undefined;
    const m = object(r.model), s = object(r.source), p = object(r.payer);
    if (m === undefined || !keys(m, "provider modelId") || !Object.values(m).every(text) || s === undefined || !keys(s, "kind id name provider connectionRevision") || !["rovara_ai", "company_key"].includes(s.kind) || !Object.values(s).every(text) || p === undefined || !text(p.name) || (p.kind === "mixed" ? !keys(p, "kind name") : !keys(p, "kind id name") || !["member", "project", "agent", "chain"].includes(p.kind) || !text(p.id)))
        return undefined;
    if (!flagShapes(r))
        return undefined;
    const receipt = r;
    const amount = chargeValue(receipt.amountMicros), reservation = chargeValue(receipt.originalReservationMicros), billable = chargeValue(receipt.billableMicros);
    if (receipt.usageComplete && receipt.usage.state !== "available")
        return undefined;
    if (receipt.status === "awaiting_usage" && (receipt.reason !== "missing_usage" || amount !== reservation || (receipt.billing === "customer" && billable !== undefined)))
        return undefined;
    if (receipt.status === "estimated" && !["derived_rate", "legacy_unknown"].includes(receipt.reason) && !(receipt.reason === "missing_usage" && flagged(receipt)))
        return undefined;
    if (flagsRefused(receipt, amount, reservation))
        return undefined;
    if (receipt.status === "final" && (amount === undefined || !["reported_cost", "rated_usage", "confirmed_not_sent"].includes(receipt.reason)))
        return undefined;
    if (receipt.reason === "confirmed_not_sent" && (receipt.status !== "final" || amount !== 0))
        return undefined;
    if (receipt.reason === "rated_usage" && (!receipt.usageComplete || receipt.price.state !== "available"))
        return undefined;
    if (receipt.reason === "reported_cost" && receipt.providerCostMicros.state !== "available")
        return undefined;
    if (receipt.billing !== "customer" && billable !== undefined && billable !== 0)
        return undefined;
    if (receipt.billing === "customer" && billable !== undefined && (receipt.status !== "final" || receipt.reason === "reported_cost"))
        return undefined;
    return structuredClone(receipt);
}
/** Content comparison independent of property order, used for immutable revision conflict detection. */
export function chargeReceiptContent(value) {
    if (Array.isArray(value))
        return `[${value.map(chargeReceiptContent).join(",")}]`;
    const v = object(value);
    return v === undefined ? JSON.stringify(value) : `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${chargeReceiptContent(v[k])}`).join(",")}}`;
}
