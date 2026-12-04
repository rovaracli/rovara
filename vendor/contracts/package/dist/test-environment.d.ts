import { z } from "zod";
import type { DecisionRisk } from "./decision-cards.js";
import { type TestEnvSeedTrust } from "./test-env-dependency.js";
export { TestEnvValueSourceSchema, type TestEnvValueSource } from "./test-env-value-source.js";
export declare const TEST_ENV_TIERS: readonly ["sandbox", "preview", "shared"];
export declare const TestEnvTierSchema: z.ZodEnum<{
    sandbox: "sandbox";
    preview: "preview";
    shared: "shared";
}>;
export type TestEnvTier = z.infer<typeof TestEnvTierSchema>;
/** Round budget: the whole check round's time limit, set by the approved environment (was the fixed 30 minutes). */
export declare const TEST_ENV_ROUND_BUDGET_MIN: {
    readonly default: 30;
    readonly min: 30;
    readonly max: 120;
};
export declare const TEST_ENV_SELECTION_METHODS: readonly ["coverage_map", "import_graph", "declared", "full"];
/** The placeholder a per-check `selectArgs` template holds exactly once: the selected tests are put there, so Rovara never rewrites the customer's own command. */
export declare const TEST_ENV_SELECT_PLACEHOLDER = "{tests}";
export declare const TestEnvCheckSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    command: z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    kind: z.ZodEnum<{
        other: "other";
        build: "build";
        security: "security";
        test: "test";
        lint: "lint";
        typecheck: "typecheck";
        migration: "migration";
        smoke: "smoke";
    }>;
    reportPath: z.ZodOptional<z.ZodString>;
    coveragePath: z.ZodOptional<z.ZodString>;
    sarifPath: z.ZodOptional<z.ZodString>;
    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strict>;
export type TestEnvCheck = z.infer<typeof TestEnvCheckSchema>;
export declare const TEST_ENV_SERVICE_KINDS: readonly ["sagemaker_runtime", "http", "aws_api"];
export declare const TEST_ENV_SERVICE_MODES: readonly ["auto", "preprod", "mock"];
/** What a mock does with a request it has no recording for. `fail` (the default) answers 500 and the case fails; `schema_synth` is less safe and is always counted in the evidence. */
export declare const TEST_ENV_UNMATCHED: readonly ["fail", "schema_synth"];
export declare const TestEnvServiceSchema: z.ZodObject<{
    name: z.ZodString;
    kind: z.ZodEnum<{
        sagemaker_runtime: "sagemaker_runtime";
        http: "http";
        aws_api: "aws_api";
    }>;
    match: z.ZodObject<{
        host: z.ZodOptional<z.ZodString>;
        endpointName: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    mode: z.ZodEnum<{
        auto: "auto";
        preprod: "preprod";
        mock: "mock";
    }>;
    preprod: z.ZodOptional<z.ZodObject<{
        url: z.ZodOptional<z.ZodString>;
        endpointArn: z.ZodOptional<z.ZodString>;
        roleArn: z.ZodOptional<z.ZodString>;
        region: z.ZodString;
    }, z.core.$strict>>;
    mock: z.ZodOptional<z.ZodObject<{
        fixtureSetRef: z.ZodString;
        schemaRef: z.ZodString;
        unmatched: z.ZodEnum<{
            fail: "fail";
            schema_synth: "schema_synth";
        }>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestEnvService = z.infer<typeof TestEnvServiceSchema>;
export declare const TEST_ENV_PROVISIONERS: readonly ["seed_command", "cognito_test_pool", "http_hook", "registered"];
/** Account provisioners that make a fresh account for the round and delete it after (run-scoped): the only ones a video or trace may be kept for. */
export declare const TEST_ENV_RUN_SCOPED_PROVISIONERS: readonly ["seed_command", "cognito_test_pool", "http_hook"];
export declare function provisionerIsRunScoped(provisioner: (typeof TEST_ENV_PROVISIONERS)[number]): boolean;
export declare const TestEnvAccountSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    profileId: z.ZodString;
    provisioner: z.ZodLiteral<"seed_command">;
    command: z.ZodObject<{
        cwd: z.ZodString;
        executable: z.ZodString;
        args: z.ZodArray<z.ZodString>;
        timeoutSeconds: z.ZodNumber;
        env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
        secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    profileId: z.ZodString;
    provisioner: z.ZodLiteral<"cognito_test_pool">;
    userPoolId: z.ZodString;
    region: z.ZodString;
    roleArn: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    profileId: z.ZodString;
    provisioner: z.ZodLiteral<"http_hook">;
    createUrl: z.ZodString;
    deleteUrl: z.ZodString;
    tokenSecretName: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    profileId: z.ZodString;
    provisioner: z.ZodLiteral<"registered">;
    registryProfileId: z.ZodString;
}, z.core.$strict>], "provisioner">;
export type TestEnvAccount = z.infer<typeof TestEnvAccountSchema>;
export declare const TEST_ENV_PREVIEW_PROVIDERS: readonly ["cdk", "cloudformation", "terraform", "script"];
export declare const TEST_ENV_PREVIEW_TTL_HOURS_MAX = 24;
export declare const TestEnvironmentBodySchema: z.ZodObject<{
    tier: z.ZodEnum<{
        sandbox: "sandbox";
        preview: "preview";
        shared: "shared";
    }>;
    repos: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        setupCommands: z.ZodArray<z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
        checks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            kind: z.ZodEnum<{
                other: "other";
                build: "build";
                security: "security";
                test: "test";
                lint: "lint";
                typecheck: "typecheck";
                migration: "migration";
                smoke: "smoke";
            }>;
            reportPath: z.ZodOptional<z.ZodString>;
            coveragePath: z.ZodOptional<z.ZodString>;
            sarifPath: z.ZodOptional<z.ZodString>;
            selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    roundBudgetMin: z.ZodNumber;
    selection: z.ZodObject<{
        method: z.ZodEnum<{
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
            full: "full";
        }>;
        declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
            glob: z.ZodString;
            tests: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>>;
        alwaysRun: z.ZodArray<z.ZodString>;
        fullSuiteOn: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    nightly: z.ZodObject<{
        enabled: z.ZodBoolean;
        cronUtc: z.ZodString;
        branch: z.ZodString;
    }, z.core.$strict>;
    services: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        kind: z.ZodEnum<{
            sagemaker_runtime: "sagemaker_runtime";
            http: "http";
            aws_api: "aws_api";
        }>;
        match: z.ZodObject<{
            host: z.ZodOptional<z.ZodString>;
            endpointName: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        mode: z.ZodEnum<{
            auto: "auto";
            preprod: "preprod";
            mock: "mock";
        }>;
        preprod: z.ZodOptional<z.ZodObject<{
            url: z.ZodOptional<z.ZodString>;
            endpointArn: z.ZodOptional<z.ZodString>;
            roleArn: z.ZodOptional<z.ZodString>;
            region: z.ZodString;
        }, z.core.$strict>>;
        mock: z.ZodOptional<z.ZodObject<{
            fixtureSetRef: z.ZodString;
            schemaRef: z.ZodString;
            unmatched: z.ZodEnum<{
                fail: "fail";
                schema_synth: "schema_synth";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
                declined: "declined";
                not_supported: "not_supported";
                faked_by_tests: "faked_by_tests";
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
                declined: "declined";
                not_supported: "not_supported";
                faked_by_tests: "faked_by_tests";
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
                declined: "declined";
                not_supported: "not_supported";
                faked_by_tests: "faked_by_tests";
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
    }, z.core.$strict>>>;
    data: z.ZodObject<{
        seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            fixturePath: z.ZodString;
        }, z.core.$strict>]>>;
        generator: z.ZodLiteral<"faker_seeded">;
        seed: z.ZodNumber;
    }, z.core.$strict>;
    accounts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        profileId: z.ZodString;
        provisioner: z.ZodLiteral<"seed_command">;
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        profileId: z.ZodString;
        provisioner: z.ZodLiteral<"cognito_test_pool">;
        userPoolId: z.ZodString;
        region: z.ZodString;
        roleArn: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        profileId: z.ZodString;
        provisioner: z.ZodLiteral<"http_hook">;
        createUrl: z.ZodString;
        deleteUrl: z.ZodString;
        tokenSecretName: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        profileId: z.ZodString;
        provisioner: z.ZodLiteral<"registered">;
        registryProfileId: z.ZodString;
    }, z.core.$strict>], "provisioner">>;
    prodDeny: z.ZodObject<{
        accountIds: z.ZodArray<z.ZodString>;
        hosts: z.ZodArray<z.ZodString>;
        arnPrefixes: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    preview: z.ZodOptional<z.ZodObject<{
        provider: z.ZodEnum<{
            cloudformation: "cloudformation";
            terraform: "terraform";
            cdk: "cdk";
            script: "script";
        }>;
        stackTemplate: z.ZodString;
        deployRoleArn: z.ZodString;
        ttlHours: z.ZodNumber;
        costCapUsdPerDay: z.ZodNumber;
        fallbackTier: z.ZodEnum<{
            ask: "ask";
            sandbox: "sandbox";
        }>;
    }, z.core.$strict>>;
    shared: z.ZodOptional<z.ZodObject<{
        baseUrl: z.ZodString;
        leaseScope: z.ZodEnum<{
            env: "env";
            account: "account";
        }>;
        dataNamespace: z.ZodLiteral<"task_prefix">;
    }, z.core.$strict>>;
    capture: z.ZodObject<{
        screenshots: z.ZodEnum<{
            failed: "failed";
            all: "all";
        }>;
        video: z.ZodBoolean;
        traces: z.ZodBoolean;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TestEnvironmentBody = z.infer<typeof TestEnvironmentBodySchema>;
/** The stored setting: the environment at a revision (each approved change is a new revision; a task keeps the one it started with). */
export declare const TestEnvironmentSchema: z.ZodObject<{
    revision: z.ZodNumber;
    approvedAt: z.ZodString;
    environment: z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        repos: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            setupCommands: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            checks: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                command: z.ZodObject<{
                    cwd: z.ZodString;
                    executable: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    timeoutSeconds: z.ZodNumber;
                    env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                    secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>;
                kind: z.ZodEnum<{
                    other: "other";
                    build: "build";
                    security: "security";
                    test: "test";
                    lint: "lint";
                    typecheck: "typecheck";
                    migration: "migration";
                    smoke: "smoke";
                }>;
                reportPath: z.ZodOptional<z.ZodString>;
                coveragePath: z.ZodOptional<z.ZodString>;
                sarifPath: z.ZodOptional<z.ZodString>;
                selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        roundBudgetMin: z.ZodNumber;
        selection: z.ZodObject<{
            method: z.ZodEnum<{
                coverage_map: "coverage_map";
                import_graph: "import_graph";
                declared: "declared";
                full: "full";
            }>;
            declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
                glob: z.ZodString;
                tests: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>>;
            alwaysRun: z.ZodArray<z.ZodString>;
            fullSuiteOn: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        nightly: z.ZodObject<{
            enabled: z.ZodBoolean;
            cronUtc: z.ZodString;
            branch: z.ZodString;
        }, z.core.$strict>;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            kind: z.ZodEnum<{
                sagemaker_runtime: "sagemaker_runtime";
                http: "http";
                aws_api: "aws_api";
            }>;
            match: z.ZodObject<{
                host: z.ZodOptional<z.ZodString>;
                endpointName: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            mode: z.ZodEnum<{
                auto: "auto";
                preprod: "preprod";
                mock: "mock";
            }>;
            preprod: z.ZodOptional<z.ZodObject<{
                url: z.ZodOptional<z.ZodString>;
                endpointArn: z.ZodOptional<z.ZodString>;
                roleArn: z.ZodOptional<z.ZodString>;
                region: z.ZodString;
            }, z.core.$strict>>;
            mock: z.ZodOptional<z.ZodObject<{
                fixtureSetRef: z.ZodString;
                schemaRef: z.ZodString;
                unmatched: z.ZodEnum<{
                    fail: "fail";
                    schema_synth: "schema_synth";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
                    declined: "declined";
                    not_supported: "not_supported";
                    faked_by_tests: "faked_by_tests";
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
                    declined: "declined";
                    not_supported: "not_supported";
                    faked_by_tests: "faked_by_tests";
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
                    declined: "declined";
                    not_supported: "not_supported";
                    faked_by_tests: "faked_by_tests";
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
        }, z.core.$strict>>>;
        data: z.ZodObject<{
            seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                command: z.ZodObject<{
                    cwd: z.ZodString;
                    executable: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    timeoutSeconds: z.ZodNumber;
                    env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                    secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                fixturePath: z.ZodString;
            }, z.core.$strict>]>>;
            generator: z.ZodLiteral<"faker_seeded">;
            seed: z.ZodNumber;
        }, z.core.$strict>;
        accounts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"seed_command">;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"cognito_test_pool">;
            userPoolId: z.ZodString;
            region: z.ZodString;
            roleArn: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"http_hook">;
            createUrl: z.ZodString;
            deleteUrl: z.ZodString;
            tokenSecretName: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"registered">;
            registryProfileId: z.ZodString;
        }, z.core.$strict>], "provisioner">>;
        prodDeny: z.ZodObject<{
            accountIds: z.ZodArray<z.ZodString>;
            hosts: z.ZodArray<z.ZodString>;
            arnPrefixes: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        preview: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
                script: "script";
            }>;
            stackTemplate: z.ZodString;
            deployRoleArn: z.ZodString;
            ttlHours: z.ZodNumber;
            costCapUsdPerDay: z.ZodNumber;
            fallbackTier: z.ZodEnum<{
                ask: "ask";
                sandbox: "sandbox";
            }>;
        }, z.core.$strict>>;
        shared: z.ZodOptional<z.ZodObject<{
            baseUrl: z.ZodString;
            leaseScope: z.ZodEnum<{
                env: "env";
                account: "account";
            }>;
            dataNamespace: z.ZodLiteral<"task_prefix">;
        }, z.core.$strict>>;
        capture: z.ZodObject<{
            screenshots: z.ZodEnum<{
                failed: "failed";
                all: "all";
            }>;
            video: z.ZodBoolean;
            traces: z.ZodBoolean;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TestEnvironment = z.infer<typeof TestEnvironmentSchema>;
/** The digest an approval and a Prove run are bound to: the body only, with its keys in a fixed order, so a revision bump alone does not change it. */
export declare function testEnvDigest(body: TestEnvironmentBody): string;
/** Whether the environment's targets include anything on the production deny list (the schema refuses such a body; this is for a caller that holds a body already parsed). */
export declare function testEnvTouchesProd(env: TestEnvironmentBody): boolean;
/**
 * The fields whose change is a less-safe change (a second person and a fresh sign-in, like a less-safe process change). The last six are the dependency fields (`TEST_ENV_DEPENDENCY_LESS_SAFE_FIELDS`, test-env-dependency.ts;
 * `schema_synth` is shared with the v1 mocks): a test account, a project image, a company-approved substitute image, a dependency run with excluded tests, and a raised run cap.
 */
export declare const TEST_ENV_LESS_SAFE_FIELDS: readonly ["preprod", "shared", "preview", "video", "traces", "schema_synth", "round_budget_raised", "preprod_target_changed", "shared_target_changed", "preview_target_changed", "account_target_changed", "prod_deny_reduced", "nightly_enabled", "nightly_more_often", "preview_cost_raised", "selection_narrowed", "test_account", "project_image", "substitute_image", "none_excluded_tests", "dependency_seed", "run_cap_raised"];
export type TestEnvLessSafeField = (typeof TEST_ENV_LESS_SAFE_FIELDS)[number];
/**
 * Whether `next` runs FEWER of a project's tests than `previous` did: the selection method moved from running everything toward choosing tests (full, then a coverage map, then an import graph, then a declared
 * mapping), a check began to name which tests it runs (`selectArgs`, added or changed), a check was taken out, or an entry was taken out of what always runs or of the files that make the whole suite run. A change that only runs more is not narrowing.
 */
export declare function selectionNarrowed(previous: TestEnvironmentBody, next: TestEnvironmentBody): boolean;
/** How many times a five-field cron fires in a week, roughly (a month is 30 days, a restricted month counts its share). Anything it cannot read counts as unbounded, so an odd cron is never "less often". */
export declare function cronRunsPerWeek(cron: string): number;
/**
 * The less-safe fields this change turns on, against the approved environment before it (none: the first proposal, where every less-safe field it has is a change). A field already on and unchanged is
 * not a change; a raised round budget is. Pure and deterministic, so the card and the server agree.
 */
export declare function testEnvLessSafeChanges(previous: TestEnvironmentBody | undefined, next: TestEnvironmentBody, trust?: TestEnvSeedTrust): TestEnvLessSafeField[];
/**
 * SEED-RISK-1: of the seeds the caller says the broker verified, the ones that still count here: a LOCKED command seed of a dependency of THIS body whose every target is the sealed test database
 * (`seedTargetsOnlySealedTestDb`). Undefined (nothing verified) when there is no trust: every seed command is then counted, as before.
 */
export declare function sealedVerifiedSeeds(body: TestEnvironmentBody, trust: TestEnvSeedTrust | undefined): Set<string> | undefined;
/** The risk of the `approve_test_env` card: medium; high when the environment adds pre-prod access, a shared environment, tier 2, or video or traces. Deterministic: no model output sets it. */
export declare function testEnvApprovalRisk(env: TestEnvironmentBody, trust?: TestEnvSeedTrust): DecisionRisk;
/** The setup agent's proposal: today's `SetupDraft` (and its flagged commands, which stay flagged) plus the test environment it proposes and the source of each value. A proposal, nothing more. */
export declare const TestEnvironmentProposalSchema: z.ZodObject<{
    basedOnRevision: z.ZodNumber;
    setupCommands: z.ZodArray<z.ZodString>;
    testCommands: z.ZodArray<z.ZodString>;
    devcontainer: z.ZodOptional<z.ZodObject<{
        repository: z.ZodString;
        configPath: z.ZodString;
        exists: z.ZodBoolean;
        proposedContent: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    allowedDomains: z.ZodArray<z.ZodString>;
    secretsNeeded: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        why: z.ZodString;
        foundIn: z.ZodString;
    }, z.core.$strict>>;
    flaggedCommands: z.ZodArray<z.ZodObject<{
        command: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>>;
    notes: z.ZodString;
    environment: z.ZodObject<{
        tier: z.ZodEnum<{
            sandbox: "sandbox";
            preview: "preview";
            shared: "shared";
        }>;
        repos: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            setupCommands: z.ZodArray<z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
            checks: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                command: z.ZodObject<{
                    cwd: z.ZodString;
                    executable: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    timeoutSeconds: z.ZodNumber;
                    env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                    secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>;
                kind: z.ZodEnum<{
                    other: "other";
                    build: "build";
                    security: "security";
                    test: "test";
                    lint: "lint";
                    typecheck: "typecheck";
                    migration: "migration";
                    smoke: "smoke";
                }>;
                reportPath: z.ZodOptional<z.ZodString>;
                coveragePath: z.ZodOptional<z.ZodString>;
                sarifPath: z.ZodOptional<z.ZodString>;
                selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        roundBudgetMin: z.ZodNumber;
        selection: z.ZodObject<{
            method: z.ZodEnum<{
                coverage_map: "coverage_map";
                import_graph: "import_graph";
                declared: "declared";
                full: "full";
            }>;
            declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
                glob: z.ZodString;
                tests: z.ZodArray<z.ZodString>;
            }, z.core.$strict>>>;
            alwaysRun: z.ZodArray<z.ZodString>;
            fullSuiteOn: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        nightly: z.ZodObject<{
            enabled: z.ZodBoolean;
            cronUtc: z.ZodString;
            branch: z.ZodString;
        }, z.core.$strict>;
        services: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            kind: z.ZodEnum<{
                sagemaker_runtime: "sagemaker_runtime";
                http: "http";
                aws_api: "aws_api";
            }>;
            match: z.ZodObject<{
                host: z.ZodOptional<z.ZodString>;
                endpointName: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>;
            mode: z.ZodEnum<{
                auto: "auto";
                preprod: "preprod";
                mock: "mock";
            }>;
            preprod: z.ZodOptional<z.ZodObject<{
                url: z.ZodOptional<z.ZodString>;
                endpointArn: z.ZodOptional<z.ZodString>;
                roleArn: z.ZodOptional<z.ZodString>;
                region: z.ZodString;
            }, z.core.$strict>>;
            mock: z.ZodOptional<z.ZodObject<{
                fixtureSetRef: z.ZodString;
                schemaRef: z.ZodString;
                unmatched: z.ZodEnum<{
                    fail: "fail";
                    schema_synth: "schema_synth";
                }>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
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
                    declined: "declined";
                    not_supported: "not_supported";
                    faked_by_tests: "faked_by_tests";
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
                    declined: "declined";
                    not_supported: "not_supported";
                    faked_by_tests: "faked_by_tests";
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
                    declined: "declined";
                    not_supported: "not_supported";
                    faked_by_tests: "faked_by_tests";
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
        }, z.core.$strict>>>;
        data: z.ZodObject<{
            seeds: z.ZodArray<z.ZodUnion<readonly [z.ZodObject<{
                command: z.ZodObject<{
                    cwd: z.ZodString;
                    executable: z.ZodString;
                    args: z.ZodArray<z.ZodString>;
                    timeoutSeconds: z.ZodNumber;
                    env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                    secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>;
            }, z.core.$strict>, z.ZodObject<{
                fixturePath: z.ZodString;
            }, z.core.$strict>]>>;
            generator: z.ZodLiteral<"faker_seeded">;
            seed: z.ZodNumber;
        }, z.core.$strict>;
        accounts: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"seed_command">;
            command: z.ZodObject<{
                cwd: z.ZodString;
                executable: z.ZodString;
                args: z.ZodArray<z.ZodString>;
                timeoutSeconds: z.ZodNumber;
                env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
                secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
        }, z.core.$strict>, z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"cognito_test_pool">;
            userPoolId: z.ZodString;
            region: z.ZodString;
            roleArn: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"http_hook">;
            createUrl: z.ZodString;
            deleteUrl: z.ZodString;
            tokenSecretName: z.ZodString;
        }, z.core.$strict>, z.ZodObject<{
            profileId: z.ZodString;
            provisioner: z.ZodLiteral<"registered">;
            registryProfileId: z.ZodString;
        }, z.core.$strict>], "provisioner">>;
        prodDeny: z.ZodObject<{
            accountIds: z.ZodArray<z.ZodString>;
            hosts: z.ZodArray<z.ZodString>;
            arnPrefixes: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        preview: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
                script: "script";
            }>;
            stackTemplate: z.ZodString;
            deployRoleArn: z.ZodString;
            ttlHours: z.ZodNumber;
            costCapUsdPerDay: z.ZodNumber;
            fallbackTier: z.ZodEnum<{
                ask: "ask";
                sandbox: "sandbox";
            }>;
        }, z.core.$strict>>;
        shared: z.ZodOptional<z.ZodObject<{
            baseUrl: z.ZodString;
            leaseScope: z.ZodEnum<{
                env: "env";
                account: "account";
            }>;
            dataNamespace: z.ZodLiteral<"task_prefix">;
        }, z.core.$strict>>;
        capture: z.ZodObject<{
            screenshots: z.ZodEnum<{
                failed: "failed";
                all: "all";
            }>;
            video: z.ZodBoolean;
            traces: z.ZodBoolean;
        }, z.core.$strict>;
    }, z.core.$strict>;
    valueSources: z.ZodArray<z.ZodObject<{
        field: z.ZodString;
        source: z.ZodUnion<readonly [z.ZodObject<{
            path: z.ZodString;
            line: z.ZodNumber;
        }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestEnvironmentProposal = z.infer<typeof TestEnvironmentProposalSchema>;
/** The Prove steps that exist with no test services: a report built with the switch `tx` off carries exactly these (a worker that maps over `TEST_ENV_PROVE_STEPS` must skip the two below unless it ran them). */
export declare const TEST_ENV_BASE_PROVE_STEPS: readonly ["setup", "build", "boot", "smoke", "full_suite", "mocks", "preprod_probe"];
/** Test services (design 8.2): "start dependencies" (the helpers start, are healthy and their seeds and readiness commands pass) and "dependency usage check" (the sealed test checks called nothing Rovara did not start). Derived by the broker from the candidate check's usage record; they replace the mocks and pre-prod probe steps for a dependency (those two stay for v1 `services`). */
export declare const TEST_ENV_DEPENDENCY_PROVE_STEPS: readonly ["dependencies", "dependency_usage"];
export declare const TEST_ENV_PROVE_STEPS: readonly ["setup", "build", "boot", "smoke", "full_suite", "mocks", "preprod_probe", "dependencies", "dependency_usage"];
/** Why a Prove step failed, in fixed words (never the command's own text; the redacted tail is separate). */
export declare const TEST_ENV_PROVE_FAILURES: readonly ["setup_failed", "build_failed", "boot_failed", "health_timeout", "smoke_failed", "tests_failed", "round_budget_exceeded", "mock_unmatched", "preprod_unreachable", "coverage_unreadable", "infrastructure", "dependency_start_failed", "dependency_unexpected_call"];
export declare const TestEnvProveReportSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    proposalDigest: z.ZodString;
    steps: z.ZodArray<z.ZodObject<{
        step: z.ZodEnum<{
            setup: "setup";
            build: "build";
            smoke: "smoke";
            dependencies: "dependencies";
            boot: "boot";
            full_suite: "full_suite";
            mocks: "mocks";
            preprod_probe: "preprod_probe";
            dependency_usage: "dependency_usage";
        }>;
        status: z.ZodEnum<{
            skipped: "skipped";
            failed: "failed";
            passed: "passed";
        }>;
        durationMs: z.ZodNumber;
        failure: z.ZodOptional<z.ZodEnum<{
            build_failed: "build_failed";
            infrastructure: "infrastructure";
            setup_failed: "setup_failed";
            boot_failed: "boot_failed";
            health_timeout: "health_timeout";
            smoke_failed: "smoke_failed";
            tests_failed: "tests_failed";
            round_budget_exceeded: "round_budget_exceeded";
            mock_unmatched: "mock_unmatched";
            preprod_unreachable: "preprod_unreachable";
            coverage_unreadable: "coverage_unreadable";
            dependency_start_failed: "dependency_start_failed";
            dependency_unexpected_call: "dependency_unexpected_call";
        }>>;
        outputTail: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>;
    fullSuite: z.ZodOptional<z.ZodObject<{
        durationMs: z.ZodNumber;
        tests: z.ZodNumber;
    }, z.core.$strict>>;
    coverageMapRef: z.ZodOptional<z.ZodString>;
    services: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        modeUsed: z.ZodEnum<{
            preprod: "preprod";
            mocked: "mocked";
        }>;
    }, z.core.$strict>>;
    finishedAt: z.ZodString;
}, z.core.$strict>;
export type TestEnvProveReport = z.infer<typeof TestEnvProveReportSchema>;
/** Whether a Prove run passed for this proposal: every step passed or was skipped, and the report is for exactly this digest (and, because the environment is a required argument, its dependencies started and called nothing unknown: a caller cannot forget them). A missing or unreadable report is never "proved". */
export declare function testEnvIsProved(report: TestEnvProveReport | undefined, proposalDigest: string, environment: Pick<TestEnvironmentBody, "dependencies">): boolean;
/** What the guard can find (a fixture, a seed or an API sample): personal data patterns, or something that names production. */
export declare const DATA_GUARD_FINDING_KINDS: readonly ["email", "phone", "government_id", "card_number", "secret", "prod_host", "prod_arn", "prod_account"];
export declare const DATA_GUARD_SOURCES: readonly ["fixture", "seed", "api_sample"];
export declare const DataGuardReportSchema: z.ZodObject<{
    ok: z.ZodBoolean;
    findings: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            email: "email";
            secret: "secret";
            prod_host: "prod_host";
            prod_arn: "prod_arn";
            prod_account: "prod_account";
            phone: "phone";
            government_id: "government_id";
            card_number: "card_number";
        }>;
        source: z.ZodEnum<{
            seed: "seed";
            fixture: "fixture";
            api_sample: "api_sample";
        }>;
        path: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type DataGuardReport = z.infer<typeof DataGuardReportSchema>;
