/** The fixed sentence a refusal shows. Never the host asked for. */
export declare const TEST_ACCOUNT_MODEL_HOST_SENTENCE = "This address is an AI model service. AI calls go through Rovara's model helper, not a test account.";
export interface TestAccountModelHostOptions {
    /** A company's own gateway hosts (the model catalog's company rows): each is a model host too. Plain lower-case names; anything else is ignored here (the gateway contract has already checked it). */
    readonly gatewayHosts?: readonly string[];
}
/** The catalog's own model host names and host suffixes (lower case), for a check that a pattern would cover none of them. */
export declare function builtinModelHostLists(): {
    readonly hosts: readonly string[];
    readonly suffixes: readonly string[];
};
/** A host as it is compared: trimmed, lower case, without trailing dots. */
export declare function normalizeModelHostCandidate(raw: string): string;
/** Whether the text names an AI model service: a catalog host, a host under a catalog suffix (or the suffix itself), or one of the given gateway hosts. Anything that is not a string is not a host (and so not refused here). */
export declare function isTestAccountModelHost(raw: unknown, options?: TestAccountModelHostOptions): boolean;
/** The positions of the hosts that name an AI model service. Positions only, never the text. */
export declare function testAccountModelHostProblems(hosts: readonly unknown[], options?: TestAccountModelHostOptions): number[];
