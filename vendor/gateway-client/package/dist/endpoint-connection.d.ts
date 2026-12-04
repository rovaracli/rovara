/** The model names an endpoint (or an OpenAI-compatible source) may serve (OpenAI ids; OpenRouter `vendor/model[:variant]`). */
export declare const OPENAI_AGENT_MODEL: RegExp;
/** The contracts' MAX_MODELS_PER_SOURCE (this package imports no contracts). */
export declare const ENDPOINT_MODELS_MAX = 20;
export declare const ENDPOINT_KEY: RegExp;
export declare const ENDPOINT_CONNECTION_MAX_BYTES: number;
/**
 * What a registered model is priced by (GATEWAY-PRICING-1, on AI-STORES V3-3): a price the admin typed (micros of a dollar per million input and output tokens), the catalog model it stands for (its
 * row's price and limits), or neither (a PROJECT's model only): the gateway's own price list and Rovara's catalog are then matched by the model's exact folded name at call time, and a model neither knows
 * runs at the cautious rate (never refused, never $0). `confirm` is an admin's explicit statement, with who and when: `free` (this model costs nothing here, e.g. self-hosted: only then may it count as free)
 * and `discount` (the gateway's lower price is real: only then may it be used below Rovara's list price).
 */
export interface EndpointTypedPrice {
    inputMicrosPerMTok: number;
    outputMicrosPerMTok: number;
}
export interface EndpointConfirmation {
    by: string;
    at: number;
}
export interface EndpointModelConfirm {
    free?: EndpointConfirmation;
    discount?: EndpointConfirmation;
}
export interface CatalogEndpointModel {
    name: string;
    catalog: {
        provider: string;
        modelId: string;
    };
    price?: undefined;
    confirm?: EndpointModelConfirm;
}
export interface TypedEndpointModel {
    name: string;
    price: EndpointTypedPrice;
    catalog?: undefined;
    confirm?: EndpointModelConfirm;
}
export interface NamedEndpointModel {
    name: string;
    catalog?: undefined;
    price?: undefined;
    confirm?: EndpointModelConfirm;
}
export type EndpointModel = CatalogEndpointModel | TypedEndpointModel | NamedEndpointModel;
export interface EndpointConnection {
    scheme: "openai_compatible";
    baseUrl: string;
    key: string;
    models: EndpointModel[];
}
/** What the Coding AI endpoint holds (catalog-priced only: its agent route has no typed-price path). */
export interface CatalogEndpointConnection extends EndpointConnection {
    models: CatalogEndpointModel[];
}
/**
 * The sealed text of a connection, or undefined when it is not exactly that shape (the store refuses it as invalid). `project` false (the Coding AI
 * endpoint: its agent route prices by catalog only) refuses a model that carries a typed price, no price at all, or a confirm. `project` true (a project's own address) accepts a catalog model
 * of any provider, Bedrock and OpenRouter included: its calls are always receipted as `endpoint` (the catalog row is only a price).
 */
export declare function parseEndpointConnect(text: unknown, options: {
    project: false;
}): CatalogEndpointConnection | undefined;
export declare function parseEndpointConnect(text: unknown, options?: {
    project?: boolean;
}): EndpointConnection | undefined;
export declare function serializeEndpointConnection(c: EndpointConnection): string;
