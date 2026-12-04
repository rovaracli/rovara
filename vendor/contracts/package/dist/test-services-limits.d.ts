/** The owner's settings (environment of `rovara up`). Each is a plain whole number; anything else makes test services unavailable with a fixed sentence (never a silent default). */
export declare const TEST_SERVICES_MAX_CONTAINERS_VARIABLE = "ROVARA_TEST_SERVICES_MAX_CONTAINERS";
export declare const TEST_SERVICES_MAX_HELPER_MEMORY_VARIABLE = "ROVARA_TEST_SERVICES_MAX_HELPER_MEMORY_MIB";
export declare const TEST_SERVICES_MAX_MEMORY_PERCENT_VARIABLE = "ROVARA_TEST_SERVICES_MAX_MEMORY_PERCENT";
/** What the worker is told (the broker sets them; a project cannot): the resolved limits, so a run that cannot fit is refused before anything starts. */
export declare const TEST_SERVICES_WORKER_MAX_CONTAINERS_VARIABLE = "AGENTX_TEST_SERVICES_MAX_CONTAINERS";
export declare const TEST_SERVICES_WORKER_MAX_HELPER_MEMORY_VARIABLE = "AGENTX_TEST_SERVICES_MAX_HELPER_MEM_MIB";
/**
 * Today's defaults: about 12 service containers at once, 1 GiB for any one helper (the starter helpers ask for 128 to 768 MiB), and 40% of the Docker VM's memory for all of them together. Before DEC 254zm they were
 * 48, 3 GiB and 75%.
 */
export declare const TEST_SERVICES_LIMIT_DEFAULTS: {
    readonly containers: 12;
    readonly helperMemoryMiB: 1024;
    readonly memoryPercent: 40;
};
/** The most an owner may raise each to: the old hard limits, so a setting can bring back the old ceilings and never go past them. */
export declare const TEST_SERVICES_LIMIT_BOUNDS: {
    readonly containers: {
        readonly min: 1;
        readonly max: 96;
    };
    readonly helperMemoryMiB: {
        readonly min: 64;
        readonly max: 16384;
    };
    readonly memoryPercent: {
        readonly min: 5;
        readonly max: 75;
    };
};
export interface TestServicesLimits {
    containers: number;
    helperMemoryMiB: number;
    memoryPercent: number;
}
/** The words the guard answers with when a ceiling stops a start (HTTP 429, or 403 for one service's own memory); the guard puts "rovara: " in front. The worker recognises exactly this marker and tells the person, in its own fixed words, which setting raises it. */
export declare const TEST_SERVICES_CEILING_MARKER = "test services limit reached";
export declare const TEST_SERVICES_LIMIT_SENTENCES: {
    readonly containers: "test services limit reached: too many service containers at once on this computer (raise ROVARA_TEST_SERVICES_MAX_CONTAINERS)";
    readonly memory: "test services limit reached: the service containers together may not be given more of this computer's memory (raise ROVARA_TEST_SERVICES_MAX_MEMORY_PERCENT)";
    readonly helperMemory: "test services limit reached: a service asks for more memory than one service may have on this computer (raise ROVARA_TEST_SERVICES_MAX_HELPER_MEMORY_MIB)";
};
/** What a run is told when its own plan cannot fit under the ceilings, or a start was stopped by one. Fixed words, no numbers or values from anywhere. */
export declare const TEST_SERVICES_OVER_LIMIT_SENTENCE = "Test services limit reached: this run needs more service containers or memory than this computer allows for test services. Use fewer dependencies, or raise ROVARA_TEST_SERVICES_MAX_CONTAINERS, ROVARA_TEST_SERVICES_MAX_HELPER_MEMORY_MIB or ROVARA_TEST_SERVICES_MAX_MEMORY_PERCENT and restart Rovara";
/** The sentence for a setting that is not a whole number in its range. It names the setting and never the value. */
export declare const testServicesLimitInvalidSentence: (variable: string) => string;
export type TestServicesLimitsResult = {
    ok: true;
    limits: TestServicesLimits;
} | {
    ok: false;
    variable: string;
};
/**
 * The limits from the owner's settings. An unset setting is the default. A set one that is empty, has a sign, a space, a decimal point, a leading zero or letters, or is outside its bounds is NOT clamped or ignored:
 * the answer names the first setting that is wrong, so the install can say so and test services stay unavailable until it is fixed.
 */
export declare function resolveTestServicesLimits(environment: NodeJS.ProcessEnv): TestServicesLimitsResult;
