import { z } from "zod";
/** The fixed EC2 Docker host profile: the setup runtime's standard profile. Its socket is the host's own. (Rovara machines are x86; the Mac's own profile is `darwin-arm64-colima-v1`.) */
export declare const LINUX_DOCKER_PROFILE_IDS: readonly ["linux-x64-docker-v1"];
export declare function isLinuxDockerProfile(profileId: unknown): profileId is (typeof LINUX_DOCKER_PROFILE_IDS)[number];
/** Broker-minted, single-use capability for one exact host/profile/catalog installation attempt. */
export declare const RuntimeInstallChallengeSchema: z.ZodObject<{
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
export type RuntimeInstallChallenge = z.infer<typeof RuntimeInstallChallengeSchema>;
export declare const RuntimeInstallProbeIdSchema: z.ZodEnum<{
    "source-interface-positive/v1": "source-interface-positive/v1";
    "process-response-positive/v1": "process-response-positive/v1";
    "process-response-negative/v1": "process-response-negative/v1";
}>;
/**
 * What bounds the installed-runtime manifest. The manifest is one part of the qualification proposal, and the whole proposal (probe evidence included) may not exceed
 * WEB_API_PROBE_PROPOSAL_MAX_BYTES (5 MiB; the registrar retains the exact bytes). So the bound that matters is a byte budget, not a file count: the entries may take at most
 * 2 MiB of canonical JSON, which is 40% of the proposal and leaves 3 MiB for the probes (their evidence is a few KiB each in practice). An entry averages about 134 bytes
 * (the whole installed tree of about 4,600 files is about 0.6 MiB), so the budget holds roughly 15,000 files: three times today's tree, so ordinary growth of the packaged
 * code does not break qualification, while a tree that would crowd the probe evidence out of the proposal is still refused. The entry count is only a cheap guard on the
 * walk itself, before any hashing: the power of two just above what the byte budget holds at that average.
 */
export declare const RUNTIME_INSTALL_MANIFEST_MAX_BYTES: number;
export declare const RUNTIME_INSTALL_MANIFEST_MAX_ENTRIES = 16384;
export declare const RuntimeInstallManifestSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"installed-runtime-manifest/v1">;
    entries: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        sha256: z.ZodString;
    }, z.core.$strict>>;
    sha256: z.ZodString;
}, z.core.$strict>;
/** Operator proposal is evidence only. It deliberately has no caller-controlled READY or catalog-record field. */
export declare const RuntimeInstallationProposalSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"runtime-installation-proposal/v1">;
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
        version: z.ZodLiteral<"v22.24.0">;
        platform: z.ZodString;
        arch: z.ZodString;
    }, z.core.$strict>;
    execution: z.ZodObject<{
        launchConfigDigest: z.ZodString;
        list: z.ZodObject<{
            stdout: z.ZodObject<{
                bytesBase64: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>;
            stderr: z.ZodObject<{
                bytesBase64: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>;
            exitCode: z.ZodLiteral<0>;
        }, z.core.$strict>;
        run: z.ZodObject<{
            stdout: z.ZodObject<{
                bytesBase64: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>;
            stderr: z.ZodObject<{
                bytesBase64: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>;
            runStartCapture: z.ZodObject<{
                bytesBase64: z.ZodString;
                sha256: z.ZodString;
            }, z.core.$strict>;
            launchId: z.ZodString;
            exitCode: z.ZodLiteral<1>;
            signal: z.ZodNull;
            timedOut: z.ZodLiteral<false>;
            aborted: z.ZodLiteral<false>;
        }, z.core.$strict>;
        workerCleanup: z.ZodObject<{
            confirmed: z.ZodLiteral<true>;
            serverListening: z.ZodLiteral<false>;
            socketPresent: z.ZodLiteral<false>;
            aliasEntryPresent: z.ZodLiteral<false>;
            privateSentinelPresent: z.ZodLiteral<false>;
        }, z.core.$strict>;
    }, z.core.$strict>;
    probes: z.ZodArray<z.ZodObject<{
        probeId: z.ZodEnum<{
            "source-interface-positive/v1": "source-interface-positive/v1";
            "process-response-positive/v1": "process-response-positive/v1";
            "process-response-negative/v1": "process-response-negative/v1";
        }>;
        requestCorrelationId: z.ZodString;
        expectedOutcome: z.ZodEnum<{
            PASS: "PASS";
            EXPECTED_FAILURE: "EXPECTED_FAILURE";
        }>;
        observedOutcome: z.ZodEnum<{
            PASS: "PASS";
            EXPECTED_FAILURE: "EXPECTED_FAILURE";
        }>;
        candidateExitCode: z.ZodLiteral<0>;
        cleanup: z.ZodObject<{
            candidateContainers: z.ZodLiteral<0>;
            bridgeListening: z.ZodLiteral<false>;
            scratchRemoved: z.ZodLiteral<true>;
            sentinelRemoved: z.ZodLiteral<true>;
        }, z.core.$strict>;
        containmentReceipt: z.ZodObject<{
            bytesBase64: z.ZodString;
            sha256: z.ZodString;
        }, z.core.$strict>;
        assertionReceipt: z.ZodObject<{
            bytesBase64: z.ZodString;
            sha256: z.ZodString;
        }, z.core.$strict>;
        captures: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            bytesBase64: z.ZodString;
            sha256: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type RuntimeInstallationProposal = z.infer<typeof RuntimeInstallationProposalSchema>;
export declare function runtimeInstallationProposalSha256(value: unknown): string;
export declare function runtimeInstallChallengeDigest(challengeInput: unknown): string;
