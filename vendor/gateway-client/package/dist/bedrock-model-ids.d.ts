/** A non-Claude Bedrock model or system inference profile id (`<provider>.<model>` or `<geo>.<provider>.<model>`). */
export declare const BEDROCK_CONVERSE_ID: RegExp;
/** A Bedrock Claude model or system inference profile id: `anthropic.<model>`, `<geo>.anthropic.<model>` or `global.anthropic.<model>` (only a BYO connection that allows global routing names one), optional `:<n>`. */
export declare const BEDROCK_CLAUDE_ID: RegExp;
/**
 * A non-Claude `global.` system inference profile (`global.amazon.ergo-1.0`). Only a company's OWN Bedrock connection that allows global routing may name one (bedrock-byo.ts); Rovara's own Bedrock account never does,
 * so BEDROCK_CONVERSE_ID above still refuses it and the transports accept it only when their option says so.
 */
export declare const BEDROCK_GLOBAL_CONVERSE_ID: RegExp;
