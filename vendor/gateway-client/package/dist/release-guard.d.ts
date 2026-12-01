/** The gateway stack's output that names the package version its image holds (beside DeployedCodeSha). */
export declare const GATEWAY_CLIENT_VERSION_OUTPUT = "GatewayClientVersion";
/** Negative, zero or positive as `a` is below, equal to or above `b`; undefined when either is not an x.y.z version. */
export declare function compareGatewayClientVersions(a: string, b: string): number | undefined;
export interface LiveGatewayClientFacts {
    /** The environment the release goes to, for the message (beta, production). */
    env: string;
    /** The package version the release was built with. */
    built: string;
    /** The gateway stack's output value; undefined when the gateway was deployed before the output existed (or there is no output). */
    live: string | undefined;
}
/** Null when the release may go on; otherwise the reason it must stop, which starts with the instruction. */
export declare function judgeLiveGatewayClient(facts: LiveGatewayClientFacts): string | null;
