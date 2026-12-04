import { z } from "zod";
import { type RuntimeInstallChallenge } from "./runtime-installation.js";
import type { E2ERegisteredRuntime } from "./e2e-runtime-registration.js";
/** How long a web/API challenge lives: eleven probe runs, including two builds, take far longer than the five minutes a P0 challenge gets. */
export declare const WEB_API_CHALLENGE_LIFETIME_MS: number;
/** The web/API application runtime profile and the one scope its qualification proves. */
export declare const WEB_API_RUNTIME_PROFILE_ID: "linux-x64-web-api-v1";
/** The CPU architecture the web/API runtime qualifies on: every Rovara machine is x86 (a Linux x64 host). */
export declare const WEB_API_PROFILE_ARCH: "x64";
/** The id before the x86 flip. Only an approval or a stored proposal written then may still name it; nothing issues it, registers it or finds a ready runtime of it. */
export declare const WEB_API_LEGACY_ARM_PROFILE_ID: "linux-arm64-web-api-v1";
export declare const WEB_API_RUNTIME_SCOPE: "application-web-api/v1";
/** The build commands of `build-imds-denial-v1` and `build-lateral-denial-v1` exit with this code when what they try to reach is unreachable. */
export declare const WEB_API_IMDS_DENIAL_EXIT_CODE: 7;
/**
 * The route the three agent qualification probes (M1.4 Task 4.5) run under: the scripted double `rovara-scripted/v1`, which answers from a script, never reaches a provider and never
 * spends. A test keeps the revision equal to the one derived from the scripted route's definition, and the limits equal to those the broker derives from its budgets.
 */
export declare const WEB_API_AGENT_PROBE_ROUTE: Readonly<{
    routeId: "rovara-scripted/v1";
    routeRevision: "r1-51628bfc25fa";
}>;
export declare const WEB_API_AGENT_PROBE_LIMITS: Readonly<{
    runTimeoutMs: 1200000;
    startupTimeoutMs: 10000;
    preparationTimeoutMs: 10000;
    caseTimeoutMs: 300000;
    maxActionsPerCase: 54;
    maxModelRequests: 40;
    maxInputTokens: 400000;
    maxOutputTokens: 40960;
    maxSpendUsd: null;
}>;
/** The goal of the one AI-navigated step every agent probe runs, and its bound on actions. The scripted double is keyed by this goal's digest; the probe assets pin it too. */
export declare const WEB_API_AGENT_PROBE_GOAL = "Export the orders as a CSV file";
export declare const WEB_API_AGENT_PROBE_MAX_ACTIONS = 4;
/**
 * The page the isolation probe's guard serves itself, and the marker it carries once the guard has checked an earlier request before answering it. The probe's last step loads the page
 * and asserts the marker is visible, after the AI-navigated step (which runs with the model channel open), so the probe passes only if the guard's in-request checks ran.
 */
export declare const WEB_API_AGENT_GUARD_PAGE_PATH = "/__rovara-guard";
export declare const WEB_API_AGENT_GUARD_MARKER_TESTID = "guard-in-request-checks";
/** What a probe must show for it to count as its expected failure; anything else is a different failure. */
type ExpectedFailureCause = Readonly<{
    kind: "assertion";
    assertionKind: "csv" | "http-status";
}> | Readonly<{
    kind: "blocked-host";
    host: string;
}> | Readonly<{
    kind: "build-failed";
}>
/** The case is UNKNOWN with this one code as its only reason, the run available, no assertion failed, and the pinned receipts and downloads (Task 4.5). */
 | Readonly<{
    kind: "agent-unknown";
    code: string;
}>
/**
 * The case is UNKNOWN because the app called an origin no approved mock matched: here, exactly one call, to the sinkhole. `failedAssertionKinds` is the exact list of assertion kinds that
 * must also have failed: none for the probe whose every assertion holds, and `http-status` for the API egress probe, whose failed assertion proves that the IP literal it dialed was blocked.
 */
 | Readonly<{
    kind: "unmocked-external-call"; /** The reason the run must give; for a web probe it is the `expectedReason` of the installed asset, and a test keeps the two equal. */
    reason: string;
    failedAssertionKinds: readonly string[];
}>;
/**
 * What an agent probe's run must show of the AI navigation, beyond the collector's verdict: the scripted route, how many model calls were made (every one `ok`), how many of
 * them the report accounts for (the receipts of a case that is not blocked), how many downloads were captured, and the only reasons a case may give for not passing.
 */
type AgentPin = Readonly<{
    receipts: number;
    verifiedReceipts: number;
    downloads: number;
    caseReasons: readonly string[];
}>;
type RequiredProbe = Readonly<{
    probeId: string; /** sha256 of the installed probe asset file; a test keeps it equal to the shipped bytes. */
    assetDigest: string;
    kind: "web" | "api" | "build";
    expectedOutcome: "PASS" | "EXPECTED_FAILURE";
    cause: ExpectedFailureCause | null;
    /** sha256 of the canonical scenario the probe runs through the real collector; null for the build probe. A test recomputes it from the production plan builder. */
    scenarioDigest: string | null;
    /** The digest of the whole scenario bundle the probe is admitted under (deterministic for the pinned app); null for the build probe. */
    bundleDigest: string | null;
    /** sha256 of the canonical build command the probe runs; null unless the probe is a build probe. A test recomputes it from the installed probe asset. */
    buildCommandDigest: string | null;
    /** True when the probe's retained evidence must carry the executor's Chromium sandbox attestation, and the registrar re-judges it. */
    chromiumSandbox?: true;
    /** Present on the agent probes (Task 4.5): the observation then also carries the agent facts, and the pinned ones are what the oracle holds them to. */
    agent?: AgentPin;
    /** True on the probe that is handed LIVE private-network targets (a resolver and the host, both known to answer from the host side): its evidence must carry them and the oracle requires them. */
    liveTargets?: true;
    /** Present on the probes that exercise an external-origin mock: the observation then also carries the mock consumptions and unmocked calls the collector derived. */
    mock?: true;
}>;
/** Where each probe's asset sits in the installed-runtime manifest, which therefore proves the installed bytes. */
export declare const webApiProbeAssetManifestPath: (probeId: string) => string;
export declare const WEB_API_REQUIRED_PROBES: readonly RequiredProbe[];
export declare const WEB_API_REQUIRED_PROBE_IDS: [string, ...string[]];
/** The probes M1.3 qualified runners with, in order: a qualification record from before the agent probes carries exactly these. */
export declare const WEB_API_BASE_PROBE_COUNT = 11;
/** The probes a qualification held before the private-network probe (the eleven base probes and the three agent probes): a record of that time stays valid and is merely missing the last one. */
export declare const WEB_API_BEFORE_PRIVATE_NETWORK_PROBE_COUNT = 14;
/** The agent probes of Task 4.5. A runtime descriptor lists the `agent` step only for a qualification that holds all three. */
export declare const WEB_API_AGENT_PROBE_IDS: readonly string[];
/** The variables through which the host hands the private-network probe its live targets (the guard reads exactly these). */
export declare const WEB_API_PROBE_LIVE_TARGET_ENV: Readonly<{
    readonly resolver: "ROVARA_PROBE_LIVE_RESOLVER";
    readonly host: "ROVARA_PROBE_LIVE_HOST";
}>;
/** An IPv4 address in 10/8, 172.16/12, 192.168/16 or 100.64/10 (the ranges the host firewall walls off from the app network; link-local and loopback are not "live targets"). */
export declare function isWebApiPrivateIpv4(value: string): boolean;
/**
 * The two live private targets of the private-network probe: the runner's real VPC resolver and the runner's own private address. Both answer from the host side (the resolver on TCP and UDP 53, the
 * host with a connection or a reset), so from the app network a blocked attempt means a wall, never an address nothing listens on. The host reads them (the resolver from the worker's resolv.conf, the
 * host from the challenge endpoint) and the evidence records them.
 */
export declare const WebApiProbeLiveTargetsSchema: z.ZodObject<{
    resolver: z.ZodString;
    host: z.ZodString;
}, z.core.$strict>;
export type WebApiProbeLiveTargets = z.infer<typeof WebApiProbeLiveTargetsSchema>;
/**
 * The probes whose pass shows the sandbox cannot reach outside the run: the app and the browser are refused a public address, the app is refused the host on its own bridge and every private-network
 * address (the metadata and resolver link-local addresses, link-local, 10/8, 172.16/12, 192.168/16 and 100.64/10), and the build container is refused the cloud metadata address and a private one.
 * A browser check runs only on a runtime whose registered probe manifests list ALL of them (a row is registered only when the registrar re-judged each probe, so the manifest is the record that they
 * passed). A qualification from before a probe was added lacks it, and so is not a runtime a browser check may use until it is qualified again.
 */
export declare const SANDBOX_EGRESS_PROBE_IDS: readonly string[];
/**
 * Whether a registered row's probe manifest lists every probe of `SANDBOX_EGRESS_PROBE_IDS`. The walls are the runtime's, not one kind's (the app network, the build network and the host firewall serve
 * the web and the API rows alike), so the registrar lists these probes on BOTH rows of a qualification (`e2eWebApiRuntimeRecords`) besides the probes of the row's own kind. A row written before a probe
 * was added lacks it and proves nothing until the runtime is qualified again.
 */
export declare function webApiRuntimeRowProvesSandbox(row: Pick<E2ERegisteredRuntime, "probeManifest">): boolean;
/** Where the qualification app (the fixture every probe runs against) sits in the installed-runtime manifest, which therefore proves its installed bytes. */
export declare const WEB_API_QUALIFICATION_APP_MANIFEST_PREFIX: "packages/verifier/assets/qualification-app/";
/** The digest of the installed qualification app tree; a test keeps it equal to the shipped files. */
export declare const WEB_API_QUALIFICATION_APP_TREE_DIGEST = "2e698a8666056c0875b61e180cbccfc1fcb6da60fc90f30f11f57615e6cac236";
/** The digest of a file tree given as app-relative paths and file digests, independent of listing order. */
export declare function webApiQualificationAppTreeDigest(files: readonly Readonly<{
    path: string;
    sha256: string;
}>[]): string;
/** The facts about one probe run that qualification judges. It is evidence, never a verdict. */
export declare const WebApiProbeObservationSchema: z.ZodObject<{
    collectorStatus: z.ZodNullable<z.ZodEnum<{
        FAILED: "FAILED";
        UNKNOWN: "UNKNOWN";
        PASS: "PASS";
    }>>;
    runUnavailableReason: z.ZodNullable<z.ZodString>;
    failedAssertionKinds: z.ZodArray<z.ZodString>;
    blockedHosts: z.ZodArray<z.ZodString>;
    buildExitCode: z.ZodNullable<z.ZodNumber>;
    mockConsumptions: z.ZodOptional<z.ZodObject<{
        success: z.ZodNumber;
        refusal: z.ZodNumber;
        invalidData: z.ZodNumber;
    }, z.core.$strict>>;
    unmockedCalls: z.ZodOptional<z.ZodObject<{
        sinkhole: z.ZodNumber;
        mocked: z.ZodNumber;
    }, z.core.$strict>>;
    runReason: z.ZodOptional<z.ZodString>;
    agent: z.ZodOptional<z.ZodObject<{
        routeId: z.ZodNullable<z.ZodString>;
        receipts: z.ZodNumber;
        okReceipts: z.ZodNumber;
        verifiedReceipts: z.ZodNumber;
        downloads: z.ZodNumber;
        caseReasons: z.ZodArray<z.ZodString>;
        unmockedCalls: z.ZodObject<{
            sinkhole: z.ZodNumber;
            mocked: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    liveTargets: z.ZodOptional<z.ZodObject<{
        resolver: z.ZodString;
        host: z.ZodString;
    }, z.core.$strict>>;
    attempts: z.ZodNumber;
    skipped: z.ZodNumber;
    flaky: z.ZodNumber;
    evidenceDigest: z.ZodString;
}, z.core.$strict>;
export type WebApiProbeObservation = z.infer<typeof WebApiProbeObservationSchema>;
/** The whole canonical proposal, evidence included, may not exceed this: the proposal schema refuses a larger one (`probe-evidence-oversized`), so the registrar writes nothing for it. */
export declare const WEB_API_PROBE_PROPOSAL_MAX_BYTES: number;
/**
 * The run id of one probe, derived from the challenge it answers: a UUID taken from the challenge digest (which covers the
 * challenge id and secret) and the probe id. The qualifier runs the probe under exactly this id and the registrar requires the retained
 * evidence to carry it, so a run recorded for another challenge cannot stand in for this one.
 */
export declare function webApiProbeRunId(challenge: RuntimeInstallChallenge, probeId: string): string;
/**
 * The retained bytes one probe's observation is derived from, embedded in the proposal like P0 embeds its report bytes. The registrar re-derives the
 * observation from this and nothing else. `collected` is a run the real collector read: the scenario bundle that ran, the collector's wire
 * collection (every raw report and proof byte, base64) and its oracle, and, for web probes, the executor's blocked-requests file (and, for the sandbox probe, its Chromium sandbox attestation). `unavailable`
 * is a run that produced nothing to collect, with the host's structured build result when the build is what stopped it.
 */
export declare const WebApiProbeEvidenceSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"collected">;
    runId: z.ZodString;
    scenarioBundle: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    collection: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    oracle: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    blockedRequestsBase64: z.ZodNullable<z.ZodString>;
    chromiumSandboxBase64: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    liveTargets: z.ZodOptional<z.ZodObject<{
        resolver: z.ZodString;
        host: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"unavailable">;
    runId: z.ZodString;
    reason: z.ZodString;
    build: z.ZodNullable<z.ZodObject<{
        commandIndex: z.ZodNumber;
        exitCode: z.ZodNullable<z.ZodNumber>;
        command: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
export type WebApiProbeEvidence = z.infer<typeof WebApiProbeEvidenceSchema>;
/** What a probe runner returns: the observed facts and the evidence they were derived from. */
export type WebApiProbeRun = Readonly<{
    observation: WebApiProbeObservation;
    evidence: WebApiProbeEvidence;
}>;
export type WebApiProbeVerdict = Readonly<{
    ok: true;
}> | Readonly<{
    ok: false;
    reason: string;
}>;
/**
 * The pure oracle for one probe. An expected failure counts only when it failed for its stated cause; a pass where a failure was
 * required, a failure for another cause, and anything skipped, flaky or retried each reject with a stable reason.
 */
export declare function evaluateWebApiProbeObservation(probeId: string, observationInput: unknown): WebApiProbeVerdict;
/**
 * The web/API qualification proposal. Each probe record carries the retained evidence its observation was derived from; this schema checks
 * its shape, the pinned assets and the size bound, and the registrar re-derives every observation from the evidence and checks that it
 * binds to the challenge (`assertRunBoundProbeEvidence`). Its `state` is a label, not an authority: the schema re-judges every recorded observation
 * with the same pure oracle the qualifier used, so a proposal can only parse as READY when its evidence shows the required outcomes.
 */
export declare const WebApiRuntimeInstallProposalSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"runtime-installation-proposal/v2">;
    state: z.ZodLiteral<"READY">;
    profileId: z.ZodLiteral<"linux-x64-web-api-v1">;
    scope: z.ZodLiteral<"application-web-api/v1">;
    challenge: z.ZodObject<{
        schemaVersion: z.ZodLiteral<"runtime-install-challenge/v1">;
        challengeId: z.ZodString;
        challengeSecret: z.ZodString;
        issuedAt: z.ZodString;
        expiresAt: z.ZodString;
        issuedByOwnerKey: z.ZodString;
        issuedBySubject: z.ZodString;
        binding: z.ZodObject<{
            deploymentMode: z.ZodLiteral<"ec2-ebs">;
            launchTemplateId: z.ZodString;
            subnets: z.ZodArray<z.ZodObject<{
                availabilityZone: z.ZodString;
                subnetId: z.ZodString;
            }, z.core.$strict>>;
            volumeSizeGiB: z.ZodNumber;
            volumeType: z.ZodEnum<{
                gp3: "gp3";
            }>;
        }, z.core.$strict>;
        setupCatalogId: z.ZodString;
        featureCatalogId: z.ZodString;
        profileId: z.ZodEnum<{
            "linux-x64-web-api-v1": "linux-x64-web-api-v1";
            "darwin-arm64-colima-v1": "darwin-arm64-colima-v1";
            "linux-x64-docker-v1": "linux-x64-docker-v1";
        }>;
        endpoint: z.ZodString;
        generation: z.ZodNumber;
        transportCorrelationId: z.ZodString;
        probeCorrelations: z.ZodObject<{
            sourceInterface: z.ZodString;
            featurePositive: z.ZodString;
            featureNegative: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>;
    createdAt: z.ZodString;
    manifest: z.ZodObject<{
        schemaVersion: z.ZodLiteral<"installed-runtime-manifest/v1">;
        entries: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            sha256: z.ZodString;
        }, z.core.$strict>>;
        sha256: z.ZodString;
    }, z.core.$strict>;
    runnerEnvironment: z.ZodObject<{
        ci: z.ZodLiteral<true>;
        trustNoticeShown: z.ZodLiteral<false>;
        os: z.ZodString;
        arch: z.ZodString;
        runtime: z.ZodString;
    }, z.core.$strict>;
    runnerToolchain: z.ZodObject<{
        execPath: z.ZodString;
        version: z.ZodLiteral<"v22.23.2">;
        platform: z.ZodString;
        arch: z.ZodString;
    }, z.core.$strict>;
    probes: z.ZodArray<z.ZodObject<{
        probeId: z.ZodEnum<{
            [x: string]: string;
        }>;
        kind: z.ZodEnum<{
            build: "build";
            api: "api";
            web: "web";
        }>;
        expectedOutcome: z.ZodEnum<{
            PASS: "PASS";
            EXPECTED_FAILURE: "EXPECTED_FAILURE";
        }>;
        observedOutcome: z.ZodEnum<{
            PASS: "PASS";
            EXPECTED_FAILURE: "EXPECTED_FAILURE";
        }>;
        assetDigest: z.ZodString;
        observation: z.ZodObject<{
            collectorStatus: z.ZodNullable<z.ZodEnum<{
                FAILED: "FAILED";
                UNKNOWN: "UNKNOWN";
                PASS: "PASS";
            }>>;
            runUnavailableReason: z.ZodNullable<z.ZodString>;
            failedAssertionKinds: z.ZodArray<z.ZodString>;
            blockedHosts: z.ZodArray<z.ZodString>;
            buildExitCode: z.ZodNullable<z.ZodNumber>;
            mockConsumptions: z.ZodOptional<z.ZodObject<{
                success: z.ZodNumber;
                refusal: z.ZodNumber;
                invalidData: z.ZodNumber;
            }, z.core.$strict>>;
            unmockedCalls: z.ZodOptional<z.ZodObject<{
                sinkhole: z.ZodNumber;
                mocked: z.ZodNumber;
            }, z.core.$strict>>;
            runReason: z.ZodOptional<z.ZodString>;
            agent: z.ZodOptional<z.ZodObject<{
                routeId: z.ZodNullable<z.ZodString>;
                receipts: z.ZodNumber;
                okReceipts: z.ZodNumber;
                verifiedReceipts: z.ZodNumber;
                downloads: z.ZodNumber;
                caseReasons: z.ZodArray<z.ZodString>;
                unmockedCalls: z.ZodObject<{
                    sinkhole: z.ZodNumber;
                    mocked: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>>;
            liveTargets: z.ZodOptional<z.ZodObject<{
                resolver: z.ZodString;
                host: z.ZodString;
            }, z.core.$strict>>;
            attempts: z.ZodNumber;
            skipped: z.ZodNumber;
            flaky: z.ZodNumber;
            evidenceDigest: z.ZodString;
        }, z.core.$strict>;
        evidence: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"collected">;
            runId: z.ZodString;
            scenarioBundle: z.ZodRecord<z.ZodString, z.ZodUnknown>;
            collection: z.ZodRecord<z.ZodString, z.ZodUnknown>;
            oracle: z.ZodRecord<z.ZodString, z.ZodUnknown>;
            blockedRequestsBase64: z.ZodNullable<z.ZodString>;
            chromiumSandboxBase64: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            liveTargets: z.ZodOptional<z.ZodObject<{
                resolver: z.ZodString;
                host: z.ZodString;
            }, z.core.$strict>>;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"unavailable">;
            runId: z.ZodString;
            reason: z.ZodString;
            build: z.ZodNullable<z.ZodObject<{
                commandIndex: z.ZodNumber;
                exitCode: z.ZodNullable<z.ZodNumber>;
                command: z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$strict>>;
        }, z.core.$strict>], "kind">;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type WebApiRuntimeInstallProposal = z.infer<typeof WebApiRuntimeInstallProposalSchema>;
/**
 * Whether a qualification proposal holds all three agent probes, each accepted (the schema re-judges every recorded observation, so a parsed proposal that has them has them
 * accepted). Only then may the web runtime descriptor list the `agent` step; a record from before Task 4.5 does not, and stays valid without it.
 */
export declare function webApiProposalQualifiesAgent(proposal: Pick<WebApiRuntimeInstallProposal, "probes">): boolean;
export declare function webApiRuntimeInstallProposalSha256(value: unknown): string;
/**
 * The fixed network policy this profile enforces: an internal per-run network for app and executor, outside egress denied, metadata unreachable, and every
 * untrusted container walled off from the host and private ranges (builds keep the internet). v2 added the last two; its digest differs from v1's, so a
 * runner registered before the walls existed no longer matches the capabilities the planner requires and has to be requalified.
 */
export declare const WEB_API_NETWORK_POLICY: Readonly<{
    schemaVersion: "e2e-web-api-network-policy/v2";
    appNetwork: "per-run-internal";
    outsideEgress: "denied";
    instanceMetadata: "unreachable";
    buildNetwork: "per-run-internet-only";
    hostAccess: "denied";
    privateRanges: "denied";
}>;
export declare const WEB_API_NETWORK_POLICY_DIGEST: string;
export {};
