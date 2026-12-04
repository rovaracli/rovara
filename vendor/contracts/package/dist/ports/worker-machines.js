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
