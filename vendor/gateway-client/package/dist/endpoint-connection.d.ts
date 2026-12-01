/** The model names an endpoint (or an OpenAI-compatible source) may serve (OpenAI ids; OpenRouter `vendor/model[:variant]`). */
export declare const OPENAI_AGENT_MODEL: RegExp;
/** The contracts' MAX_MODELS_PER_SOURCE (this package imports no contracts). */
export declare const ENDPOINT_MODELS_MAX = 20;
export declare const ENDPOINT_KEY: RegExp;
export declare const ENDPOINT_CONNECTION_MAX_BYTES: number;
/**
 * AI-STORES V3-3: what a registered model is priced by, exactly one of: the catalog model it stands for (its row's price and limits), or a price
 * the admin typed (micros of a dollar per million input and output tokens). No price, no call: a model with neither is not a model.
 */
export interface EndpointTypedPrice {
    inputMicrosPerMTok: number;
    outputMicrosPerMTok: number;
}
export interface CatalogEndpointModel {
    name: string;
    catalog: {
        provider: string;
        modelId: string;
    };
    price?: undefined;
}
export interface TypedEndpointModel {
    name: string;
    price: EndpointTypedPrice;
    catalog?: undefined;
}
export type EndpointModel = CatalogEndpointModel | TypedEndpointModel;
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
 * endpoint: its agent route prices by catalog only) refuses a model that carries a typed price. `project` true (a project's own address) refuses a
 * catalog model of Bedrock or OpenRouter (their calls would count on that source's receipts, slot and stop: type a price instead).
 */
export declare function parseEndpointConnect(text: unknown, options: {
    project: false;
}): CatalogEndpointConnection | undefined;
export declare function parseEndpointConnect(text: unknown, options?: {
    project?: boolean;
}): EndpointConnection | undefined;
export declare function serializeEndpointConnection(c: EndpointConnection): string;
