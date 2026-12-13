import { z } from "zod";
import { type TestEnvironmentBody } from "./test-environment.js";
export declare const TEST_ENV_DETECT_FEATURE = "task.testEnvDetect.v1";
export declare const TEST_ENV_PLAN_FEATURE = "task.testEnvironment.v1";
/** A worker that lists this reads `checks[].coveragePath` of the plan (the approved report to read changed-line coverage from). A worker that does not is sent the plan without that field (informational only), because its strict parse would refuse it. */
export declare const TEST_ENV_COVERAGE_PATH_FEATURE = "task.testEnvCoveragePath.v1";
/**
 * TE-C6: a worker that lists this reads the plan's `flakyRerun: true`: a failing test of a test check that passed before is rerun once, and one that passes on the rerun is flaky (not sent to the agent as a regression, and named in the
 * evidence). A worker that does not is never sent the flag (its strict parse would refuse it): the broker never plans the flag for it (`seam.ts` adds this feature to the step's `requires`). Off (the default) means no rerun and no evidence field.
 */
export declare const TASK_FLAKY_RERUN_FEATURE = "task.flakyRerun.v1";
/**
 * Test services (slice 1): a worker that lists this reads `testEnvironment.dependencies` of the plan (the dependencies to start, pinned by digest) and runs the check rounds sealed. A worker that does not is never sent a plan with
 * the field (its strict parse would refuse it): the broker refuses the run to such a worker at dispatch (`ec2-delivery.ts`). Also in `WORKER_INVOCATION_FEATURES`; the worker lists it in `implemented-features.ts` when it can do both.
 */
export declare const TEST_SERVICES_PLAN_FEATURE = "task.testServices.v1";
/**
 * Test services (slice 2): a worker that lists this reads a plan dependency with `backing: "emulated"` and its `aws` block (Rovara local AWS for S3, SQS and DynamoDB). It also lists `TEST_SERVICES_PLAN_FEATURE`. A worker that does
 * not is never sent such a plan (its strict parse would refuse the field): the broker refuses the run to it at dispatch (`ec2-delivery.ts`). In `WORKER_INVOCATION_FEATURES`; the worker lists it only when it can start the emulator.
 */
export declare const TEST_SERVICES_AWS_PLAN_FEATURE = "task.testServices.aws.v1";
/**
 * Test services (slice 3): a worker that lists this reads a plan dependency with `backing: "fake"` and its `fake` block (the digest of an approved fixture set), starts the fake server from its own image for each phase and
 * fetches the set through the `fixture-set` callback at the start of the phase. It also lists `TEST_SERVICES_PLAN_FEATURE`. A worker that does not is never sent such a plan: the broker refuses the run to it at dispatch
 * (`ec2-delivery.ts`). In `WORKER_INVOCATION_FEATURES`.
 */
export declare const TEST_SERVICES_FAKE_PLAN_FEATURE = "task.testServices.fake.v1";
/**
 * Company-approved extra images (switch `pj`): a worker that lists this reads a plan dependency with `backing: "company"` and its `company` block (an image a company admin approved, by registry, repository and digest) and can
 * start exactly that digest. No worker lists it yet, so the broker never sends such a plan to any worker (`ec2-delivery.ts`); a worker that does not know the backing refuses it by its strict parse, and one that knows it and
 * cannot serve it refuses it by name. In `WORKER_INVOCATION_FEATURES`.
 */
export declare const TEST_SERVICES_COMPANY_IMAGE_PLAN_FEATURE = "task.testServices.companyImage.v1";
/**
 * TS-UX-1 item 9: a worker that lists this loads a dependency's seed FILE (`seeds[].fixturePath`) into its test database. An older worker failed such a seed ("not available yet"); the broker never sends it a plan with a
 * file seed (`ec2-delivery.ts`). In `WORKER_INVOCATION_FEATURES`.
 */
export declare const TEST_SERVICES_FILE_SEED_FEATURE = "task.testServices.fileSeed.v1";
/** SEED-RISK-1: a worker that checks a seed command's `lock` (re-hashes the repository's seed script from its checkout, refuses on a difference). A plan with a locked seed goes only to such a worker. */
export declare const TEST_SERVICES_SEED_LOCK_FEATURE = "task.testServices.seedLock.v1";
/**
 * AUTO-SERVICES: a worker that lists this reads a plan's `autoDerived: true` and, for such a plan, never fails a step because its services could not start: it runs the step without them and says so. The broker sends an
 * auto-derived plan's dependencies only to a worker that lists this and every other test-services feature the plan needs; any other worker gets the step without them (task-flow/dispatch.ts), never a refusal.
 */
export declare const TEST_SERVICES_AUTO_DERIVED_FEATURE = "task.testServices.autoDerived.v1";
/**
 * A worker that lists this reads a plan whose `aws.services` names any service of the generated table (`AWS_EMULATOR_SERVICES`). A worker without it only accepts the three services of `SEEDED_AWS_SERVICES`, so the
 * broker adds this feature to a plan with any other service (`featuresForTestPlan`, which the delivery guard reads) and the run goes only to a worker that lists it. It is in `WORKER_INVOCATION_FEATURES`; a worker
 * advertises it with the other test-services features (`testServicesAdvertisedFeatures`), when it can run an emulated plan at all.
 */
export declare const TEST_SERVICES_AWS_ALL_SERVICES_FEATURE = "task.testServices.aws.allServices.v1";
/**
 * The three AWS services a worker WITHOUT `TEST_SERVICES_AWS_ALL_SERVICES_FEATURE` accepts in a plan (what could be seeded before that feature). This is the old worker's list, kept for the feature check; the services Rovara
 * now seeds are `AWS_SEEDED_KINDS`, and any other service of the table starts empty.
 */
export declare const SEEDED_AWS_SERVICES: readonly ["s3", "sqs", "dynamodb"];
/**
 * Whether a plan's services need `TEST_SERVICES_AWS_ALL_SERVICES_FEATURE`: any of them is not one a worker without the feature accepts, or the list is longer than the three such a worker takes (so a list of repeated
 * names cannot slip past it; the environment's own schema lists a service once, but the plan's does not). Legacy spellings are read as their keys. This is the broker's fence for the wider environment cap
 * (`TEST_ENV_DEPENDENCY_LIMITS.awsServices`): a plan that is not wide never goes to a worker that would refuse it, and a wide one goes only to a worker that lists the feature.
 */
export declare function awsPlanNeedsAllServices(services: readonly string[]): boolean;
/** The most inline coverage map a CHECKS run is sent: a larger one is not sent (the run then selects nothing and runs the whole check). */
export declare const TEST_ENV_PLAN_MAP_MAX_BYTES: number;
export declare const TEST_ENV_PLAN_FAILURES_MAX = 500;
/** A service the code calls that the detectors found, listed so a person can decide; it is not part of the environment (a mocked service needs a recorded fixture set first). */
export declare const TestEnvPendingServiceSchema: z.ZodObject<{
    kind: z.ZodEnum<{
        sagemaker_runtime: "sagemaker_runtime";
        http: "http";
    }>;
    target: z.ZodString;
}, z.core.$strict>;
export type TestEnvPendingService = z.infer<typeof TestEnvPendingServiceSchema>;
/** Things a detector saw that Rovara would refuse to run as written (compose / CI / dev container). Fixed words, never repository text. Mirrors the worker's `DEPENDENCY_REFUSED_FIELDS`. */
export declare const TEST_ENV_CANDIDATE_REFUSED_FIELDS: readonly ["privileged", "host_network", "host_pid", "host_ipc", "host_volume", "docker_socket", "cap_add", "devices", "build"];
export declare const TEST_ENV_CANDIDATE_STRENGTHS: readonly ["declared", "used", "mentioned"];
export declare const TEST_ENV_CANDIDATE_MAX = 64;
export declare const TEST_ENV_SEED_COMMANDS_MAX = 8;
/**
 * One dependency a detector found (test services D1-D7), as it rides in a setup draft. UNTRUSTED like the rest of the draft: every field is a family id, a kind, a fixed word, a number, a variable NAME or a repository path
 * (never a value read from a file: no host, password or token). It is not a `TestEnvDependency`: the broker turns a candidate into a proposed dependency only through `chooseBacking`, and a person approves it.
 * Mirrors the worker's `DependencyCandidate` (`env-detect/types.ts`).
 */
export declare const TestEnvDependencyCandidateSchema: z.ZodObject<{
    family: z.ZodString;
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
    evidence: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        line: z.ZodNumber;
    }, z.core.$strict>>;
    strength: z.ZodEnum<{
        used: "used";
        declared: "declared";
        mentioned: "mentioned";
    }>;
    hints: z.ZodObject<{
        version: z.ZodOptional<z.ZodString>;
        envNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        ports: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
        hasHealthcheck: z.ZodOptional<z.ZodBoolean>;
        initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        dependsOn: z.ZodOptional<z.ZodArray<z.ZodString>>;
        refused: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            build: "build";
            privileged: "privileged";
            host_network: "host_network";
            host_pid: "host_pid";
            host_ipc: "host_ipc";
            host_volume: "host_volume";
            docker_socket: "docker_socket";
            cap_add: "cap_add";
            devices: "devices";
        }>>>;
        explicitEndpoint: z.ZodOptional<z.ZodBoolean>;
        fakedByTests: z.ZodOptional<z.ZodBoolean>;
        testcontainers: z.ZodOptional<z.ZodBoolean>;
        url: z.ZodOptional<z.ZodObject<{
            scheme: z.ZodString;
            hostFamily: z.ZodEnum<{
                unknown: "unknown";
                private: "private";
                cloud: "cloud";
                local: "local";
            }>;
        }, z.core.$strict>>;
        resources: z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                key: "key";
                rule: "rule";
                secret: "secret";
                queue: "queue";
                table: "table";
                bucket: "bucket";
                topic: "topic";
                parameter: "parameter";
                bus: "bus";
            }>;
            name: z.ZodString;
            keySchema: z.ZodOptional<z.ZodObject<{
                partitionKey: z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodEnum<{
                        S: "S";
                        N: "N";
                        B: "B";
                    }>;
                }, z.core.$strict>;
                sortKey: z.ZodOptional<z.ZodObject<{
                    name: z.ZodString;
                    type: z.ZodEnum<{
                        S: "S";
                        N: "N";
                        B: "B";
                    }>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        startsEmpty: z.ZodOptional<z.ZodBoolean>;
        endpointNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        sagemakerSignals: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            runtime_client: "runtime_client";
            invoke_call: "invoke_call";
            predictor: "predictor";
            model_builder: "model_builder";
            local_session: "local_session";
            endpoint_in_iac: "endpoint_in_iac";
            endpoint_name_setting: "endpoint_name_setting";
            model_archive: "model_archive";
            inference_script: "inference_script";
            inference_image: "inference_image";
        }>>>;
        seenBy: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TestEnvDependencyCandidate = z.infer<typeof TestEnvDependencyCandidateSchema>;
export declare const TestEnvDraftSchema: z.ZodObject<{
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
                full: "full";
                coverage_map: "coverage_map";
                import_graph: "import_graph";
                declared: "declared";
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
                mock: "mock";
                preprod: "preprod";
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
    pendingServices: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            sagemaker_runtime: "sagemaker_runtime";
            http: "http";
        }>;
        target: z.ZodString;
    }, z.core.$strict>>;
    dependencies: z.ZodOptional<z.ZodArray<z.ZodObject<{
        family: z.ZodString;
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
        evidence: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            line: z.ZodNumber;
        }, z.core.$strict>>;
        strength: z.ZodEnum<{
            used: "used";
            declared: "declared";
            mentioned: "mentioned";
        }>;
        hints: z.ZodObject<{
            version: z.ZodOptional<z.ZodString>;
            envNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            ports: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
            hasHealthcheck: z.ZodOptional<z.ZodBoolean>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
            dependsOn: z.ZodOptional<z.ZodArray<z.ZodString>>;
            refused: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                build: "build";
                privileged: "privileged";
                host_network: "host_network";
                host_pid: "host_pid";
                host_ipc: "host_ipc";
                host_volume: "host_volume";
                docker_socket: "docker_socket";
                cap_add: "cap_add";
                devices: "devices";
            }>>>;
            explicitEndpoint: z.ZodOptional<z.ZodBoolean>;
            fakedByTests: z.ZodOptional<z.ZodBoolean>;
            testcontainers: z.ZodOptional<z.ZodBoolean>;
            url: z.ZodOptional<z.ZodObject<{
                scheme: z.ZodString;
                hostFamily: z.ZodEnum<{
                    unknown: "unknown";
                    private: "private";
                    cloud: "cloud";
                    local: "local";
                }>;
            }, z.core.$strict>>;
            resources: z.ZodOptional<z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    key: "key";
                    rule: "rule";
                    secret: "secret";
                    queue: "queue";
                    table: "table";
                    bucket: "bucket";
                    topic: "topic";
                    parameter: "parameter";
                    bus: "bus";
                }>;
                name: z.ZodString;
                keySchema: z.ZodOptional<z.ZodObject<{
                    partitionKey: z.ZodObject<{
                        name: z.ZodString;
                        type: z.ZodEnum<{
                            S: "S";
                            N: "N";
                            B: "B";
                        }>;
                    }, z.core.$strict>;
                    sortKey: z.ZodOptional<z.ZodObject<{
                        name: z.ZodString;
                        type: z.ZodEnum<{
                            S: "S";
                            N: "N";
                            B: "B";
                        }>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            startsEmpty: z.ZodOptional<z.ZodBoolean>;
            endpointNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
            sagemakerSignals: z.ZodOptional<z.ZodArray<z.ZodEnum<{
                runtime_client: "runtime_client";
                invoke_call: "invoke_call";
                predictor: "predictor";
                model_builder: "model_builder";
                local_session: "local_session";
                endpoint_in_iac: "endpoint_in_iac";
                endpoint_name_setting: "endpoint_name_setting";
                model_archive: "model_archive";
                inference_script: "inference_script";
                inference_image: "inference_image";
            }>>>;
            seenBy: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
    }, z.core.$strict>>>;
    seedCommands: z.ZodOptional<z.ZodArray<z.ZodObject<{
        command: z.ZodObject<{
            cwd: z.ZodString;
            executable: z.ZodString;
            args: z.ZodArray<z.ZodString>;
            timeoutSeconds: z.ZodNumber;
            env: z.ZodOptional<z.ZodPipe<z.ZodUnknown, z.ZodRecord<z.ZodString, z.ZodString>>>;
            secretNames: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        source: z.ZodUnion<readonly [z.ZodObject<{
            path: z.ZodString;
            line: z.ZodNumber;
        }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
    }, z.core.$strict>>>;
    seedFiles: z.ZodOptional<z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        source: z.ZodUnion<readonly [z.ZodObject<{
            path: z.ZodString;
            line: z.ZodNumber;
        }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
    }, z.core.$strict>>>;
    notes: z.ZodArray<z.ZodString>;
    questions: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type TestEnvDraft = z.infer<typeof TestEnvDraftSchema>;
/** The most a draft may weigh once serialized (worker and broker both hold to it): well under DynamoDB's 400 KB item limit, which would cancel the setup draft's own result write. */
export declare const TEST_ENV_DRAFT_MAX_BYTES: number;
/** The key under which a draft rides in a SETUP_DRAFT run's result. */
export declare const TEST_ENV_DRAFT_RESULT_KEY = "testEnvironmentDraft";
/**
 * TS-UX-1 item 6: why a SETUP_DRAFT run that ran the detectors reports no draft (`no_test_command`: the detectors found no command that runs the tests, or nothing they found could be put together; `failed`: the
 * detection itself failed). Present only when detection ran and made no draft, so a result with neither key is a worker that did not run detection (an older one, or the field was not sent).
 */
export declare const TEST_ENV_DRAFT_NONE_KEY = "testEnvironmentDraftNone";
export declare const TEST_ENV_DRAFT_NONE_REASONS: readonly ["no_test_command", "failed"];
export type TestEnvDraftNoneReason = (typeof TEST_ENV_DRAFT_NONE_REASONS)[number];
/**
 * Test services: one dependency of a task's run as the worker starts it. Everything is a pin or a name, never a secret: the catalog entry and image digest the broker chose (the worker checks its own signed catalog agrees
 * on the digest and refuses otherwise), the names the code reaches it by, the connection TEMPLATES (the worker fills `{user}`, `{password}` and the rest at run time; the run's own password never rides here), the seeds
 * and the reset. Slice 1 starts real software from the catalog only (`backing: "local"`); a later slice that starts anything else lists it under a new feature string.
 */
export declare const TaskDependencyPlanSchema: z.ZodObject<{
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
    backing: z.ZodEnum<{
        company: "company";
        local: "local";
        emulated: "emulated";
        fake: "fake";
    }>;
    catalogId: z.ZodString;
    repository: z.ZodString;
    digest: z.ZodOptional<z.ZodString>;
    fake: z.ZodOptional<z.ZodObject<{
        fixtureSetRef: z.ZodString;
        unmatched: z.ZodLiteral<"fail">;
    }, z.core.$strict>>;
    company: z.ZodOptional<z.ZodObject<{
        imageId: z.ZodString;
        registry: z.ZodString;
        repository: z.ZodString;
        digest: z.ZodString;
    }, z.core.$strict>>;
    config: z.ZodObject<{
        database: z.ZodOptional<z.ZodString>;
        user: z.ZodOptional<z.ZodString>;
        extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
        initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    aliases: z.ZodArray<z.ZodString>;
    connect: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        template: z.ZodString;
    }, z.core.$strict>>;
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
        sha256: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>]>>;
    reset: z.ZodEnum<{
        fresh_per_round: "fresh_per_round";
        between_checks: "between_checks";
    }>;
    aws: z.ZodOptional<z.ZodObject<{
        services: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
        region: z.ZodString;
        resources: z.ZodOptional<z.ZodObject<{
            provider: z.ZodEnum<{
                cloudformation: "cloudformation";
                terraform: "terraform";
                cdk: "cdk";
            }>;
            path: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    neverBlock: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type TaskDependencyPlan = z.infer<typeof TaskDependencyPlanSchema>;
/** The most dependencies one run starts (the Rovara maximum; the default cap is lower and the broker applies it). */
export declare const TASK_DEPENDENCY_PLAN_MAX: 16;
export declare const TestEnvTaskPlanSchema: z.ZodObject<{
    revision: z.ZodNumber;
    digest: z.ZodString;
    roundBudgetMin: z.ZodNumber;
    selection: z.ZodObject<{
        method: z.ZodEnum<{
            full: "full";
            coverage_map: "coverage_map";
            import_graph: "import_graph";
            declared: "declared";
        }>;
        declared: z.ZodOptional<z.ZodArray<z.ZodObject<{
            glob: z.ZodString;
            tests: z.ZodArray<z.ZodString>;
        }, z.core.$strict>>>;
        alwaysRun: z.ZodArray<z.ZodString>;
        fullSuiteOn: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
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
        repositoryId: z.ZodOptional<z.ZodString>;
        coveragePath: z.ZodOptional<z.ZodString>;
        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    flakyRerun: z.ZodOptional<z.ZodLiteral<true>>;
    autoDerived: z.ZodOptional<z.ZodLiteral<true>>;
    lastNightlyFailures: z.ZodOptional<z.ZodArray<z.ZodString>>;
    coverageMap: z.ZodOptional<z.ZodObject<{
        builtAt: z.ZodString;
        files: z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>;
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
        backing: z.ZodEnum<{
            company: "company";
            local: "local";
            emulated: "emulated";
            fake: "fake";
        }>;
        catalogId: z.ZodString;
        repository: z.ZodString;
        digest: z.ZodOptional<z.ZodString>;
        fake: z.ZodOptional<z.ZodObject<{
            fixtureSetRef: z.ZodString;
            unmatched: z.ZodLiteral<"fail">;
        }, z.core.$strict>>;
        company: z.ZodOptional<z.ZodObject<{
            imageId: z.ZodString;
            registry: z.ZodString;
            repository: z.ZodString;
            digest: z.ZodString;
        }, z.core.$strict>>;
        config: z.ZodObject<{
            database: z.ZodOptional<z.ZodString>;
            user: z.ZodOptional<z.ZodString>;
            extensions: z.ZodOptional<z.ZodArray<z.ZodString>>;
            initFiles: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        aliases: z.ZodArray<z.ZodString>;
        connect: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            template: z.ZodString;
        }, z.core.$strict>>;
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
            sha256: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>]>>;
        reset: z.ZodEnum<{
            fresh_per_round: "fresh_per_round";
            between_checks: "between_checks";
        }>;
        aws: z.ZodOptional<z.ZodObject<{
            services: z.ZodArray<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>;
            region: z.ZodString;
            resources: z.ZodOptional<z.ZodObject<{
                provider: z.ZodEnum<{
                    cloudformation: "cloudformation";
                    terraform: "terraform";
                    cdk: "cdk";
                }>;
                path: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        neverBlock: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>>;
    baselineCandidates: z.ZodOptional<z.ZodArray<z.ZodObject<{
        sha: z.ZodString;
    }, z.core.$strict>>>;
    repositoryCoverageMap: z.ZodOptional<z.ZodObject<{
        builtAt: z.ZodString;
        entries: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            path: z.ZodString;
            tests: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                id: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    repositoryBaselines: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type TestEnvTaskPlan = z.infer<typeof TestEnvTaskPlanSchema>;
/**
 * `POST .../operations/{o}/fixture-set`: the worker's request, at the start of a phase that serves a fake, for a fresh read address of ONE approved fixture set. It names the digest the pinned plan named and nothing else: the
 * organisation, the project and the task come from the operation the capability belongs to, never from the body.
 */
export declare const FixtureSetCallbackRequestSchema: z.ZodObject<{
    digest: z.ZodString;
}, z.core.$strict>;
export type FixtureSetCallbackRequest = z.infer<typeof FixtureSetCallbackRequestSchema>;
/** The broker's answer: a signed https read address good for 15 minutes, for that digest. The worker downloads at once and holds the bytes to the digest (`fetchFixtureSet`); the address is never kept, logged or sent on. */
export declare const FixtureSetCallbackReplySchema: z.ZodObject<{
    digest: z.ZodString;
    url: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export type FixtureSetCallbackReply = z.infer<typeof FixtureSetCallbackReplySchema>;
export declare const TEST_ENV_REFUSALS: readonly ["no_draft", "stale_draft", "no_proposal", "not_provable", "outdated", "checking", "failed", "no_setup_check", "commands_differ", "nothing_to_prove", "services_need_prove", "setup_check_old", "setup_run_moved", "dependencies_not_checked"];
export type TestEnvRefusal = (typeof TEST_ENV_REFUSALS)[number];
export declare const TestEnvSummarySchema: z.ZodObject<{
    tier: z.ZodEnum<{
        sandbox: "sandbox";
        preview: "preview";
        shared: "shared";
    }>;
    repositories: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        setupCommands: z.ZodNumber;
        checks: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            label: z.ZodString;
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
            selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    selectionMethod: z.ZodEnum<{
        full: "full";
        coverage_map: "coverage_map";
        import_graph: "import_graph";
        declared: "declared";
    }>;
    roundBudgetMin: z.ZodNumber;
    nightly: z.ZodObject<{
        enabled: z.ZodBoolean;
        cronUtc: z.ZodString;
        branch: z.ZodString;
    }, z.core.$strict>;
    services: z.ZodNumber;
    dependencies: z.ZodOptional<z.ZodObject<{
        count: z.ZodNumber;
        started: z.ZodNumber;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestEnvSummary = z.infer<typeof TestEnvSummarySchema>;
export declare function testEnvSummaryOf(body: TestEnvironmentBody): TestEnvSummary;
/** One repository's commands as the broker formats them: the lines a person reads before approving. `selectArgs` is shown because it decides which tests run once a coverage map exists. */
export declare const TestEnvRunsSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    setup: z.ZodArray<z.ZodString>;
    checks: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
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
        command: z.ZodString;
        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestEnvRuns = z.infer<typeof TestEnvRunsSchema>;
export declare const TestEnvironmentStateSchema: z.ZodObject<{
    approved: z.ZodOptional<z.ZodObject<{
        revision: z.ZodNumber;
        approvedAt: z.ZodString;
        digest: z.ZodString;
        summary: z.ZodObject<{
            tier: z.ZodEnum<{
                sandbox: "sandbox";
                preview: "preview";
                shared: "shared";
            }>;
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                setupCommands: z.ZodNumber;
                checks: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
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
                    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            selectionMethod: z.ZodEnum<{
                full: "full";
                coverage_map: "coverage_map";
                import_graph: "import_graph";
                declared: "declared";
            }>;
            roundBudgetMin: z.ZodNumber;
            nightly: z.ZodObject<{
                enabled: z.ZodBoolean;
                cronUtc: z.ZodString;
                branch: z.ZodString;
            }, z.core.$strict>;
            services: z.ZodNumber;
            dependencies: z.ZodOptional<z.ZodObject<{
                count: z.ZodNumber;
                started: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
        check: z.ZodDefault<z.ZodObject<{
            status: z.ZodEnum<{
                failed: "failed";
                unchecked: "unchecked";
                outdated: "outdated";
                checking: "checking";
                ready: "ready";
            }>;
            failedStep: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    draft: z.ZodObject<{
        looked: z.ZodDefault<z.ZodBoolean>;
        status: z.ZodEnum<{
            none: "none";
            stale: "stale";
            ready: "ready";
        }>;
        notes: z.ZodArray<z.ZodString>;
        questions: z.ZodArray<z.ZodString>;
        pendingServices: z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                sagemaker_runtime: "sagemaker_runtime";
                http: "http";
            }>;
            target: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>;
    proposal: z.ZodOptional<z.ZodObject<{
        digest: z.ZodString;
        source: z.ZodDefault<z.ZodEnum<{
            setup: "setup";
            edited: "edited";
        }>>;
        risk: z.ZodEnum<{
            low: "low";
            medium: "medium";
            high: "high";
        }>;
        lessSafe: z.ZodArray<z.ZodString>;
        summary: z.ZodObject<{
            tier: z.ZodEnum<{
                sandbox: "sandbox";
                preview: "preview";
                shared: "shared";
            }>;
            repositories: z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                setupCommands: z.ZodNumber;
                checks: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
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
                    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            selectionMethod: z.ZodEnum<{
                full: "full";
                coverage_map: "coverage_map";
                import_graph: "import_graph";
                declared: "declared";
            }>;
            roundBudgetMin: z.ZodNumber;
            nightly: z.ZodObject<{
                enabled: z.ZodBoolean;
                cronUtc: z.ZodString;
                branch: z.ZodString;
            }, z.core.$strict>;
            services: z.ZodNumber;
            dependencies: z.ZodOptional<z.ZodObject<{
                count: z.ZodNumber;
                started: z.ZodNumber;
            }, z.core.$strict>>;
        }, z.core.$strict>;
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
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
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
                    mock: "mock";
                    preprod: "preprod";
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
        runs: z.ZodDefault<z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            setup: z.ZodArray<z.ZodString>;
            checks: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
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
                command: z.ZodString;
                selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>;
        }, z.core.$strict>>>;
        valueSources: z.ZodDefault<z.ZodArray<z.ZodObject<{
            field: z.ZodString;
            source: z.ZodUnion<readonly [z.ZodObject<{
                path: z.ZodString;
                line: z.ZodNumber;
            }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
        }, z.core.$strict>>>;
        proved: z.ZodBoolean;
        proveSteps: z.ZodArray<z.ZodObject<{
            step: z.ZodString;
            status: z.ZodEnum<{
                skipped: "skipped";
                failed: "failed";
                passed: "passed";
            }>;
        }, z.core.$strict>>;
        needs: z.ZodDefault<z.ZodObject<{
            freshSignIn: z.ZodBoolean;
            secondPerson: z.ZodBoolean;
        }, z.core.$strict>>;
        approval: z.ZodDefault<z.ZodObject<{
            status: z.ZodEnum<{
                expired: "expired";
                none: "none";
                approved: "approved";
                pending: "pending";
            }>;
            askedByYou: z.ZodOptional<z.ZodBoolean>;
            youConfirm: z.ZodOptional<z.ZodBoolean>;
            approvalId: z.ZodOptional<z.ZodString>;
            waitingFor: z.ZodOptional<z.ZodEnum<{
                second_person: "second_person";
                you_sole_owner: "you_sole_owner";
            }>>;
        }, z.core.$strict>>;
        dependencySeeds: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
            commands: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>>;
        seedRisks: z.ZodDefault<z.ZodArray<z.ZodObject<{
            dependencyId: z.ZodString;
            risk: z.ZodEnum<{
                medium: "medium";
                high: "high";
            }>;
            reason: z.ZodString;
        }, z.core.$strict>>>;
        commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
        check: z.ZodDefault<z.ZodObject<{
            status: z.ZodEnum<{
                failed: "failed";
                unchecked: "unchecked";
                outdated: "outdated";
                checking: "checking";
                ready: "ready";
            }>;
            failedStep: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type TestEnvironmentState = z.infer<typeof TestEnvironmentStateSchema>;
export declare const TestEnvProposeBodySchema: z.ZodObject<{}, z.core.$strict>;
export declare const TestEnvProveBodySchema: z.ZodObject<{
    digest: z.ZodString;
}, z.core.$strict>;
/**
 * Run the candidate check of a proposal: a request id, so a retry is one check. TS-UX-1 item 2 ("Check it works", one press): with no digest, the broker first proposes what the latest look found (as `propose`
 * does), then checks that proposal; the Prove is read from the check when it passes, with no press of its own.
 */
export declare const TestEnvCheckBodySchema: z.ZodObject<{
    digest: z.ZodOptional<z.ZodString>;
    requestId: z.ZodString;
}, z.core.$strict>;
export type TestEnvCheckBody = z.infer<typeof TestEnvCheckBodySchema>;
export declare const TestEnvApproveBodySchema: z.ZodObject<{
    digest: z.ZodString;
    expectedRevision: z.ZodNumber;
    requestId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * A maintainer's edited proposal: the whole body, validated like any other (the broker checks it again and refuses production, recordings in the shared tier and unsafe selection). `digest` is the digest of the proposal
 * the person was editing: when it is given and that is no longer the project's current proposal (someone proposed or edited since), the broker refuses the edit with `TEST_ENV_EDIT_STALE_MESSAGE` (409) instead of
 * replacing the newer one. Optional, so a client that does not send it behaves as before.
 */
export declare const TestEnvEditBodySchema: z.ZodObject<{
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
                full: "full";
                coverage_map: "coverage_map";
                import_graph: "import_graph";
                declared: "declared";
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
                mock: "mock";
                preprod: "preprod";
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
    digest: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** The fixed sentence of a refused stale edit (never the digests). */
export declare const TEST_ENV_EDIT_STALE_MESSAGE = "The proposal you edited has changed since you opened it. Reload it and make your edit again.";
/** The longest seed command line the field takes (the same bound a command line has in the settings). */
export declare const TEST_ENV_SEED_COMMAND_MAX_CHARS = 500;
/**
 * TS-UX-1: set the commands that fill one dependency with test data ("Fill it with test data"): ALL of them, one line each, in the order they run (at most `TEST_ENV_SEED_COMMANDS_MAX`). Each line is one plain line the BROKER
 * reads (the same rules as a setup command: one program, no pipes); an empty list clears them. It becomes a maintainer's edited proposal, proved and approved like any edit, and, as a seed command, a less-safe change.
 */
export declare const TestEnvSeedBodySchema: z.ZodObject<{
    digest: z.ZodString;
    dependencyId: z.ZodString;
    commands: z.ZodArray<z.ZodString>;
}, z.core.$strict>;
export type TestEnvSeedBody = z.infer<typeof TestEnvSeedBodySchema>;
export type TestEnvEditBody = z.infer<typeof TestEnvEditBodySchema>;
/** Apply a proposal's commands to the project's settings: the settings revision the person looked at, and a request id so a retry is one save. */
export declare const TestEnvApplyBodySchema: z.ZodObject<{
    digest: z.ZodString;
    requestId: z.ZodString;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export type TestEnvApplyBody = z.infer<typeof TestEnvApplyBodySchema>;
export declare const TEST_ENV_APPLY_SKIPPED: readonly ["different_directory", "too_many", "download_and_run", "not_needed"];
export declare const TestEnvApplyAnswerSchema: z.ZodObject<{
    added: z.ZodArray<z.ZodString>;
    skipped: z.ZodArray<z.ZodObject<{
        reason: z.ZodEnum<{
            not_needed: "not_needed";
            too_many: "too_many";
            different_directory: "different_directory";
            download_and_run: "download_and_run";
        }>;
        count: z.ZodNumber;
    }, z.core.$strict>>;
    settingsRevision: z.ZodNumber;
    setupCheck: z.ZodEnum<{
        not_started: "not_started";
        started: "started";
        not_needed: "not_needed";
    }>;
    state: z.ZodObject<{
        approved: z.ZodOptional<z.ZodObject<{
            revision: z.ZodNumber;
            approvedAt: z.ZodString;
            digest: z.ZodString;
            summary: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repositories: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodNumber;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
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
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                selectionMethod: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                roundBudgetMin: z.ZodNumber;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodNumber;
                dependencies: z.ZodOptional<z.ZodObject<{
                    count: z.ZodNumber;
                    started: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
            commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
            check: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    failed: "failed";
                    unchecked: "unchecked";
                    outdated: "outdated";
                    checking: "checking";
                    ready: "ready";
                }>;
                failedStep: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        draft: z.ZodObject<{
            looked: z.ZodDefault<z.ZodBoolean>;
            status: z.ZodEnum<{
                none: "none";
                stale: "stale";
                ready: "ready";
            }>;
            notes: z.ZodArray<z.ZodString>;
            questions: z.ZodArray<z.ZodString>;
            pendingServices: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    sagemaker_runtime: "sagemaker_runtime";
                    http: "http";
                }>;
                target: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        proposal: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            source: z.ZodDefault<z.ZodEnum<{
                setup: "setup";
                edited: "edited";
            }>>;
            risk: z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
            }>;
            lessSafe: z.ZodArray<z.ZodString>;
            summary: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repositories: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodNumber;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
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
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                selectionMethod: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                roundBudgetMin: z.ZodNumber;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodNumber;
                dependencies: z.ZodOptional<z.ZodObject<{
                    count: z.ZodNumber;
                    started: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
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
                        full: "full";
                        coverage_map: "coverage_map";
                        import_graph: "import_graph";
                        declared: "declared";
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
                        mock: "mock";
                        preprod: "preprod";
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
            runs: z.ZodDefault<z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                setup: z.ZodArray<z.ZodString>;
                checks: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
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
                    command: z.ZodString;
                    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            valueSources: z.ZodDefault<z.ZodArray<z.ZodObject<{
                field: z.ZodString;
                source: z.ZodUnion<readonly [z.ZodObject<{
                    path: z.ZodString;
                    line: z.ZodNumber;
                }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
            }, z.core.$strict>>>;
            proved: z.ZodBoolean;
            proveSteps: z.ZodArray<z.ZodObject<{
                step: z.ZodString;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                }>;
            }, z.core.$strict>>;
            needs: z.ZodDefault<z.ZodObject<{
                freshSignIn: z.ZodBoolean;
                secondPerson: z.ZodBoolean;
            }, z.core.$strict>>;
            approval: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    expired: "expired";
                    none: "none";
                    approved: "approved";
                    pending: "pending";
                }>;
                askedByYou: z.ZodOptional<z.ZodBoolean>;
                youConfirm: z.ZodOptional<z.ZodBoolean>;
                approvalId: z.ZodOptional<z.ZodString>;
                waitingFor: z.ZodOptional<z.ZodEnum<{
                    second_person: "second_person";
                    you_sole_owner: "you_sole_owner";
                }>>;
            }, z.core.$strict>>;
            dependencySeeds: z.ZodDefault<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                commands: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>>;
            seedRisks: z.ZodDefault<z.ZodArray<z.ZodObject<{
                dependencyId: z.ZodString;
                risk: z.ZodEnum<{
                    medium: "medium";
                    high: "high";
                }>;
                reason: z.ZodString;
            }, z.core.$strict>>>;
            commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
            check: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    failed: "failed";
                    unchecked: "unchecked";
                    outdated: "outdated";
                    checking: "checking";
                    ready: "ready";
                }>;
                failedStep: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TestEnvApplyAnswer = z.infer<typeof TestEnvApplyAnswerSchema>;
/** Ask for the second person's confirmation of a change that needs one. */
export declare const TestEnvRequestApprovalBodySchema: z.ZodObject<{
    digest: z.ZodString;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export type TestEnvRequestApprovalBody = z.infer<typeof TestEnvRequestApprovalBodySchema>;
export declare const TestEnvRequestApprovalAnswerSchema: z.ZodObject<{
    status: z.ZodEnum<{
        approved: "approved";
        pending: "pending";
    }>;
    confirmUrl: z.ZodOptional<z.ZodString>;
    state: z.ZodObject<{
        approved: z.ZodOptional<z.ZodObject<{
            revision: z.ZodNumber;
            approvedAt: z.ZodString;
            digest: z.ZodString;
            summary: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repositories: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodNumber;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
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
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                selectionMethod: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                roundBudgetMin: z.ZodNumber;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodNumber;
                dependencies: z.ZodOptional<z.ZodObject<{
                    count: z.ZodNumber;
                    started: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
            commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
            check: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    failed: "failed";
                    unchecked: "unchecked";
                    outdated: "outdated";
                    checking: "checking";
                    ready: "ready";
                }>;
                failedStep: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        draft: z.ZodObject<{
            looked: z.ZodDefault<z.ZodBoolean>;
            status: z.ZodEnum<{
                none: "none";
                stale: "stale";
                ready: "ready";
            }>;
            notes: z.ZodArray<z.ZodString>;
            questions: z.ZodArray<z.ZodString>;
            pendingServices: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    sagemaker_runtime: "sagemaker_runtime";
                    http: "http";
                }>;
                target: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        proposal: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            source: z.ZodDefault<z.ZodEnum<{
                setup: "setup";
                edited: "edited";
            }>>;
            risk: z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
            }>;
            lessSafe: z.ZodArray<z.ZodString>;
            summary: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repositories: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodNumber;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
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
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                selectionMethod: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                roundBudgetMin: z.ZodNumber;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodNumber;
                dependencies: z.ZodOptional<z.ZodObject<{
                    count: z.ZodNumber;
                    started: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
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
                        full: "full";
                        coverage_map: "coverage_map";
                        import_graph: "import_graph";
                        declared: "declared";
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
                        mock: "mock";
                        preprod: "preprod";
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
            runs: z.ZodDefault<z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                setup: z.ZodArray<z.ZodString>;
                checks: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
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
                    command: z.ZodString;
                    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            valueSources: z.ZodDefault<z.ZodArray<z.ZodObject<{
                field: z.ZodString;
                source: z.ZodUnion<readonly [z.ZodObject<{
                    path: z.ZodString;
                    line: z.ZodNumber;
                }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
            }, z.core.$strict>>>;
            proved: z.ZodBoolean;
            proveSteps: z.ZodArray<z.ZodObject<{
                step: z.ZodString;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                }>;
            }, z.core.$strict>>;
            needs: z.ZodDefault<z.ZodObject<{
                freshSignIn: z.ZodBoolean;
                secondPerson: z.ZodBoolean;
            }, z.core.$strict>>;
            approval: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    expired: "expired";
                    none: "none";
                    approved: "approved";
                    pending: "pending";
                }>;
                askedByYou: z.ZodOptional<z.ZodBoolean>;
                youConfirm: z.ZodOptional<z.ZodBoolean>;
                approvalId: z.ZodOptional<z.ZodString>;
                waitingFor: z.ZodOptional<z.ZodEnum<{
                    second_person: "second_person";
                    you_sole_owner: "you_sole_owner";
                }>>;
            }, z.core.$strict>>;
            dependencySeeds: z.ZodDefault<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                commands: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>>;
            seedRisks: z.ZodDefault<z.ZodArray<z.ZodObject<{
                dependencyId: z.ZodString;
                risk: z.ZodEnum<{
                    medium: "medium";
                    high: "high";
                }>;
                reason: z.ZodString;
            }, z.core.$strict>>>;
            commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
            check: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    failed: "failed";
                    unchecked: "unchecked";
                    outdated: "outdated";
                    checking: "checking";
                    ready: "ready";
                }>;
                failedStep: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TestEnvRequestApprovalAnswer = z.infer<typeof TestEnvRequestApprovalAnswerSchema>;
/** What an approval answers. `needs_second_person`: nothing was approved; the confirmation card is what to open. */
export declare const TestEnvApproveAnswerSchema: z.ZodObject<{
    revision: z.ZodNumber;
    digest: z.ZodString;
    replayed: z.ZodBoolean;
    state: z.ZodObject<{
        approved: z.ZodOptional<z.ZodObject<{
            revision: z.ZodNumber;
            approvedAt: z.ZodString;
            digest: z.ZodString;
            summary: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repositories: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodNumber;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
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
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                selectionMethod: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                roundBudgetMin: z.ZodNumber;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodNumber;
                dependencies: z.ZodOptional<z.ZodObject<{
                    count: z.ZodNumber;
                    started: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
            commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
            check: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    failed: "failed";
                    unchecked: "unchecked";
                    outdated: "outdated";
                    checking: "checking";
                    ready: "ready";
                }>;
                failedStep: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        draft: z.ZodObject<{
            looked: z.ZodDefault<z.ZodBoolean>;
            status: z.ZodEnum<{
                none: "none";
                stale: "stale";
                ready: "ready";
            }>;
            notes: z.ZodArray<z.ZodString>;
            questions: z.ZodArray<z.ZodString>;
            pendingServices: z.ZodArray<z.ZodObject<{
                kind: z.ZodEnum<{
                    sagemaker_runtime: "sagemaker_runtime";
                    http: "http";
                }>;
                target: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>;
        proposal: z.ZodOptional<z.ZodObject<{
            digest: z.ZodString;
            source: z.ZodDefault<z.ZodEnum<{
                setup: "setup";
                edited: "edited";
            }>>;
            risk: z.ZodEnum<{
                low: "low";
                medium: "medium";
                high: "high";
            }>;
            lessSafe: z.ZodArray<z.ZodString>;
            summary: z.ZodObject<{
                tier: z.ZodEnum<{
                    sandbox: "sandbox";
                    preview: "preview";
                    shared: "shared";
                }>;
                repositories: z.ZodArray<z.ZodObject<{
                    repositoryId: z.ZodString;
                    setupCommands: z.ZodNumber;
                    checks: z.ZodArray<z.ZodObject<{
                        id: z.ZodString;
                        label: z.ZodString;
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
                        selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                    }, z.core.$strict>>;
                }, z.core.$strict>>;
                selectionMethod: z.ZodEnum<{
                    full: "full";
                    coverage_map: "coverage_map";
                    import_graph: "import_graph";
                    declared: "declared";
                }>;
                roundBudgetMin: z.ZodNumber;
                nightly: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    cronUtc: z.ZodString;
                    branch: z.ZodString;
                }, z.core.$strict>;
                services: z.ZodNumber;
                dependencies: z.ZodOptional<z.ZodObject<{
                    count: z.ZodNumber;
                    started: z.ZodNumber;
                }, z.core.$strict>>;
            }, z.core.$strict>;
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
                        full: "full";
                        coverage_map: "coverage_map";
                        import_graph: "import_graph";
                        declared: "declared";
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
                        mock: "mock";
                        preprod: "preprod";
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
            runs: z.ZodDefault<z.ZodArray<z.ZodObject<{
                repositoryId: z.ZodString;
                setup: z.ZodArray<z.ZodString>;
                checks: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    label: z.ZodString;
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
                    command: z.ZodString;
                    selectArgs: z.ZodOptional<z.ZodArray<z.ZodString>>;
                }, z.core.$strict>>;
            }, z.core.$strict>>>;
            valueSources: z.ZodDefault<z.ZodArray<z.ZodObject<{
                field: z.ZodString;
                source: z.ZodUnion<readonly [z.ZodObject<{
                    path: z.ZodString;
                    line: z.ZodNumber;
                }, z.core.$strict>, z.ZodLiteral<"model">, z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodString, z.ZodLiteral<"person">]>]>;
            }, z.core.$strict>>>;
            proved: z.ZodBoolean;
            proveSteps: z.ZodArray<z.ZodObject<{
                step: z.ZodString;
                status: z.ZodEnum<{
                    skipped: "skipped";
                    failed: "failed";
                    passed: "passed";
                }>;
            }, z.core.$strict>>;
            needs: z.ZodDefault<z.ZodObject<{
                freshSignIn: z.ZodBoolean;
                secondPerson: z.ZodBoolean;
            }, z.core.$strict>>;
            approval: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    expired: "expired";
                    none: "none";
                    approved: "approved";
                    pending: "pending";
                }>;
                askedByYou: z.ZodOptional<z.ZodBoolean>;
                youConfirm: z.ZodOptional<z.ZodBoolean>;
                approvalId: z.ZodOptional<z.ZodString>;
                waitingFor: z.ZodOptional<z.ZodEnum<{
                    second_person: "second_person";
                    you_sole_owner: "you_sole_owner";
                }>>;
            }, z.core.$strict>>;
            dependencySeeds: z.ZodDefault<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                name: z.ZodString;
                commands: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>>>;
            seedRisks: z.ZodDefault<z.ZodArray<z.ZodObject<{
                dependencyId: z.ZodString;
                risk: z.ZodEnum<{
                    medium: "medium";
                    high: "high";
                }>;
                reason: z.ZodString;
            }, z.core.$strict>>>;
            commandsNotInSettings: z.ZodDefault<z.ZodNumber>;
            check: z.ZodDefault<z.ZodObject<{
                status: z.ZodEnum<{
                    failed: "failed";
                    unchecked: "unchecked";
                    outdated: "outdated";
                    checking: "checking";
                    ready: "ready";
                }>;
                failedStep: z.ZodOptional<z.ZodString>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
    }, z.core.$strict>;
}, z.core.$strict>;
export type TestEnvApproveAnswer = z.infer<typeof TestEnvApproveAnswerSchema>;
