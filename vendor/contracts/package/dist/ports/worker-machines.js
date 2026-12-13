/**
 * The shortage an EC2 launch failure names, read from the failure text (Step Functions hands the error and its cause on as one string, so the code is looked for in it): the account's own limit (`quota`: the vCPU or instance
 * quota, or the spot count) or the provider having no machine of that size free (`capacity`). `undefined` for any other failure (a boot that failed, a volume that did not attach): those are not a shortage.
 */
export function machineShortageOf(failure) {
    if (/VcpuLimitExceeded|InstanceLimitExceeded|MaxSpotInstanceCountExceeded|more vCPU capacity than your current vCPU limit/u.test(failure))
        return "quota";
    if (/InsufficientInstanceCapacity/u.test(failure))
        return "capacity";
    return undefined;
}
export class MachineError extends Error {
    code;
    shortage;
    constructor(code, message, shortage) {
        super(message);
        this.code = code;
        this.shortage = shortage;
        this.name = "MachineError";
    }
    get retryable() {
        return this.code === "not_ready" || this.code === "unavailable";
    }
}
/** The invocation kinds a worker answers on the same request and does not journal or run (see `DeliveryReceipt.answer`). */
export const ANSWERED_INVOCATION_KINDS = ["steer", "peek"];
