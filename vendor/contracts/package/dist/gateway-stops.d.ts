/** No monthly AI limit is set for the company (the gateway's 403 `company_limit_not_set`). */
export declare const COMPANY_LIMIT_NOT_SET_MESSAGE = "No monthly AI limit is set for your company. Set one in Admin, AI and spending.";
/** Rovara AI is not confirmed for the company (the gateway's 403 `rovara_ai_not_confirmed`): choose how Rovara pays for AI. */
export declare const ROVARA_AI_NOT_CONFIRMED_MESSAGE = "Choose how Rovara pays for AI: confirm Rovara AI, billed to your company, up to your monthly limit, or connect your own AI key.";
/** Key: the gateway's code, which is also the setup run's `cannot` reason. */
export declare const GATEWAY_STOPS: {
    readonly company_limit_not_set: {
        readonly status: 403;
        readonly message: "No monthly AI limit is set for your company. Set one in Admin, AI and spending.";
        readonly signal: "CompanyLimitNotSet";
    };
    readonly rovara_ai_not_confirmed: {
        readonly status: 403;
        readonly message: "Choose how Rovara pays for AI: confirm Rovara AI, billed to your company, up to your monthly limit, or connect your own AI key.";
        readonly signal: "RovaraAiNotConfirmed";
    };
};
export type GatewayStopCode = keyof typeof GATEWAY_STOPS;
export declare const GATEWAY_STOP_CODES: GatewayStopCode[];
/** Whether a status is one a gateway stop comes with (only those answers' bodies are read). */
export declare const isGatewayStopStatus: (status: number) => boolean;
/** The stop a gateway answer's `error.type | code` names, for the status it came with. Matched whole; anything else is undefined. */
export declare function gatewayStopOfAnswer(status: number, code: unknown): GatewayStopCode | undefined;
/** The stop an error text is exactly: the sentence itself, or the not-allowed error that carries it (`MODEL_NOT_ALLOWED: <sentence>`). Matched whole, never by prefix or substring. */
export declare function gatewayStopOfText(text: unknown): GatewayStopCode | undefined;
/** The stop a worker note's token names (on its status). */
export declare function gatewayStopOfSignal(signal: unknown, status: unknown): GatewayStopCode | undefined;
/** The sentence a person reads for each stop, by code. */
export declare const GATEWAY_STOP_FAILURES: Record<GatewayStopCode, string>;
/** Whether an error text is exactly the missing-limit stop (see `gatewayStopOfText`). */
export declare const isCompanyLimitNotSetText: (text: unknown) => boolean;
