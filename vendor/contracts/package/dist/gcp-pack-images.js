export const GCP_PACK_FAMILIES = ["pubsub", "firestore", "datastore", "bigtable", "spanner", "gcs", "bigquery"];
export const isGcpPackFamily = (family) => typeof family === "string" && GCP_PACK_FAMILIES.includes(family);
/** The project id the emulators and the code are told. Made up: no emulator checks it, and it is the same in every run, so it can never name a real project. */
export const GCP_FAKE_PROJECT_ID = "rovara-test-project";
/** The stack or laptop setting that switches the pack on, group by group. Unset, empty or anything else: nothing of the pack is on. */
export const GCP_PACK_SETTING_VARIABLE = "ROVARA_TEST_SERVICES_GCP_PACK";
export const GCP_PACK_GROUPS = ["mirrored", "pulled", "bigquery"];
/** The groups a setting value switches on: a comma list of exactly `mirrored`, `pulled` and `bigquery` (case and spaces ignored); every other word is dropped. Fail closed: undefined or empty is none. */
export function gcpPackGroupsOf(value) {
    const on = new Set();
    for (const word of (value ?? "").split(",")) {
        const group = word.trim().toLowerCase();
        if (GCP_PACK_GROUPS.includes(group))
            on.add(group);
    }
    return on;
}
/** How the image reaches a machine that runs it: `mirrored` (the licence allows Rovara's own registry copy) or `pulled_from_source` (never copied; pulled by digest from the publisher's registry). */
export const GCP_PACK_DISTRIBUTIONS = ["mirrored", "pulled_from_source"];
const SDK = { registry: "gcr.io", repository: "google.com/cloudsdktool/google-cloud-cli" };
export const GCP_PACK = {
    pubsub: { ...SDK, distribution: "pulled_from_source", kind: "queue", alias: "pubsub", ports: [8085], licence: "LicenseRef-Google-owned", env: { PUBSUB_EMULATOR_HOST: "{host}:{port}" }, name: "Pub/Sub" },
    firestore: { ...SDK, distribution: "pulled_from_source", kind: "database", alias: "firestore", ports: [8080], licence: "LicenseRef-Google-owned", env: { FIRESTORE_EMULATOR_HOST: "{host}:{port}" }, name: "Firestore" },
    datastore: { ...SDK, distribution: "pulled_from_source", kind: "database", alias: "datastore", ports: [8080], licence: "LicenseRef-Google-owned", env: { DATASTORE_EMULATOR_HOST: "{host}:{port}" }, name: "Datastore" },
    bigtable: { ...SDK, distribution: "pulled_from_source", kind: "database", alias: "bigtable", ports: [8086], licence: "LicenseRef-Google-owned", env: { BIGTABLE_EMULATOR_HOST: "{host}:{port}" }, name: "Bigtable" },
    spanner: { registry: "gcr.io", repository: "cloud-spanner-emulator/emulator", distribution: "mirrored", kind: "database", alias: "spanner", ports: [9010], licence: "Apache-2.0", env: { SPANNER_EMULATOR_HOST: "{host}:{port}" }, name: "Spanner" },
    // The Cloud Storage client wants the scheme in this variable, so it is the whole endpoint (`http://<alias>:4443`).
    gcs: { registry: "docker.io", repository: "fsouza/fake-gcs-server", distribution: "mirrored", kind: "object_store", alias: "gcs", ports: [4443], licence: "BSD-2-Clause", env: { STORAGE_EMULATOR_HOST: "{endpoint}" }, name: "Cloud Storage" },
    // No standard Google variable points the Python client at it: BIGQUERY_EMULATOR_HOST is the Node client's, BIGQUERY_API_ENDPOINT the plain endpoint for a client option in the project's own setup.
    bigquery: { registry: "ghcr.io", repository: "goccy/bigquery-emulator", distribution: "mirrored", gate: "r8_dry_run", kind: "database", alias: "bigquery", ports: [9050, 9060], licence: "MIT", env: { BIGQUERY_EMULATOR_HOST: "{host}:{port}", BIGQUERY_API_ENDPOINT: "{endpoint}" }, name: "BigQuery" },
};
/** The group a family is switched on with. */
export const gcpPackGroupOf = (family) => (GCP_PACK[family].gate !== undefined ? "bigquery" : GCP_PACK[family].distribution === "mirrored" ? "mirrored" : "pulled");
/** Whether an image reference's registry and repository are the one this pack family may use (no other image, whatever its last name). */
export const gcpPackSourceMatches = (family, registry, repository) => GCP_PACK[family].registry === registry && GCP_PACK[family].repository === repository;
/**
 * Variable names no Google client reads as a credential and that this pack must therefore never set: the pack points clients at emulators that need none. Used by the environment builder's check and by the tests.
 */
export const GCP_CREDENTIAL_VARIABLES = [
    "GOOGLE_APPLICATION_CREDENTIALS", "GOOGLE_CLOUD_KEYFILE_JSON", "GCLOUD_KEYFILE_JSON", "GOOGLE_OAUTH_ACCESS_TOKEN", "CLOUDSDK_AUTH_ACCESS_TOKEN", "CLOUDSDK_AUTH_ACCESS_TOKEN_FILE", "CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE", "CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT",
];
