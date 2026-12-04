import { inspect } from "node:util";
/** A secret that prints as `[secret]` everywhere (string, JSON, console) and gives itself up only to `reveal()`. */
export declare class SecretValue {
    #private;
    constructor(value: string);
    reveal(): string;
    toString(): string;
    toJSON(): string;
    [inspect.custom](): string;
}
export interface ModelKeyStore {
    /** The key a company uses for a model provider (`anthropic`, `openai`, and so on), or undefined when none is set. Code's stores ignore the company. */
    get(companyId: string, provider: string): Promise<SecretValue | undefined>;
    /** The providers that have a key for this company. Never the keys. */
    providers(companyId: string): Promise<string[]>;
}
