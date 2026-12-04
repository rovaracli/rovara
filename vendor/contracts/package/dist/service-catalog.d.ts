import { z } from "zod";
export declare const CATALOG_SCHEMA_VERSION = 1;
export declare const CATALOG_STATUSES: readonly ["default", "available", "retired"];
export declare const CATALOG_BACKINGS: readonly ["local", "emulated", "fake", "helper"];
export declare const CATALOG_PLATFORMS: readonly ["linux/arm64", "linux/amd64"];
export declare const CATALOG_EDITIONS: readonly ["public", "enterprise"];
export declare const CATALOG_RESET_KINDS: readonly ["template_db", "flush", "http_reset", "restart"];
export declare const CATALOG_HEALTH_COMMANDS: readonly ["pg_isready", "mysqladmin_ping", "redis_ping", "rabbitmq_ping"];
export declare const CATALOG_START_TIMEOUT_MAX_S = 120;
/**
 * The fixed start-up arguments an entry may carry, by id. The id is all the data file holds; the arguments are here, in code, reviewed once. `families` lists the catalog families an argument is valid for.
 * Adding one is a catalog release, not a per-project decision (2.5).
 */
export declare const CATALOG_FIXED_ARGS: {
    readonly postgres_fsync_off: {
        readonly argv: readonly ["-c", "fsync=off"];
        readonly families: readonly ["postgres"];
    };
    readonly postgres_synchronous_commit_off: {
        readonly argv: readonly ["-c", "synchronous_commit=off"];
        readonly families: readonly ["postgres"];
    };
    readonly postgres_full_page_writes_off: {
        readonly argv: readonly ["-c", "full_page_writes=off"];
        readonly families: readonly ["postgres"];
    };
    readonly mysql_skip_log_bin: {
        readonly argv: readonly ["--skip-log-bin"];
        readonly families: readonly ["mysql"];
    };
    readonly mysql_flush_log_lazily: {
        readonly argv: readonly ["--innodb-flush-log-at-trx-commit=0"];
        readonly families: readonly ["mysql"];
    };
    readonly redis_save_off: {
        readonly argv: readonly ["--save", ""];
        readonly families: readonly ["redis"];
    };
    readonly redis_appendonly_off: {
        readonly argv: readonly ["--appendonly", "no"];
        readonly families: readonly ["redis"];
    };
    readonly gcp_pubsub_start: {
        readonly argv: readonly ["gcloud", "beta", "emulators", "pubsub", "start", "--quiet", "--host-port=0.0.0.0:8085"];
        readonly families: readonly ["pubsub"];
    };
    readonly gcp_firestore_start: {
        readonly argv: readonly ["gcloud", "emulators", "firestore", "start", "--quiet", "--host-port=0.0.0.0:8080"];
        readonly families: readonly ["firestore"];
    };
    readonly gcp_datastore_start: {
        readonly argv: readonly ["gcloud", "emulators", "firestore", "start", "--quiet", "--database-mode=datastore-mode", "--host-port=0.0.0.0:8080"];
        readonly families: readonly ["datastore"];
    };
    readonly gcp_bigtable_start: {
        readonly argv: readonly ["gcloud", "beta", "emulators", "bigtable", "start", "--quiet", "--host-port=0.0.0.0:8086"];
        readonly families: readonly ["bigtable"];
    };
    readonly gcs_http_memory: {
        readonly argv: readonly ["-scheme", "http", "-backend", "memory", "-port", "4443"];
        readonly families: readonly ["gcs"];
    };
    readonly bigquery_fake_project: {
        readonly argv: readonly ["--project=rovara-test-project"];
        readonly families: readonly ["bigquery"];
    };
};
export type CatalogFixedArgId = keyof typeof CATALOG_FIXED_ARGS;
export declare const CATALOG_FIXED_ARG_IDS: [CatalogFixedArgId, ...CatalogFixedArgId[]];
export declare const CatalogFixedArgSchema: z.ZodEnum<{
    postgres_fsync_off: "postgres_fsync_off";
    postgres_synchronous_commit_off: "postgres_synchronous_commit_off";
    postgres_full_page_writes_off: "postgres_full_page_writes_off";
    mysql_skip_log_bin: "mysql_skip_log_bin";
    mysql_flush_log_lazily: "mysql_flush_log_lazily";
    redis_save_off: "redis_save_off";
    redis_appendonly_off: "redis_appendonly_off";
    gcp_pubsub_start: "gcp_pubsub_start";
    gcp_firestore_start: "gcp_firestore_start";
    gcp_datastore_start: "gcp_datastore_start";
    gcp_bigtable_start: "gcp_bigtable_start";
    gcs_http_memory: "gcs_http_memory";
    bigquery_fake_project: "bigquery_fake_project";
}>;
/** The arguments of a list of fixed-argument ids, in order. */
export declare function catalogFixedArgv(ids: readonly CatalogFixedArgId[]): string[];
/**
 * The four tiers of 5.2. `supported`: tested in Rovara's compatibility suite and seedable. `functions`: Lambda through Rovara's function runner. `model_endpoint_front`: SageMaker Runtime routed to a fake or a model
 * helper. `available`: present but never chosen by default. The chooser (3.4) may pick the first three. An entry lists the services it puts in a tier on purpose (an override); a service of the generated table that no
 * list names is `available` (`emulatorServiceTier`), so the entry never has to list the engine's whole catalogue.
 */
export declare const EMULATOR_SERVICE_TIERS: readonly ["supported", "functions", "model_endpoint_front", "available"];
export type EmulatorServiceTier = (typeof EMULATOR_SERVICE_TIERS)[number];
export declare const EMULATOR_CHOOSER_TIERS: readonly EmulatorServiceTier[];
export declare const EmulatorSchema: z.ZodObject<{
    services: z.ZodObject<{
        supported: z.ZodArray<z.ZodString>;
        functions: z.ZodArray<z.ZodString>;
        model_endpoint_front: z.ZodArray<z.ZodString>;
        available: z.ZodDefault<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>;
    engineVersion: z.ZodOptional<z.ZodString>;
    iamEnforced: z.ZodLiteral<false>;
    storage: z.ZodLiteral<"memory">;
}, z.core.$strict>;
export type Emulator = z.infer<typeof EmulatorSchema>;
/**
 * The tier a service is in on an emulator entry: the tier that lists it (a legacy id and its key are the same service), `available` when the service is in the generated table and no tier lists it, and undefined
 * for anything the engine does not have.
 */
export declare function emulatorServiceTier(emulator: Emulator, serviceId: string): EmulatorServiceTier | undefined;
/** Whether the chooser may pick the emulator for a service (the service is in a tier the chooser uses). */
export declare function emulatorChoosable(emulator: Emulator, serviceId: string): boolean;
export declare const CatalogHealthSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"tcp">;
    port: z.ZodNumber;
    startTimeoutS: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"command">;
    check: z.ZodEnum<{
        pg_isready: "pg_isready";
        mysqladmin_ping: "mysqladmin_ping";
        redis_ping: "redis_ping";
        rabbitmq_ping: "rabbitmq_ping";
    }>;
    startTimeoutS: z.ZodNumber;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"http">;
    port: z.ZodNumber;
    path: z.ZodString;
    startTimeoutS: z.ZodNumber;
}, z.core.$strict>], "kind">;
export declare const CatalogRunSchema: z.ZodObject<{
    user: z.ZodString;
    readOnlyRoot: z.ZodBoolean;
    tmpfs: z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        sizeMiB: z.ZodNumber;
    }, z.core.$strict>>;
    ports: z.ZodArray<z.ZodNumber>;
    extraArgs: z.ZodArray<z.ZodEnum<{
        postgres_fsync_off: "postgres_fsync_off";
        postgres_synchronous_commit_off: "postgres_synchronous_commit_off";
        postgres_full_page_writes_off: "postgres_full_page_writes_off";
        mysql_skip_log_bin: "mysql_skip_log_bin";
        mysql_flush_log_lazily: "mysql_flush_log_lazily";
        redis_save_off: "redis_save_off";
        redis_appendonly_off: "redis_appendonly_off";
        gcp_pubsub_start: "gcp_pubsub_start";
        gcp_firestore_start: "gcp_firestore_start";
        gcp_datastore_start: "gcp_datastore_start";
        gcp_bigtable_start: "gcp_bigtable_start";
        gcs_http_memory: "gcs_http_memory";
        bigquery_fake_project: "bigquery_fake_project";
    }>>;
}, z.core.$strict>;
export declare const CatalogResourcesSchema: z.ZodObject<{
    memMiB: z.ZodNumber;
    cpus: z.ZodNumber;
    pids: z.ZodNumber;
}, z.core.$strict>;
export declare const CatalogScanSchema: z.ZodObject<{
    scannedAt: z.ZodString;
    criticalOpen: z.ZodLiteral<0>;
    highOpen: z.ZodNumber;
}, z.core.$strict>;
export declare const CatalogEntrySchema: z.ZodObject<{
    id: z.ZodString;
    family: z.ZodString;
    backing: z.ZodEnum<{
        local: "local";
        helper: "helper";
        emulated: "emulated";
        fake: "fake";
    }>;
    version: z.ZodString;
    status: z.ZodEnum<{
        default: "default";
        available: "available";
        retired: "retired";
    }>;
    image: z.ZodObject<{
        repository: z.ZodString;
        digest: z.ZodOptional<z.ZodString>;
        platforms: z.ZodArray<z.ZodEnum<{
            "linux/arm64": "linux/arm64";
            "linux/amd64": "linux/amd64";
        }>>;
    }, z.core.$strict>;
    process: z.ZodOptional<z.ZodObject<{
        artifactDigest: z.ZodString;
        entry: z.ZodString;
        args: z.ZodArray<z.ZodEnum<{
            postgres_fsync_off: "postgres_fsync_off";
            postgres_synchronous_commit_off: "postgres_synchronous_commit_off";
            postgres_full_page_writes_off: "postgres_full_page_writes_off";
            mysql_skip_log_bin: "mysql_skip_log_bin";
            mysql_flush_log_lazily: "mysql_flush_log_lazily";
            redis_save_off: "redis_save_off";
            redis_appendonly_off: "redis_appendonly_off";
            gcp_pubsub_start: "gcp_pubsub_start";
            gcp_firestore_start: "gcp_firestore_start";
            gcp_datastore_start: "gcp_datastore_start";
            gcp_bigtable_start: "gcp_bigtable_start";
            gcs_http_memory: "gcs_http_memory";
            bigquery_fake_project: "bigquery_fake_project";
        }>>;
    }, z.core.$strict>>;
    run: z.ZodObject<{
        user: z.ZodString;
        readOnlyRoot: z.ZodBoolean;
        tmpfs: z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            sizeMiB: z.ZodNumber;
        }, z.core.$strict>>;
        ports: z.ZodArray<z.ZodNumber>;
        extraArgs: z.ZodArray<z.ZodEnum<{
            postgres_fsync_off: "postgres_fsync_off";
            postgres_synchronous_commit_off: "postgres_synchronous_commit_off";
            postgres_full_page_writes_off: "postgres_full_page_writes_off";
            mysql_skip_log_bin: "mysql_skip_log_bin";
            mysql_flush_log_lazily: "mysql_flush_log_lazily";
            redis_save_off: "redis_save_off";
            redis_appendonly_off: "redis_appendonly_off";
            gcp_pubsub_start: "gcp_pubsub_start";
            gcp_firestore_start: "gcp_firestore_start";
            gcp_datastore_start: "gcp_datastore_start";
            gcp_bigtable_start: "gcp_bigtable_start";
            gcs_http_memory: "gcs_http_memory";
            bigquery_fake_project: "bigquery_fake_project";
        }>>;
    }, z.core.$strict>;
    health: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"tcp">;
        port: z.ZodNumber;
        startTimeoutS: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"command">;
        check: z.ZodEnum<{
            pg_isready: "pg_isready";
            mysqladmin_ping: "mysqladmin_ping";
            redis_ping: "redis_ping";
            rabbitmq_ping: "rabbitmq_ping";
        }>;
        startTimeoutS: z.ZodNumber;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"http">;
        port: z.ZodNumber;
        path: z.ZodString;
        startTimeoutS: z.ZodNumber;
    }, z.core.$strict>], "kind">;
    resources: z.ZodObject<{
        memMiB: z.ZodNumber;
        cpus: z.ZodNumber;
        pids: z.ZodNumber;
    }, z.core.$strict>;
    connect: z.ZodObject<{
        templates: z.ZodRecord<z.ZodString, z.ZodString>;
        defaultAliases: z.ZodArray<z.ZodString>;
    }, z.core.$strict>;
    reset: z.ZodObject<{
        kind: z.ZodEnum<{
            restart: "restart";
            template_db: "template_db";
            flush: "flush";
            http_reset: "http_reset";
        }>;
    }, z.core.$strict>;
    licence: z.ZodString;
    sbomRef: z.ZodOptional<z.ZodString>;
    scan: z.ZodOptional<z.ZodObject<{
        scannedAt: z.ZodString;
        criticalOpen: z.ZodLiteral<0>;
        highOpen: z.ZodNumber;
    }, z.core.$strict>>;
    editions: z.ZodArray<z.ZodEnum<{
        public: "public";
        enterprise: "enterprise";
    }>>;
    emulator: z.ZodOptional<z.ZodObject<{
        services: z.ZodObject<{
            supported: z.ZodArray<z.ZodString>;
            functions: z.ZodArray<z.ZodString>;
            model_endpoint_front: z.ZodArray<z.ZodString>;
            available: z.ZodDefault<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>;
        engineVersion: z.ZodOptional<z.ZodString>;
        iamEnforced: z.ZodLiteral<false>;
        storage: z.ZodLiteral<"memory">;
    }, z.core.$strict>>;
    workerImage: z.ZodOptional<z.ZodLiteral<true>>;
    ownerApproved: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>;
export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;
export declare const ServiceCatalogSchema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    revision: z.ZodNumber;
    pinned: z.ZodBoolean;
    entries: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        family: z.ZodString;
        backing: z.ZodEnum<{
            local: "local";
            helper: "helper";
            emulated: "emulated";
            fake: "fake";
        }>;
        version: z.ZodString;
        status: z.ZodEnum<{
            default: "default";
            available: "available";
            retired: "retired";
        }>;
        image: z.ZodObject<{
            repository: z.ZodString;
            digest: z.ZodOptional<z.ZodString>;
            platforms: z.ZodArray<z.ZodEnum<{
                "linux/arm64": "linux/arm64";
                "linux/amd64": "linux/amd64";
            }>>;
        }, z.core.$strict>;
        process: z.ZodOptional<z.ZodObject<{
            artifactDigest: z.ZodString;
            entry: z.ZodString;
            args: z.ZodArray<z.ZodEnum<{
                postgres_fsync_off: "postgres_fsync_off";
                postgres_synchronous_commit_off: "postgres_synchronous_commit_off";
                postgres_full_page_writes_off: "postgres_full_page_writes_off";
                mysql_skip_log_bin: "mysql_skip_log_bin";
                mysql_flush_log_lazily: "mysql_flush_log_lazily";
                redis_save_off: "redis_save_off";
                redis_appendonly_off: "redis_appendonly_off";
                gcp_pubsub_start: "gcp_pubsub_start";
                gcp_firestore_start: "gcp_firestore_start";
                gcp_datastore_start: "gcp_datastore_start";
                gcp_bigtable_start: "gcp_bigtable_start";
                gcs_http_memory: "gcs_http_memory";
                bigquery_fake_project: "bigquery_fake_project";
            }>>;
        }, z.core.$strict>>;
        run: z.ZodObject<{
            user: z.ZodString;
            readOnlyRoot: z.ZodBoolean;
            tmpfs: z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                sizeMiB: z.ZodNumber;
            }, z.core.$strict>>;
            ports: z.ZodArray<z.ZodNumber>;
            extraArgs: z.ZodArray<z.ZodEnum<{
                postgres_fsync_off: "postgres_fsync_off";
                postgres_synchronous_commit_off: "postgres_synchronous_commit_off";
                postgres_full_page_writes_off: "postgres_full_page_writes_off";
                mysql_skip_log_bin: "mysql_skip_log_bin";
                mysql_flush_log_lazily: "mysql_flush_log_lazily";
                redis_save_off: "redis_save_off";
                redis_appendonly_off: "redis_appendonly_off";
                gcp_pubsub_start: "gcp_pubsub_start";
                gcp_firestore_start: "gcp_firestore_start";
                gcp_datastore_start: "gcp_datastore_start";
                gcp_bigtable_start: "gcp_bigtable_start";
                gcs_http_memory: "gcs_http_memory";
                bigquery_fake_project: "bigquery_fake_project";
            }>>;
        }, z.core.$strict>;
        health: z.ZodDiscriminatedUnion<[z.ZodObject<{
            kind: z.ZodLiteral<"tcp">;
            port: z.ZodNumber;
            startTimeoutS: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"command">;
            check: z.ZodEnum<{
                pg_isready: "pg_isready";
                mysqladmin_ping: "mysqladmin_ping";
                redis_ping: "redis_ping";
                rabbitmq_ping: "rabbitmq_ping";
            }>;
            startTimeoutS: z.ZodNumber;
        }, z.core.$strict>, z.ZodObject<{
            kind: z.ZodLiteral<"http">;
            port: z.ZodNumber;
            path: z.ZodString;
            startTimeoutS: z.ZodNumber;
        }, z.core.$strict>], "kind">;
        resources: z.ZodObject<{
            memMiB: z.ZodNumber;
            cpus: z.ZodNumber;
            pids: z.ZodNumber;
        }, z.core.$strict>;
        connect: z.ZodObject<{
            templates: z.ZodRecord<z.ZodString, z.ZodString>;
            defaultAliases: z.ZodArray<z.ZodString>;
        }, z.core.$strict>;
        reset: z.ZodObject<{
            kind: z.ZodEnum<{
                restart: "restart";
                template_db: "template_db";
                flush: "flush";
                http_reset: "http_reset";
            }>;
        }, z.core.$strict>;
        licence: z.ZodString;
        sbomRef: z.ZodOptional<z.ZodString>;
        scan: z.ZodOptional<z.ZodObject<{
            scannedAt: z.ZodString;
            criticalOpen: z.ZodLiteral<0>;
            highOpen: z.ZodNumber;
        }, z.core.$strict>>;
        editions: z.ZodArray<z.ZodEnum<{
            public: "public";
            enterprise: "enterprise";
        }>>;
        emulator: z.ZodOptional<z.ZodObject<{
            services: z.ZodObject<{
                supported: z.ZodArray<z.ZodString>;
                functions: z.ZodArray<z.ZodString>;
                model_endpoint_front: z.ZodArray<z.ZodString>;
                available: z.ZodDefault<z.ZodArray<z.ZodString>>;
            }, z.core.$strict>;
            engineVersion: z.ZodOptional<z.ZodString>;
            iamEnforced: z.ZodLiteral<false>;
            storage: z.ZodLiteral<"memory">;
        }, z.core.$strict>>;
        workerImage: z.ZodOptional<z.ZodLiteral<true>>;
        ownerApproved: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type ServiceCatalog = z.infer<typeof ServiceCatalogSchema>;
/** The entry with this id, or undefined. A retired entry is found too (a pinned environment may still name it); callers check `status`. */
export declare function catalogEntryById(catalog: ServiceCatalog, id: string): CatalogEntry | undefined;
