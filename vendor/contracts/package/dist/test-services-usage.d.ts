import { z } from "zod";
export declare const TEST_SERVICES_USAGE_SCHEMA_VERSION = 1;
/** The key under which a candidate check's (a preparation's) usage record rides in its result. */
export declare const TEST_SERVICES_USAGE_RESULT_KEY = "testServicesUsage";
/** The artifact a task's run saves its cumulative usage record under after every sealed round (the newest post stands: the broker's callback keeps it replaceable). The broker reads it back for the proof and the pull request. */
export declare const TEST_SERVICES_USAGE_ARTIFACT = "test-services-usage.json";
/** Why a dependency is not healthy, in fixed words (never the runtime's own error text). */
export declare const TEST_SERVICES_START_FAILURES: readonly ["pull_failed", "start_failed", "not_healthy", "seed_failed", "reset_failed"];
export type TestServicesStartFailure = (typeof TEST_SERVICES_START_FAILURES)[number];
export declare const TEST_SERVICES_USAGE_LIMITS: {
    readonly dependencies: 16;
    readonly unknownDomains: 50;
    readonly count: 1000000000;
    readonly startMs: 86400000;
    readonly resets: 100000;
};
/**
 * A registrable domain (`example-pay.com`): a host of at least two labels that cannot be read as an address, and that does not look like a secret. A DNS name arrives lower-cased, so the secret check also reads it in
 * upper case (a lower-cased access key id would otherwise pass: TS-SEAL-1).
 */
export declare const RegistrableDomainSchema: z.ZodString;
export declare const TestServicesDependencyUsageSchema: z.ZodObject<{
    id: z.ZodString;
    started: z.ZodBoolean;
    healthy: z.ZodBoolean;
    startMs: z.ZodNumber;
    resetCount: z.ZodNumber;
    failure: z.ZodOptional<z.ZodEnum<{
        start_failed: "start_failed";
        pull_failed: "pull_failed";
        not_healthy: "not_healthy";
        seed_failed: "seed_failed";
        reset_failed: "reset_failed";
    }>>;
}, z.core.$strict>;
export type TestServicesDependencyUsage = z.infer<typeof TestServicesDependencyUsageSchema>;
/** An AWS service key as the emulator's ledger names it (`s3`, `sqs`, `dynamodb`): a short fixed-looking word. */
export declare const AwsServiceKeySchema: z.ZodString;
/** An AWS operation name (`PutObject`, `SendMessage`): an upper camel case word. A path, a method or any other text the program chose is not one. */
export declare const AwsOperationNameSchema: z.ZodString;
/**
 * `services` is the most a record lists. `narrowServices` and no `outOfPlan` are what a record keeps when its plan did NOT use `TEST_SERVICES_AWS_ALL_SERVICES_FEATURE` (the worker's `reduceAwsUsage`): a broker from before
 * that feature parses a usage record strictly (at most 24 services, no `outOfPlan`), and such a plan only ever goes to workers its broker could read the record of.
 */
export declare const TEST_SERVICES_AWS_USAGE_LIMITS: {
    readonly services: 64;
    readonly narrowServices: 24;
    readonly unsupportedOperations: 30;
    readonly heavyFunctions: 16;
};
/**
 * Why a Lambda function is not run by Rovara local AWS itself, in fixed words (never the repository's own text): `image` (a container image), `runtime` (a runtime the emulator does not run), `native-code` (compiled
 * code the emulator cannot load), `x86-native` (x86-only native code on an Arm host), `unchecked` (the function could not be looked at), `timeout-over-28s` (it is allowed to run longer than the emulator waits).
 */
export declare const TEST_SERVICES_HEAVY_FUNCTION_REASONS: readonly ["image", "runtime", "native-code", "x86-native", "unchecked", "timeout-over-28s"];
export type TestServicesHeavyFunctionReason = (typeof TEST_SERVICES_HEAVY_FUNCTION_REASONS)[number];
/** The words each reason reads as in a sentence (a person reads these on the Prove report, the pull request and the Evidence tab). */
export declare const TEST_SERVICES_HEAVY_FUNCTION_REASON_WORDS: Readonly<Record<TestServicesHeavyFunctionReason, string>>;
/**
 * A Lambda function name as AWS allows it: letters, digits, hyphens and underscores, at most 64. Not one that reads as a secret: an access key id in either case, or one unbroken run of 32 or more letters and digits (a
 * token). The general long-run rule of `looksLikeSecretValue` is not used as it is, because it counts `-` and `_` as part of the run and would refuse an ordinary long name such as `payments-prod-process-order-handler`.
 */
export declare const AwsFunctionNameSchema: z.ZodString;
export declare const AwsHeavyFunctionSchema: z.ZodObject<{
    name: z.ZodString;
    reason: z.ZodEnum<{
        runtime: "runtime";
        unchecked: "unchecked";
        image: "image";
        "native-code": "native-code";
        "x86-native": "x86-native";
        "timeout-over-28s": "timeout-over-28s";
    }>;
}, z.core.$strict>;
export type AwsHeavyFunction = z.infer<typeof AwsHeavyFunctionSchema>;
/**
 * One service of the ledger. `outOfPlan` is how many of its `calls` were to a service the plan did not name (the emulator serves every service, so the code can call one the plan left out): all of them or none.
 * Absent on a record made before the field existed, and on every record of a plan that did not use the all-services feature (the same as 0 when the service is in the plan; the verdict also compares the plan itself).
 */
export declare const AwsServiceUsageSchema: z.ZodObject<{
    service: z.ZodString;
    calls: z.ZodNumber;
    unsupported: z.ZodNumber;
    outOfPlan: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
/**
 * Slice 2: what Rovara local AWS's request ledger said about a run (`GET /_rovara/ledger/summary`): calls per AWS service, and the operations the emulator does not offer. Present only when an emulator ran. Counts follow the
 * record's bucketing rule (`bucketCount`: 1, 2 to 5, 6 to 20, 21 or more, each shown as its lower bound), and a name is shown only when it is a service key or an operation name the program could not have used to carry a
 * value (the worker's `reduceAwsUsage`); every other call is counted in `otherCalls` and `otherUnsupported` and named nowhere. Never fed back to the agent or a model.
 */
export declare const TestServicesAwsUsageSchema: z.ZodObject<{
    ledger: z.ZodEnum<{
        read: "read";
        unreadable: "unreadable";
        flooded: "flooded";
    }>;
    services: z.ZodArray<z.ZodObject<{
        service: z.ZodString;
        calls: z.ZodNumber;
        unsupported: z.ZodNumber;
        outOfPlan: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    unsupportedOperations: z.ZodArray<z.ZodObject<{
        service: z.ZodString;
        operation: z.ZodString;
        count: z.ZodNumber;
    }, z.core.$strict>>;
    otherCalls: z.ZodNumber;
    otherUnsupported: z.ZodNumber;
    heavyFunctions: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        reason: z.ZodEnum<{
            runtime: "runtime";
            unchecked: "unchecked";
            image: "image";
            "native-code": "native-code";
            "x86-native": "x86-native";
            "timeout-over-28s": "timeout-over-28s";
        }>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type TestServicesAwsUsage = z.infer<typeof TestServicesAwsUsageSchema>;
/**
 * Slice 3: what one fake server's request ledger said about a run. A fake is Rovara's own code answering from a reviewed set, but WHICH requests it was asked is the program's choice, so every count is a coarse bucket (the
 * worker's `bucketCount`) like the other counts of this record, and nothing the program sent (a path, a host, a header, a body) is in it. `ledger: "read"` only when the fake was still running when the round ended, its
 * ledger parsed without a malformed line and was not past its bound (the fake's ledger rules, `parseFakeLedger`); anything else is `unreadable` with every count zero: never "no calls".
 */
export declare const TestServicesFakeUsageSchema: z.ZodObject<{
    id: z.ZodString;
    ledger: z.ZodEnum<{
        read: "read";
        unreadable: "unreadable";
    }>;
    matched: z.ZodNumber;
    unmatched: z.ZodNumber;
    synthesized: z.ZodNumber;
    faults: z.ZodNumber;
    foreign: z.ZodNumber;
}, z.core.$strict>;
export type TestServicesFakeUsage = z.infer<typeof TestServicesFakeUsageSchema>;
export declare const TestServicesUsageRecordSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    dependencies: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        started: z.ZodBoolean;
        healthy: z.ZodBoolean;
        startMs: z.ZodNumber;
        resetCount: z.ZodNumber;
        failure: z.ZodOptional<z.ZodEnum<{
            start_failed: "start_failed";
            pull_failed: "pull_failed";
            not_healthy: "not_healthy";
            seed_failed: "seed_failed";
            reset_failed: "reset_failed";
        }>>;
    }, z.core.$strict>>;
    unknownCalls: z.ZodObject<{
        domains: z.ZodArray<z.ZodObject<{
            domain: z.ZodString;
            count: z.ZodNumber;
        }, z.core.$strict>>;
        otherCount: z.ZodNumber;
    }, z.core.$strict>;
    aws: z.ZodOptional<z.ZodObject<{
        ledger: z.ZodEnum<{
            read: "read";
            unreadable: "unreadable";
            flooded: "flooded";
        }>;
        services: z.ZodArray<z.ZodObject<{
            service: z.ZodString;
            calls: z.ZodNumber;
            unsupported: z.ZodNumber;
            outOfPlan: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        unsupportedOperations: z.ZodArray<z.ZodObject<{
            service: z.ZodString;
            operation: z.ZodString;
            count: z.ZodNumber;
        }, z.core.$strict>>;
        otherCalls: z.ZodNumber;
        otherUnsupported: z.ZodNumber;
        heavyFunctions: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            reason: z.ZodEnum<{
                runtime: "runtime";
                unchecked: "unchecked";
                image: "image";
                "native-code": "native-code";
                "x86-native": "x86-native";
                "timeout-over-28s": "timeout-over-28s";
            }>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    fakes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        ledger: z.ZodEnum<{
            read: "read";
            unreadable: "unreadable";
        }>;
        matched: z.ZodNumber;
        unmatched: z.ZodNumber;
        synthesized: z.ZodNumber;
        faults: z.ZodNumber;
        foreign: z.ZodNumber;
    }, z.core.$strict>>>;
    seedFiles: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        path: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type TestServicesUsageRecord = z.infer<typeof TestServicesUsageRecordSchema>;
/** How many calls went to a name no dependency of the run answers (shown names and hidden ones together). */
export declare function testServicesUnknownCallCount(record: TestServicesUsageRecord): number;
/** The ids of the dependencies that did not start healthy: what the Prove step "start dependencies" fails on. */
export declare function testServicesUnhealthy(record: TestServicesUsageRecord): string[];
/** Why the AWS usage of a run with an emulator is not clean: in the order they are decided. */
export declare const TEST_SERVICES_AWS_USAGE_PROBLEMS: readonly ["not_checked", "flooded", "out_of_plan", "unsupported"];
export type TestServicesAwsUsageProblem = (typeof TEST_SERVICES_AWS_USAGE_PROBLEMS)[number];
/** The fixed words for each problem (a person reads these on the Prove report, the pull request and the Evidence tab). */
export declare const TEST_SERVICES_AWS_USAGE_WORDS: Readonly<Record<TestServicesAwsUsageProblem, string>>;
export type TestServicesAwsUsageVerdict = {
    ok: true;
} | {
    ok: false;
    problem: TestServicesAwsUsageProblem; /** The service keys outside the plan (out_of_plan only; keys that are not shown are not here). */
    services: string[];
};
/**
 * Whether the record's AWS usage is clean for a run whose emulator was planned for `planned` services. NOT clean, and never read as a quiet pass, when: the record has no `aws` facts (the ledger was not read at all),
 * the ledger was unreadable or flooded, the code called a service outside the plan (or one the record does not name), or called an operation the emulator does not offer. Call it only when the plan has an emulated entry.
 */
export declare function testServicesAwsUsageVerdict(usage: TestServicesUsageRecord | undefined, planned: readonly string[]): TestServicesAwsUsageVerdict;
/**
 * The evidence sentence of one heavy function, in fixed words and the function's own name (which passed `AwsFunctionNameSchema`). While there is no function runner (`runnerAvailable` false):
 * "Lambda function <name> was not run locally (<reason>); the function runner is not available yet". Once there is one: "Lambda function <name> ran in the Rovara function runner (<reason>)".
 */
export declare function awsHeavyFunctionEvidenceLine(entry: AwsHeavyFunction, options?: {
    runnerAvailable?: boolean;
}): string;
/** The sentences for a record's heavy functions (none when the record has none, its ledger was not read, or it is an older record). */
export declare function awsHeavyFunctionEvidenceLines(usage: TestServicesAwsUsage | undefined, options?: {
    runnerAvailable?: boolean;
}): string[];
/** Why the usage of the planned fakes is not clean: in the order they are decided. */
export declare const TEST_SERVICES_FAKE_USAGE_PROBLEMS: readonly ["not_checked", "foreign", "unmatched"];
export type TestServicesFakeUsageProblem = (typeof TEST_SERVICES_FAKE_USAGE_PROBLEMS)[number];
/** The fixed words for each problem (a person reads these on the Prove report, the pull request and the Evidence tab). */
export declare const TEST_SERVICES_FAKE_USAGE_WORDS: Readonly<Record<TestServicesFakeUsageProblem, string>>;
export type TestServicesFakeUsageVerdict = {
    ok: true;
} | {
    ok: false;
    problem: TestServicesFakeUsageProblem; /** The planned fakes the problem is about, by id. */
    ids: string[];
};
/**
 * Whether the record's usage of the fakes the plan started is clean. NOT clean, and never a quiet pass, when: the record has no row for a planned fake or its ledger was not read, a call came from an address that is not the
 * check sandbox, or a request nothing in the set matched (policy `fail`: the test that made it failed, and this keeps the result from reading as a clean run). Call it only when the plan has a fake.
 */
export declare function testServicesFakeUsageVerdict(usage: TestServicesUsageRecord | undefined, plannedFakeIds: readonly string[]): TestServicesFakeUsageVerdict;
