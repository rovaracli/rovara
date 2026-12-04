import { z } from "zod";
/** The window the activity ranking looks at, in days. */
export declare const WIKI_MAP_ACTIVITY_DAYS = 90;
/** Bounds (all shown in the map's `limits`): repositories mapped, areas listed per repository, commit-count request budget per project, module pages per repository and pages per project. */
export declare const WIKI_MAP_LIMITS: {
    readonly repositories: 20;
    readonly areasPerRepository: 40;
    readonly activityRequests: 160;
    readonly modulePagesPerRepository: 40;
    readonly pagesPerProject: 300;
    readonly directoryWalkRequests: 80;
    readonly directoryWalkDepth: 6;
    readonly treeEntries: 200000;
};
export declare const WIKI_MAP_AREA_KINDS: readonly ["source", "tests", "docs", "config", "other"];
export declare const WikiMapAreaSchema: z.ZodObject<{
    path: z.ZodString;
    files: z.ZodNumber;
    kind: z.ZodEnum<{
        other: "other";
        source: "source";
        docs: "docs";
        tests: "tests";
        config: "config";
    }>;
    commits: z.ZodOptional<z.ZodNumber>;
    commitsCapped: z.ZodOptional<z.ZodBoolean>;
    lastChangeAt: z.ZodOptional<z.ZodString>;
    rank: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type WikiMapArea = z.infer<typeof WikiMapAreaSchema>;
export declare const WikiMapLanguageSchema: z.ZodObject<{
    language: z.ZodString;
    files: z.ZodNumber;
    percent: z.ZodNumber;
}, z.core.$strict>;
export declare const WIKI_MAP_REPO_STATUSES: readonly ["ok", "partial", "unavailable"];
export declare const WikiMapRepoSchema: z.ZodObject<{
    name: z.ZodString;
    url: z.ZodString;
    status: z.ZodEnum<{
        ok: "ok";
        unavailable: "unavailable";
        partial: "partial";
    }>;
    partial: z.ZodOptional<z.ZodString>;
    unavailable: z.ZodOptional<z.ZodString>;
    branch: z.ZodOptional<z.ZodString>;
    commit: z.ZodOptional<z.ZodString>;
    files: z.ZodNumber;
    skipped: z.ZodObject<{
        generated: z.ZodNumber;
        vendored: z.ZodNumber;
        lockfiles: z.ZodNumber;
        assets: z.ZodNumber;
        secret: z.ZodNumber;
    }, z.core.$strict>;
    languages: z.ZodArray<z.ZodObject<{
        language: z.ZodString;
        files: z.ZodNumber;
        percent: z.ZodNumber;
    }, z.core.$strict>>;
    areas: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        files: z.ZodNumber;
        kind: z.ZodEnum<{
            other: "other";
            source: "source";
            docs: "docs";
            tests: "tests";
            config: "config";
        }>;
        commits: z.ZodOptional<z.ZodNumber>;
        commitsCapped: z.ZodOptional<z.ZodBoolean>;
        lastChangeAt: z.ZodOptional<z.ZodString>;
        rank: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    testFolders: z.ZodArray<z.ZodString>;
    skippedFolders: z.ZodArray<z.ZodString>;
    activity: z.ZodObject<{
        status: z.ZodEnum<{
            ok: "ok";
            unavailable: "unavailable";
            partial: "partial";
        }>;
        reason: z.ZodOptional<z.ZodString>;
        days: z.ZodLiteral<90>;
    }, z.core.$strict>;
    pages: z.ZodObject<{
        repository: z.ZodLiteral<1>;
        modules: z.ZodNumber;
        modulesCapped: z.ZodBoolean;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiMapRepo = z.infer<typeof WikiMapRepoSchema>;
/** The chips under "Tell Rovara what matters". `defaultOn`: generated and vendored folders are skipped unless the person turns that off; the other two are suggestions that start off. */
export declare const WIKI_MAP_CHIP_KINDS: readonly ["write_first", "skip_old", "skip_generated"];
export declare const WikiMapChipSchema: z.ZodObject<{
    id: z.ZodString;
    kind: z.ZodEnum<{
        write_first: "write_first";
        skip_old: "skip_old";
        skip_generated: "skip_generated";
    }>;
    repo: z.ZodString;
    path: z.ZodString;
    label: z.ZodString;
    defaultOn: z.ZodBoolean;
}, z.core.$strict>;
export type WikiMapChip = z.infer<typeof WikiMapChipSchema>;
export declare const WikiFileMapSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    project: z.ZodString;
    computedAt: z.ZodString;
    repositories: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        status: z.ZodEnum<{
            ok: "ok";
            unavailable: "unavailable";
            partial: "partial";
        }>;
        partial: z.ZodOptional<z.ZodString>;
        unavailable: z.ZodOptional<z.ZodString>;
        branch: z.ZodOptional<z.ZodString>;
        commit: z.ZodOptional<z.ZodString>;
        files: z.ZodNumber;
        skipped: z.ZodObject<{
            generated: z.ZodNumber;
            vendored: z.ZodNumber;
            lockfiles: z.ZodNumber;
            assets: z.ZodNumber;
            secret: z.ZodNumber;
        }, z.core.$strict>;
        languages: z.ZodArray<z.ZodObject<{
            language: z.ZodString;
            files: z.ZodNumber;
            percent: z.ZodNumber;
        }, z.core.$strict>>;
        areas: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            files: z.ZodNumber;
            kind: z.ZodEnum<{
                other: "other";
                source: "source";
                docs: "docs";
                tests: "tests";
                config: "config";
            }>;
            commits: z.ZodOptional<z.ZodNumber>;
            commitsCapped: z.ZodOptional<z.ZodBoolean>;
            lastChangeAt: z.ZodOptional<z.ZodString>;
            rank: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
        testFolders: z.ZodArray<z.ZodString>;
        skippedFolders: z.ZodArray<z.ZodString>;
        activity: z.ZodObject<{
            status: z.ZodEnum<{
                ok: "ok";
                unavailable: "unavailable";
                partial: "partial";
            }>;
            reason: z.ZodOptional<z.ZodString>;
            days: z.ZodLiteral<90>;
        }, z.core.$strict>;
        pages: z.ZodObject<{
            repository: z.ZodLiteral<1>;
            modules: z.ZodNumber;
            modulesCapped: z.ZodBoolean;
        }, z.core.$strict>;
    }, z.core.$strict>>;
    complete: z.ZodBoolean;
    repositoriesOmitted: z.ZodNumber;
    chips: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        kind: z.ZodEnum<{
            write_first: "write_first";
            skip_old: "skip_old";
            skip_generated: "skip_generated";
        }>;
        repo: z.ZodString;
        path: z.ZodString;
        label: z.ZodString;
        defaultOn: z.ZodBoolean;
    }, z.core.$strict>>;
    forecast: z.ZodObject<{
        repositories: z.ZodNumber;
        files: z.ZodNumber;
        pages: z.ZodNumber;
        pagesCapped: z.ZodBoolean;
        complete: z.ZodBoolean;
        price: z.ZodLiteral<"not_priced_yet">;
    }, z.core.$strict>;
    limits: z.ZodObject<{
        activityDays: z.ZodLiteral<90>;
        modulePagesPerRepository: z.ZodNumber;
        pagesPerProject: z.ZodNumber;
        areasPerRepository: z.ZodNumber;
    }, z.core.$strict>;
}, z.core.$strict>;
export type WikiFileMap = z.infer<typeof WikiFileMapSchema>;
/** `GET /v1/app/projects/{project}/wiki-map`: the map last made for this project (kept a short while), or none. `canManage`: this person may make one (`POST`). */
export declare const WikiFileMapViewSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"none">;
    canManage: z.ZodBoolean;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"ready">;
    canManage: z.ZodBoolean;
    map: z.ZodObject<{
        version: z.ZodLiteral<1>;
        project: z.ZodString;
        computedAt: z.ZodString;
        repositories: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            url: z.ZodString;
            status: z.ZodEnum<{
                ok: "ok";
                unavailable: "unavailable";
                partial: "partial";
            }>;
            partial: z.ZodOptional<z.ZodString>;
            unavailable: z.ZodOptional<z.ZodString>;
            branch: z.ZodOptional<z.ZodString>;
            commit: z.ZodOptional<z.ZodString>;
            files: z.ZodNumber;
            skipped: z.ZodObject<{
                generated: z.ZodNumber;
                vendored: z.ZodNumber;
                lockfiles: z.ZodNumber;
                assets: z.ZodNumber;
                secret: z.ZodNumber;
            }, z.core.$strict>;
            languages: z.ZodArray<z.ZodObject<{
                language: z.ZodString;
                files: z.ZodNumber;
                percent: z.ZodNumber;
            }, z.core.$strict>>;
            areas: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                files: z.ZodNumber;
                kind: z.ZodEnum<{
                    other: "other";
                    source: "source";
                    docs: "docs";
                    tests: "tests";
                    config: "config";
                }>;
                commits: z.ZodOptional<z.ZodNumber>;
                commitsCapped: z.ZodOptional<z.ZodBoolean>;
                lastChangeAt: z.ZodOptional<z.ZodString>;
                rank: z.ZodOptional<z.ZodNumber>;
            }, z.core.$strict>>;
            testFolders: z.ZodArray<z.ZodString>;
            skippedFolders: z.ZodArray<z.ZodString>;
            activity: z.ZodObject<{
                status: z.ZodEnum<{
                    ok: "ok";
                    unavailable: "unavailable";
                    partial: "partial";
                }>;
                reason: z.ZodOptional<z.ZodString>;
                days: z.ZodLiteral<90>;
            }, z.core.$strict>;
            pages: z.ZodObject<{
                repository: z.ZodLiteral<1>;
                modules: z.ZodNumber;
                modulesCapped: z.ZodBoolean;
            }, z.core.$strict>;
        }, z.core.$strict>>;
        complete: z.ZodBoolean;
        repositoriesOmitted: z.ZodNumber;
        chips: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            kind: z.ZodEnum<{
                write_first: "write_first";
                skip_old: "skip_old";
                skip_generated: "skip_generated";
            }>;
            repo: z.ZodString;
            path: z.ZodString;
            label: z.ZodString;
            defaultOn: z.ZodBoolean;
        }, z.core.$strict>>;
        forecast: z.ZodObject<{
            repositories: z.ZodNumber;
            files: z.ZodNumber;
            pages: z.ZodNumber;
            pagesCapped: z.ZodBoolean;
            complete: z.ZodBoolean;
            price: z.ZodLiteral<"not_priced_yet">;
        }, z.core.$strict>;
        limits: z.ZodObject<{
            activityDays: z.ZodLiteral<90>;
            modulePagesPerRepository: z.ZodNumber;
            pagesPerProject: z.ZodNumber;
            areasPerRepository: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>;
}, z.core.$strict>], "status">;
export type WikiFileMapView = z.infer<typeof WikiFileMapViewSchema>;
/** Fixed words for a refusal (nothing from the cause is echoed). */
export declare const WIKI_MAP_NOT_ALLOWED = "Only company owners and admins, or this project's admins, can map a project's files.";
export declare const WIKI_MAP_PROJECT_NOT_FOUND = "project not found";
export declare const WIKI_MAP_UNAVAILABLE = "The project's files could not be mapped just now. Try again.";
