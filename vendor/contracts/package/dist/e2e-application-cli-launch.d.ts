import { z } from "zod";
/** The exact private launch sidecar consumed by the installed application CLI host. */
export declare const E2EApplicationCliLaunchContextSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<"e2e-application-cli-launch/v1">;
    launchId: z.ZodString;
    shardId: z.ZodString;
    compiledInventoryDigest: z.ZodString;
    groupCompiledInventoryDigest: z.ZodString;
    bindingDigest: z.ZodString;
    roundId: z.ZodString;
    runId: z.ZodString;
    cliHost: z.ZodObject<{
        profileId: z.ZodString;
        descriptor: z.ZodObject<{
            entryPointId: z.ZodString;
            entryPointManifestDigest: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>;
    selectedTarget: z.ZodDiscriminatedUnion<[z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"web">;
        browser: z.ZodEnum<{
            chromium: "chromium";
            firefox: "firefox";
            webkit: "webkit";
        }>;
        viewport: z.ZodObject<{
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"api">;
        protocol: z.ZodLiteral<"http">;
        originRef: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"mobile">;
        os: z.ZodEnum<{
            android: "android";
            ios: "ios";
        }>;
        appId: z.ZodString;
        deviceProfileId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"desktop">;
        os: z.ZodEnum<{
            linux: "linux";
            macos: "macos";
            windows: "windows";
        }>;
        driver: z.ZodEnum<{
            electron: "electron";
            native: "native";
        }>;
        appId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        targetId: z.ZodString;
        applicationId: z.ZodString;
        runtimeProfileId: z.ZodString;
        accountProfileId: z.ZodString;
        kind: z.ZodLiteral<"contract">;
        requestedTargetId: z.ZodString;
        adapterProfileId: z.ZodString;
    }, z.core.$strict>], "kind">;
    transportId: z.ZodString;
    transportCorrelationId: z.ZodString;
    deadlineAt: z.ZodString;
}, z.core.$strict>;
export type E2EApplicationCliLaunchContext = Readonly<z.infer<typeof E2EApplicationCliLaunchContextSchema>>;
