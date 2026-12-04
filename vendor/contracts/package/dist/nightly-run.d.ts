import { z } from "zod";
/** The worker feature that lists the nightly run. A nightly operation is never sent to a worker that does not list it (an older worker would run the payload's `workflowMode: "CHECKS"` as a task with no checks). */
export declare const NIGHTLY_RUN_FEATURE: "task.nightlyRun.v1";
/** The task purpose of a nightly run. */
export declare const NIGHTLY_RUN_PURPOSE: "nightly_run";
/** The origin of the work: the project pays for it, never a person or an agent. */
export declare const NIGHTLY_RUN_ORIGIN: "nightly";
/** The most a nightly run may take on a worker, from the start of its operation to its result: an hour and a half of testing, with room (the design estimates 45 minutes for a repository). */
export declare const NIGHTLY_RUN_WALL_CLOCK_MS: number;
/** What the broker fixed when the fire started the run. `headSha` is the commit the BROKER resolved for the branch; the worker refuses a workspace that holds any other. */
export declare const NightlyRunWireSchema: z.ZodObject<{
    slotId: z.ZodString;
    envRevision: z.ZodNumber;
    branch: z.ZodString;
    headSha: z.ZodString;
}, z.core.$strict>;
export type NightlyRunWire = z.infer<typeof NightlyRunWireSchema>;
/** What the worker is sent: the four facts and the APPROVED environment of that revision, read by the broker from its own record when the operation was made (never from the worker, never from the task's request). */
export declare const NightlyRunPayloadSchema: z.ZodObject<{
    slotId: z.ZodString;
    envRevision: z.ZodNumber;
    branch: z.ZodString;
    headSha: z.ZodString;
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
export type NightlyRunPayload = z.infer<typeof NightlyRunPayloadSchema>;
/** The most the callback body (the result and its coverage map) may be: the control plane's request limit is 6 MB, and the body is JSON. Above this the map is not sent (`coverageMapSkipped`). */
export declare const NIGHTLY_CALLBACK_BODY_MAX_BYTES: number;
/**
 * Why a night did not finish, in fixed words (the worker says one; the broker also writes `infra` when an operation ends with no report). None of them is the project's fault, so none of them moves the project's health:
 * `branch_moved` the default branch moved between the broker's read and the clone; `wall_clock` the night ran out of its time; `worker_refused` this worker cannot run this night (a workspace it will not test, an
 * environment it cannot run); `infra` anything else on Rovara's side. Only `infra` is retried (once, the same day).
 */
export declare const NIGHT_FAILED_REASONS: readonly ["branch_moved", "wall_clock", "worker_refused", "infra"];
export type NightFailedReason = (typeof NIGHT_FAILED_REASONS)[number];
/** Why a project's nights cannot run at all today (the broker's fire says so; it is never "needs repair"). */
export declare const NIGHT_UNAVAILABLE_REASONS: readonly ["services_unsupported", "registries_unsupported", "branch_not_default"];
export type NightUnavailableReason = (typeof NIGHT_UNAVAILABLE_REASONS)[number];
/** The body of the one worker-to-broker action: the result and, when the run recorded one, its coverage map (both read again by the broker's own contracts), or the word for why the night did not finish. */
export declare const NightlyResultCallbackBodySchema: z.ZodUnion<readonly [z.ZodObject<{
    result: z.ZodUnknown;
    coverageMap: z.ZodOptional<z.ZodUnknown>;
}, z.core.$strict>, z.ZodObject<{
    failed: z.ZodObject<{
        reason: z.ZodEnum<{
            branch_moved: "branch_moved";
            wall_clock: "wall_clock";
            worker_refused: "worker_refused";
            infra: "infra";
        }>;
    }, z.core.$strict>;
}, z.core.$strict>]>;
export type NightlyResultCallbackBody = z.infer<typeof NightlyResultCallbackBodySchema>;
