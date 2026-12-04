// Port lane W0: the model key store. Code reads keys from a local file or the environment; Cloud adapts it to its secret store
// and its model proxy. A key never travels as a bare string through code that might log it: it is a `SecretValue`.
import { inspect } from "node:util";
const REDACTED = "[secret]";
/** A secret that prints as `[secret]` everywhere (string, JSON, console) and gives itself up only to `reveal()`. */
export class SecretValue {
    #value;
    constructor(value) {
        this.#value = value;
    }
    reveal() {
        return this.#value;
    }
    toString() {
        return REDACTED;
    }
    toJSON() {
        return REDACTED;
    }
    [inspect.custom]() {
        return REDACTED;
    }
}
