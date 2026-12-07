import { z } from "zod";
import type { DecisionRisk } from "./decision-cards.js";
import type { EvidenceTrustClass } from "./check-kinds.js";
import type { TestEnvService } from "./test-environment.js";
export declare const TEST_ENV_DEPENDENCY_KINDS: readonly ["database", "cache", "queue", "stream", "object_store", "search", "cloud_api", "model_endpoint", "http_api", "identity", "email", "other"];
export declare const TestEnvDependencyKindSchema: z.ZodEnum<{
    identity: "identity";
    email: "email";
    search: "search";
    other: "other";
    stream: "stream";
    queue: "queue";
    database: "database";
    cache: "cache";
    object_store: "object_store";
    cloud_api: "cloud_api";
    model_endpoint: "model_endpoint";
    http_api: "http_api";
}>;
export type TestEnvDependencyKind = z.infer<typeof TestEnvDependencyKindSchema>;
export declare const TEST_ENV_DEPENDENCY_USED_BY: readonly ["unit", "integration", "e2e", "app_boot"];
export declare const TEST_ENV_DEPENDENCY_RESETS: readonly ["fresh_per_round", "between_checks"];
export declare const TEST_ENV_BACKING_KINDS: readonly ["local", "project_image", "emulated", "test_account", "vendor_test", "fake", "none"];
export declare const TEST_ENV_NONE_REASONS: readonly ["not_supported", "declined", "faked_by_tests"];
/** What a fake does with a request it has no recording for (the same words as the v1 mock's `unmatched`). */
export declare const TEST_ENV_FAKE_UNMATCHED: readonly ["fail", "schema_synth"];
/**
 * The caps of 11.2: how many dependencies an environment holds, and how many a run starts (the company may raise the second, never past the Rovara maximum). `awsServices` is the most services one emulated backing names:
 * the same number a plan allows (`AWS_PLAN_SERVICES_MAX`), so an environment can never name more than its plan carries; it was 24 before the plan went wide, and a body stored with up to 24 still parses. `candidateResources` is the
 * most resources one detected candidate lists.
 */
export declare const TEST_ENV_DEPENDENCY_LIMITS: {
    readonly dependencies: 24;
    readonly started: 12;
    readonly startedMax: 16;
    readonly excludedTests: 64;
    readonly awsServices: 64;
    readonly candidateResources: 24;
    readonly sources: 8;
    readonly connectEnv: 16;
    readonly hostAliases: 4;
    readonly seeds: 8;
};
/** A dependency's own id: `postgres`, `aws-s3`, `payments-api`. */
export declare const TestEnvDependencyIdSchema: z.ZodString;
/** A family: `postgres`, `redis`, `kafka`, `aws:s3`, `aws:sagemaker-runtime`, `http:<host>`. An `http:` family names a host, never an address, a wildcard or a single-label name. */
export declare const FamilyIdSchema: z.ZodString;
export type FamilyId = z.infer<typeof FamilyIdSchema>;
/** `postgres@16`, `valkey@8`, `local-aws@1`: a name and a version, as the image catalog lists them. */
export declare const CatalogIdSchema: z.ZodString;
/** The helper names no backing may use as a catalog entry: they are Rovara's own, started for other reasons. */
export declare const TEST_ENV_HELPER_CATALOG_NAMES: readonly ["local-aws", "fake-server", "test-account-proxy", "dns-helper"];
export declare const catalogIdName: (catalogId: string) => string;
export declare const ProjectImageIdSchema: z.ZodString;
export declare const TestAccountIdSchema: z.ZodString;
export declare const AwsServiceIdSchema: z.ZodString;
export declare const TestEnvRegionSchema: z.ZodString;
export declare const DnsLabelSchema: z.ZodString;
/** Names no dependency may use as an alias on the run's network: they are the helpers' and the system's own. */
export declare const TEST_ENV_RESERVED_ALIASES: readonly ["localhost", "dns", "dns-helper", "proxy", "test-account-proxy", "sinkhole", "rovara", "host", "gateway"];
export declare const EnvNameSchema: z.ZodString;
/** The only placeholders a connection template may hold: each is filled from the run's own values. */
export declare const CONNECT_TEMPLATE_PLACEHOLDERS: readonly ["user", "password", "host", "port", "db", "region", "endpoint"];
export type ConnectTemplateProblem = "shape" | "shell_character" | "placeholder" | "secret_shaped" | "password_literal" | "userinfo" | "host" | "query_secret";
/**
 * Why a connection template is not acceptable, or undefined when it is. A fixed code, never the template's text. A template is one of the run's own placeholders, a `scheme://` address, or a short list of
 * placeholders joined by `:` or `,`. In an address the user information is only `{user}` and `{password}`, the host is only `{host}` or `{endpoint}` (with an optional `{port}`), and a query parameter
 * whose name says it holds a password, token, key or secret holds exactly a placeholder. Nothing in it looks like a key, and no shell or quoting character is allowed.
 */
export declare function connectTemplateProblem(template: string): ConnectTemplateProblem | undefined;
export declare const ConnectTemplateSchema: z.ZodString;
/**
 * A synthetic-data seed: a command the sandbox runs, or a file inside the repository. Same two shapes as the environment's own `data.seeds`.
 * SEED-RISK-1: a command may carry the `lock` the BROKER put on it (seed-script-lock.ts): the hash of the repository's own seed script it runs. The worker re-hashes it from its checkout before every run and refuses
 * on a difference. A lock is not trust by itself (anyone can write one into an edited body): only the broker's own record of the proposal makes a locked seed medium (`verifiedSeeds`). A seed without one parses as before.
 */
export declare const SeedRefSchema: z.ZodUnion<readonly [z.ZodObject<{
    command: z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    lock: z.ZodOptional<z.ZodObject<{
        version: z.ZodLiteral<1>;
        hash: z.ZodString;
        from: z.ZodArray<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    fixturePath: z.ZodString;
}, z.core.$strict>]>;
export type SeedRef = z.infer<typeof SeedRefSchema>;
/** The signature of one seed of one dependency: a command (and its lock's hash, when it has one) or a file. A changed command or lock is another seed. */
export declare function testEnvSeedSignature(dependencyId: string, seed: SeedRef): string;
/** SEED-RISK-1: the seeds the broker checked itself against the repository (signatures, `testEnvSeedSignature`). Absent or empty: every seed command is unchecked. */
export interface TestEnvSeedTrust {
    verifiedSeeds?: ReadonlySet<string> | undefined;
}
/**
 * SEED-RISK-1 condition (c): a seed of `dependencyId` reaches ONLY Rovara's disposable sealed test database: the seeded dependency is a database Rovara starts from its catalog (in every slot), and nothing else the
 * run can reach is outside Rovara: no other dependency backed by anything but catalog software (no test account, project or substitute image, fake or emulator), no pre-prod or auto service, no shared
 * environment, preview or account, and the sandbox tier. Anything else, or a dependency that is not there, is false.
 */
export declare function seedTargetsOnlySealedTestDb(body: {
    tier: string;
    services: ReadonlyArray<{
        mode: string;
    }>;
    accounts: readonly unknown[];
    shared?: unknown;
    preview?: unknown;
    dependencies?: readonly TestEnvDependency[] | undefined;
}, dependencyId: string): boolean;
/** What is carried over from a project's own service definition: names and files, never a password. */
export declare const CatalogConfigSchema: z.ZodObject<{
    database: z.ZodOptional<z.ZodString>;
    user: z.ZodOptional<z.ZodString>;
    extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
    initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type CatalogConfig = z.infer<typeof CatalogConfigSchema>;
/**
 * A company-approved image run in place of the catalog's (4.1.5): its digest, Rovara's digest it replaces, and the approval that allowed it. Without the reference there is no substitute.
 *
 * This schema checks SHAPE only: that the digests differ and that a reference is there. It cannot know the catalog or the approvals, so TS19 and TS40 MUST check, where the entry is used:
 *   1. `catalogDigest` equals the digest of the catalog entry named by the backing's `catalogId` (a substitute that "replaces" some other digest replaces nothing);
 *   2. `approvalRef` resolves to an admin approval record whose catalog id is this backing's `catalogId` and whose two digests are exactly `catalogDigest` and `digest`
 *      (an approval for one image or one digest pair never covers another).
 * Until both checks exist and pass, a substitute image must not be started. Listed in DEFERRED-CHECKS.
 */
export declare const SubstituteImageSchema: z.ZodObject<{
    digest: z.ZodString;
    catalogDigest: z.ZodString;
    approvalRef: z.ZodString;
}, z.core.$strict>;
export type SubstituteImage = z.infer<typeof SubstituteImageSchema>;
export declare const IacSeedRefSchema: z.ZodObject<{
    provider: z.ZodEnum<{
        cloudformation: "cloudformation";
        terraform: "terraform";
        cdk: "cdk";
    }>;
    path: z.ZodString;
}, z.core.$strict>;
/** Where a fake's answers came from (TE-A3, O34): the customer's own, a recording (with the day), or a mock Rovara made at setup or during a task. Rovara's mocks name the stored set (in Rovara by default, or a repo path when the project opted in). */
export declare const TEST_ENV_FAKE_ORIGINS: readonly ["customer", "recorded", "rovara_setup", "rovara_task"];
export declare const TEST_ENV_MOCK_STORES: readonly ["rovara", "repo"];
export declare const FakeMockSetSchema: z.ZodObject<{
    setId: z.ZodString;
    version: z.ZodNumber;
    store: z.ZodEnum<{
        rovara: "rovara";
        repo: "repo";
    }>;
    path: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const FakeProvenanceSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    origin: z.ZodLiteral<"customer">;
    mockSet: z.ZodOptional<z.ZodObject<{
        setId: z.ZodString;
        version: z.ZodNumber;
        store: z.ZodEnum<{
            rovara: "rovara";
            repo: "repo";
        }>;
        path: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    origin: z.ZodLiteral<"recorded">;
    recordedOn: z.ZodString;
    mockSet: z.ZodOptional<z.ZodObject<{
        setId: z.ZodString;
        version: z.ZodNumber;
        store: z.ZodEnum<{
            rovara: "rovara";
            repo: "repo";
        }>;
        path: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    origin: z.ZodLiteral<"rovara_setup">;
    mockSet: z.ZodObject<{
        setId: z.ZodString;
        version: z.ZodNumber;
        store: z.ZodEnum<{
            rovara: "rovara";
            repo: "repo";
        }>;
        path: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    origin: z.ZodLiteral<"rovara_task">;
    mockSet: z.ZodObject<{
        setId: z.ZodString;
        version: z.ZodNumber;
        store: z.ZodEnum<{
            rovara: "rovara";
            repo: "repo";
        }>;
        path: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>], "origin">;
export type FakeProvenance = z.infer<typeof FakeProvenanceSchema>;
/** What runs behind a dependency in check rounds, Prove and nightly. */
export declare const TestEnvBackingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"local">;
    catalogId: z.ZodString;
    config: z.ZodObject<{
        database: z.ZodOptional<z.ZodString>;
        user: z.ZodOptional<z.ZodString>;
        extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
        initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    substituteImage: z.ZodOptional<z.ZodObject<{
        digest: z.ZodString;
        catalogDigest: z.ZodString;
        approvalRef: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"project_image">;
    imageId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"emulated">;
    catalogId: z.ZodString;
    awsServices: z.ZodArray<z.ZodString>;
    region: z.ZodString;
    resources: z.ZodOptional<z.ZodObject<{
        provider: z.ZodEnum<{
            cloudformation: "cloudformation";
            terraform: "terraform";
            cdk: "cdk";
        }>;
        path: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"test_account">;
    accountId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"vendor_test">;
    accountId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"fake">;
    fixtureSetRef: z.ZodString;
    unmatched: z.ZodEnum<{
        fail: "fail";
        schema_synth: "schema_synth";
    }>;
    provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        origin: z.ZodLiteral<"customer">;
        mockSet: z.ZodOptional<z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"recorded">;
        recordedOn: z.ZodString;
        mockSet: z.ZodOptional<z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"rovara_setup">;
        mockSet: z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"rovara_task">;
        mockSet: z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>], "origin">>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"none">;
    reason: z.ZodEnum<{
        faked_by_tests: "faked_by_tests";
        declined: "declined";
        not_supported: "not_supported";
    }>;
    excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>], "kind">;
export type TestEnvBacking = z.infer<typeof TestEnvBackingSchema>;
/** What the coding agent's working sandbox gets when it differs: any backing but a test account or a vendor test mode (the secret exists only in sealed check rounds, 4.0.2). */
export declare const TestEnvWorkingBackingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"local">;
    catalogId: z.ZodString;
    config: z.ZodObject<{
        database: z.ZodOptional<z.ZodString>;
        user: z.ZodOptional<z.ZodString>;
        extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
        initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    substituteImage: z.ZodOptional<z.ZodObject<{
        digest: z.ZodString;
        catalogDigest: z.ZodString;
        approvalRef: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"project_image">;
    imageId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"emulated">;
    catalogId: z.ZodString;
    awsServices: z.ZodArray<z.ZodString>;
    region: z.ZodString;
    resources: z.ZodOptional<z.ZodObject<{
        provider: z.ZodEnum<{
            cloudformation: "cloudformation";
            terraform: "terraform";
            cdk: "cdk";
        }>;
        path: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"fake">;
    fixtureSetRef: z.ZodString;
    unmatched: z.ZodEnum<{
        fail: "fail";
        schema_synth: "schema_synth";
    }>;
    provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        origin: z.ZodLiteral<"customer">;
        mockSet: z.ZodOptional<z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"recorded">;
        recordedOn: z.ZodString;
        mockSet: z.ZodOptional<z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"rovara_setup">;
        mockSet: z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"rovara_task">;
        mockSet: z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>], "origin">>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"none">;
    reason: z.ZodEnum<{
        faked_by_tests: "faked_by_tests";
        declined: "declined";
        not_supported: "not_supported";
    }>;
    excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>], "kind">;
/** Used when the backing cannot start: only a fake or none. A fallback to real software or to a test account is not a thing. */
export declare const TestEnvFallbackSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"fake">;
    fixtureSetRef: z.ZodString;
    unmatched: z.ZodEnum<{
        fail: "fail";
        schema_synth: "schema_synth";
    }>;
    provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        origin: z.ZodLiteral<"customer">;
        mockSet: z.ZodOptional<z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"recorded">;
        recordedOn: z.ZodString;
        mockSet: z.ZodOptional<z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"rovara_setup">;
        mockSet: z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        origin: z.ZodLiteral<"rovara_task">;
        mockSet: z.ZodObject<{
            setId: z.ZodString;
            version: z.ZodNumber;
            store: z.ZodEnum<{
                rovara: "rovara";
                repo: "repo";
            }>;
            path: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>], "origin">>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"none">;
    reason: z.ZodEnum<{
        faked_by_tests: "faked_by_tests";
        declined: "declined";
        not_supported: "not_supported";
    }>;
    excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>], "kind">;
export declare const TestEnvDependencySchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    kind: z.ZodEnum<{
        identity: "identity";
        email: "email";
        search: "search";
        other: "other";
        stream: "stream";
        queue: "queue";
        database: "database";
        cache: "cache";
        object_store: "object_store";
        cloud_api: "cloud_api";
        model_endpoint: "model_endpoint";
        http_api: "http_api";
    }>;
    family: z.ZodString;
    found: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        path: z.ZodString;
        line: z.ZodNumber;
    }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>>;
    usedBy: z.ZodArray<z.ZodEnum<{
        unit: "unit";
        e2e: "e2e";
        integration: "integration";
        app_boot: "app_boot";
    }>>;
    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"local">;
        catalogId: z.ZodString;
        config: z.ZodObject<{
            database: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        substituteImage: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            catalogDigest: z.ZodString;
            approvalRef: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_image">;
        imageId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"emulated">;
        catalogId: z.ZodString;
        awsServices: z.ZodArray<z.ZodString>;
        region: z.ZodString;
        resources: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"test_account">;
        accountId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"vendor_test">;
        accountId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">;
    workingBacking: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"local">;
        catalogId: z.ZodString;
        config: z.ZodObject<{
            database: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        substituteImage: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            catalogDigest: z.ZodString;
            approvalRef: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_image">;
        imageId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"emulated">;
        catalogId: z.ZodString;
        awsServices: z.ZodArray<z.ZodString>;
        region: z.ZodString;
        resources: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">>;
    fallback: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">>;
    config: z.ZodOptional<z.ZodObject<{
        endpointName: z.ZodOptional<z.ZodString>;
        model: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            mode: z.ZodLiteral<"canned">;
            origin: z.ZodEnum<{
                recorded: "recorded";
                hand_written: "hand_written";
            }>;
            fixtureSetRef: z.ZodString;
            recordedOn: z.ZodOptional<z.ZodString>;
            unmatched: z.ZodEnum<{
                fail: "fail";
                made_up: "made_up";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            mode: z.ZodLiteral<"stand_in">;
            schema: z.ZodObject<{
                response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>;
            memoryMiB: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            mode: z.ZodLiteral<"image">;
            imageId: z.ZodString;
            architecture: z.ZodEnum<{
                arm64: "arm64";
                x86_64: "x86_64";
            }>;
            memoryMiB: z.ZodNumber;
            modelArchiveDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "mode">>;
    }, z.core.$strict>>;
    connect: z.ZodObject<{
        env: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            template: z.ZodString;
        }, z.core.$strict>>;
        hostAliases: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        lock: z.ZodOptional<z.ZodObject<{
            version: z.ZodLiteral<1>;
            hash: z.ZodString;
            from: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        fixturePath: z.ZodString;
    }, z.core.$strict>]>>;
    reset: z.ZodEnum<{
        fresh_per_round: "fresh_per_round";
        between_checks: "between_checks";
    }>;
}, z.core.$strict>;
export type TestEnvDependency = z.infer<typeof TestEnvDependencySchema>;
/** How many helpers a run starts: one for each local, project-image and fake backing, one shared by all emulated ones, and one proxy when any test account or vendor test mode is used. A fallback starts nothing until it is used. */
export declare function testEnvStartedCount(dependencies: readonly TestEnvDependency[]): number;
/** The run caps a company may set: only the number of helpers started is part of this contract. Raising it is less safe. */
export interface TestEnvRunCaps {
    maxStarted: number;
}
export declare const TEST_ENV_DEFAULT_RUN_CAPS: TestEnvRunCaps;
/** The list schema for a given cap on helpers started (the default is 12; a company may lock lower or raise to 16). */
export declare function testEnvDependenciesSchemaFor(caps: TestEnvRunCaps): z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    kind: z.ZodEnum<{
        identity: "identity";
        email: "email";
        search: "search";
        other: "other";
        stream: "stream";
        queue: "queue";
        database: "database";
        cache: "cache";
        object_store: "object_store";
        cloud_api: "cloud_api";
        model_endpoint: "model_endpoint";
        http_api: "http_api";
    }>;
    family: z.ZodString;
    found: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        path: z.ZodString;
        line: z.ZodNumber;
    }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>>;
    usedBy: z.ZodArray<z.ZodEnum<{
        unit: "unit";
        e2e: "e2e";
        integration: "integration";
        app_boot: "app_boot";
    }>>;
    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"local">;
        catalogId: z.ZodString;
        config: z.ZodObject<{
            database: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        substituteImage: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            catalogDigest: z.ZodString;
            approvalRef: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_image">;
        imageId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"emulated">;
        catalogId: z.ZodString;
        awsServices: z.ZodArray<z.ZodString>;
        region: z.ZodString;
        resources: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"test_account">;
        accountId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"vendor_test">;
        accountId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">;
    workingBacking: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"local">;
        catalogId: z.ZodString;
        config: z.ZodObject<{
            database: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        substituteImage: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            catalogDigest: z.ZodString;
            approvalRef: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_image">;
        imageId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"emulated">;
        catalogId: z.ZodString;
        awsServices: z.ZodArray<z.ZodString>;
        region: z.ZodString;
        resources: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">>;
    fallback: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">>;
    config: z.ZodOptional<z.ZodObject<{
        endpointName: z.ZodOptional<z.ZodString>;
        model: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            mode: z.ZodLiteral<"canned">;
            origin: z.ZodEnum<{
                recorded: "recorded";
                hand_written: "hand_written";
            }>;
            fixtureSetRef: z.ZodString;
            recordedOn: z.ZodOptional<z.ZodString>;
            unmatched: z.ZodEnum<{
                fail: "fail";
                made_up: "made_up";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            mode: z.ZodLiteral<"stand_in">;
            schema: z.ZodObject<{
                response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>;
            memoryMiB: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            mode: z.ZodLiteral<"image">;
            imageId: z.ZodString;
            architecture: z.ZodEnum<{
                arm64: "arm64";
                x86_64: "x86_64";
            }>;
            memoryMiB: z.ZodNumber;
            modelArchiveDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "mode">>;
    }, z.core.$strict>>;
    connect: z.ZodObject<{
        env: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            template: z.ZodString;
        }, z.core.$strict>>;
        hostAliases: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        lock: z.ZodOptional<z.ZodObject<{
            version: z.ZodLiteral<1>;
            hash: z.ZodString;
            from: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        fixturePath: z.ZodString;
    }, z.core.$strict>]>>;
    reset: z.ZodEnum<{
        fresh_per_round: "fresh_per_round";
        between_checks: "between_checks";
    }>;
}, z.core.$strict>>;
export declare const TestEnvDependenciesSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    kind: z.ZodEnum<{
        identity: "identity";
        email: "email";
        search: "search";
        other: "other";
        stream: "stream";
        queue: "queue";
        database: "database";
        cache: "cache";
        object_store: "object_store";
        cloud_api: "cloud_api";
        model_endpoint: "model_endpoint";
        http_api: "http_api";
    }>;
    family: z.ZodString;
    found: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        path: z.ZodString;
        line: z.ZodNumber;
    }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>>;
    usedBy: z.ZodArray<z.ZodEnum<{
        unit: "unit";
        e2e: "e2e";
        integration: "integration";
        app_boot: "app_boot";
    }>>;
    backing: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"local">;
        catalogId: z.ZodString;
        config: z.ZodObject<{
            database: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        substituteImage: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            catalogDigest: z.ZodString;
            approvalRef: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_image">;
        imageId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"emulated">;
        catalogId: z.ZodString;
        awsServices: z.ZodArray<z.ZodString>;
        region: z.ZodString;
        resources: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"test_account">;
        accountId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"vendor_test">;
        accountId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">;
    workingBacking: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"local">;
        catalogId: z.ZodString;
        config: z.ZodObject<{
            database: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        substituteImage: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            catalogDigest: z.ZodString;
            approvalRef: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"project_image">;
        imageId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"emulated">;
        catalogId: z.ZodString;
        awsServices: z.ZodArray<z.ZodString>;
        region: z.ZodString;
        resources: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">>;
    fallback: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"fake">;
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
        provenance: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            origin: z.ZodLiteral<"customer">;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"recorded">;
            recordedOn: z.ZodString;
            mockSet: z.ZodOptional<z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_setup">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            origin: z.ZodLiteral<"rovara_task">;
            mockSet: z.ZodObject<{
                setId: z.ZodString;
                version: z.ZodNumber;
                store: z.ZodEnum<{
                    rovara: "rovara";
                    repo: "repo";
                }>;
                path: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
        }, z.core.$strict>], "origin">>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"none">;
        reason: z.ZodEnum<{
            faked_by_tests: "faked_by_tests";
            declined: "declined";
            not_supported: "not_supported";
        }>;
        excludedTests: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>], "kind">>;
    config: z.ZodOptional<z.ZodObject<{
        endpointName: z.ZodOptional<z.ZodString>;
        model: z.ZodOptional<z.ZodDiscriminatedUnion<[z.ZodObject<{
            mode: z.ZodLiteral<"canned">;
            origin: z.ZodEnum<{
                recorded: "recorded";
                hand_written: "hand_written";
            }>;
            fixtureSetRef: z.ZodString;
            recordedOn: z.ZodOptional<z.ZodString>;
            unmatched: z.ZodEnum<{
                fail: "fail";
                made_up: "made_up";
            }>;
        }, z.core.$strict>, z.ZodObject<{
            mode: z.ZodLiteral<"stand_in">;
            schema: z.ZodObject<{
                response: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                request: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>;
            memoryMiB: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            mode: z.ZodLiteral<"image">;
            imageId: z.ZodString;
            architecture: z.ZodEnum<{
                arm64: "arm64";
                x86_64: "x86_64";
            }>;
            memoryMiB: z.ZodNumber;
            modelArchiveDigest: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>], "mode">>;
    }, z.core.$strict>>;
    connect: z.ZodObject<{
        env: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            template: z.ZodString;
        }, z.core.$strict>>;
        hostAliases: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        lock: z.ZodOptional<z.ZodObject<{
            version: z.ZodLiteral<1>;
            hash: z.ZodString;
            from: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        fixturePath: z.ZodString;
    }, z.core.$strict>]>>;
    reset: z.ZodEnum<{
        fresh_per_round: "fresh_per_round";
        between_checks: "between_checks";
    }>;
}, z.core.$strict>>;
/** The dependency fields whose change is a less-safe change (a second person and a fresh sign-in), added to the environment's own list (`TEST_ENV_LESS_SAFE_FIELDS`) when the body is wired. */
export declare const TEST_ENV_DEPENDENCY_LESS_SAFE_FIELDS: readonly ["test_account", "project_image", "substitute_image", "schema_synth", "none_excluded_tests", "dependency_seed", "run_cap_raised"];
export type TestEnvDependencyLessSafeField = (typeof TEST_ENV_DEPENDENCY_LESS_SAFE_FIELDS)[number];
/**
 * The less-safe fields this change turns on, against the dependencies before it (none: the first proposal, where every less-safe use is a change). A use already there and unchanged is not a change;
 * a raised run cap is. Pure and deterministic, so the card and the server agree.
 */
export declare function testEnvDependencyLessSafeChanges(previous: readonly TestEnvDependency[] | undefined, next: readonly TestEnvDependency[], caps?: {
    previous?: TestEnvRunCaps;
    next?: TestEnvRunCaps;
}, verifiedNext?: ReadonlySet<string>): TestEnvDependencyLessSafeField[];
/** The risk the dependencies add to the `approve_test_env` card: high for any test account, project image, company-approved substitute image or excluded tests; medium otherwise. No model output sets it. */
export declare function testEnvDependencyApprovalRisk(dependencies: readonly TestEnvDependency[], verified?: ReadonlySet<string>): DecisionRisk;
/** What a pre-prod service pointed at. It moves into a test account, which a person creates and a second person approves; the converted dependency names the account it expects. */
export interface LegacyPreprodTarget {
    url?: string | undefined;
    endpointArn?: string | undefined;
    roleArn?: string | undefined;
    region: string;
}
export type LegacyServiceConversion = {
    ok: true;
    dependency: TestEnvDependency;
    movedPreprod?: LegacyPreprodTarget & {
        accountId: string;
    };
} | {
    ok: false;
    reason: "not_an_aws_host" | "invalid";
};
/** A dependency id made from a name: lower case, runs of other characters as one hyphen, at most 40 characters; a name with nothing usable gets `dep-` and eight characters of its hash. */
export declare const testEnvDependencyIdFromName: (name: string) => string;
/** The service an AWS endpoint host names: `dynamodb.<region>.amazonaws.com` and `sts.amazonaws.com` are `dynamodb` and `sts`; `runtime.sagemaker.<region>...` is `sagemaker-runtime`. Anything else (dual-stack, FIPS, a made-up name) is undefined. */
export declare function awsServiceOfHost(host: string): string | undefined;
/**
 * One v1 service as a dependency. A pre-prod service has the test-account backing and an account id made from its name; its target is returned in `movedPreprod` for whoever creates that account. `auto`
 * becomes a test account with a fake fallback; a mock becomes a fake. Anything that cannot be read as a valid dependency is refused, never guessed.
 */
export declare function testEnvServiceToDependency(service: TestEnvService, taken?: ReadonlySet<string>): LegacyServiceConversion;
export type LegacyServicesConversion = {
    ok: true;
    dependencies: TestEnvDependency[];
    movedPreprod: Array<LegacyPreprodTarget & {
        accountId: string;
    }>;
} | {
    ok: false;
    reason: "not_an_aws_host" | "invalid";
    serviceName: string;
};
/** The whole `services` list of an approved v1 environment as dependencies, in order. The first service that cannot be read stops it (the name is returned; its text is not). */
export declare function testEnvServicesToDependencies(services: readonly TestEnvService[]): LegacyServicesConversion;
/**
 * The dependencies of an environment, from whichever shape it was stored in: its `dependencies` when it has them, otherwise its v1 `services` converted. An environment with both is refused (it would
 * have two answers), and so is a v1 service that cannot be read.
 */
export declare function readTestEnvDependencies(environment: {
    services: readonly TestEnvService[];
    dependencies?: readonly TestEnvDependency[] | undefined;
}): LegacyServicesConversion | {
    ok: false;
    reason: "both_shapes";
    serviceName: "";
};
/**
 * The trust class a backing earns, under the owner's words. Real: software, an image, a test account or a vendor's test mode answered. Recorded: a fake whose set the broker's FIXTURE STORE says is a recording with its
 * day (`set`, the same facts `pinnedFakeOf` puts in the evidence). Simulated: Rovara local AWS, the customer's fake, a fake whose set the store does not vouch for, and a test that fakes the dependency itself. Made by
 * Rovara: a fake Rovara made at setup or during a task. Nothing behind a dependency says no more than Simulated. A recording is never Real.
 * The plan's own `provenance` can only make a fake weaker (Made by Rovara), never Recorded: "recorded" comes from the store alone, so the plan and the evidence always agree (review L1; a broker test checks every
 * combination against `pinnedFakeOf` and `evidenceDependencyLabelFor`).
 */
export declare function testEnvBackingTrustClass(backing: TestEnvBacking, set?: {
    origin?: unknown;
    recordedAt?: unknown;
}): EvidenceTrustClass;
