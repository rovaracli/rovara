import { z } from "zod";
/** The install's edition as the registry rule reads it (Cloud's edition module stays Cloud-only). */
import type { Edition } from "./model-not-enabled.js";
import { type OrgId } from "./browser-ids.js";
/** The feature a worker lists when it can take the prepare payload's `registries` and run setup with a registry's config. Added to WORKER_INVOCATION_FEATURES. */
export declare const PREPARE_REGISTRIES_FEATURE: "prepare.registries.v1";
/**
 * The feature a worker lists ONLY when it installs a company's private packages in its own install step (PRIVATE-PACKAGES P2a: worker/src/private-install.ts; a tmpfs file outside the workspace, scripts off, so no project command, sandbox or the agent sees the token).
 * A company's package token reaches no worker without it: a `prepare.registries.v1` worker alone would hand the token to the project's own setup commands, so the broker refuses the company's registries for such a worker.
 */
export declare const PREPARE_COMPANY_REGISTRIES_FEATURE: "prepare.registries.companyInstallStep.v1";
/** A worker that lists this takes `registriesWithheld` in a PREPARE payload: the broker could not read the company's package token settings for this task start, so it says so instead of "the company has no package token". */
export declare const PREPARE_REGISTRIES_WITHHELD_FEATURE: "prepare.registries.withheld.v1";
/**
 * The feature a worker lists ONLY when its install step also installs a company's MAVEN and PYTHON registries (PRIVATE-REGISTRIES, owner 2026-12-12; worker/src/private-install-formats.ts). An older worker that lists
 * `prepare.registries.companyInstallStep.v1` treats any registry it does not know as a project's own and would hand that token to the project's setup commands, so the broker never sends a Maven or Python company entry
 * (nor GitHub Packages' Maven host) to a worker without this feature.
 */
export declare const PREPARE_COMPANY_FORMATS_FEATURE: "prepare.registries.companyFormats.v1";
export declare const REGISTRY_FORMATS: readonly ["npm", "pypi", "maven"];
export type RegistryFormat = (typeof REGISTRY_FORMATS)[number];
/**
 * How long the token the broker mints lasts. CodeArtifact accepts 0 or 900 to 43200 seconds (GetAuthorizationToken, durationSeconds). A token made from an assumed role's credentials can be cut off early only by denying that role in IAM
 * (tokens-authentication.html, "Revoking CodeArtifact authorization tokens"; day-two.md), so the duration is the normal bound on a leak: one hour covers a long install and nothing more. The broker refuses a minter that answers with a longer-lived token.
 * https://docs.aws.amazon.com/codeartifact/latest/APIReference/API_GetAuthorizationToken.html
 */
export declare const REGISTRY_TOKEN_SECONDS = 3600;
/** A credential that is not at least this long is not treated as a secret to scrub (a short value corrupts output), so it is not accepted as a token at all. */
export declare const REGISTRY_TOKEN_MIN_LENGTH = 16;
export declare const REGISTRY_TOKEN_MAX_LENGTH = 8192;
export declare const REGISTRIES_MAX = 8;
/** An npm scope as a company's registry entry names it (`@acme`). */
export declare const RegistryScopeSchema: z.ZodString;
export declare const RegistryMavenGroupSchema: z.ZodString;
export declare const RegistryPypiNameSchema: z.ZodString;
/** PEP 503 normalization of a package name as a person or a lock file spells it. */
export declare const normalizePypiName: (name: string) => string;
/** What one entry's scopes are, by format: npm scopes (`@acme`), Maven groupId prefixes (`com.acme`), Python package names (`acme-core`). */
export declare function registryScopeSchemaOf(format: RegistryFormat): z.ZodType<string>;
/** Whether a Maven artifact's group path (`com/acme/lib`) is served by one of the entry's groupId prefixes. */
export declare const mavenGroupServes: (groups: readonly string[], groupId: string) => boolean;
/** The sentence a project gets when it names a generic registry: its token is the company's, set once. */
export declare const GENERIC_REGISTRY_REFUSED = "private package tokens are set once for the company, not in the project";
declare const CodeArtifactRegistrySchema: z.ZodObject<{
    kind: z.ZodLiteral<"codeartifact">;
    name: z.ZodString;
    format: z.ZodEnum<{
        npm: "npm";
        maven: "maven";
        pypi: "pypi";
    }>;
    domain: z.ZodString;
    domainOwner: z.ZodString;
    repository: z.ZodString;
    region: z.ZodString;
    scope: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const ProjectRegistrySchema: z.ZodType<z.infer<typeof CodeArtifactRegistrySchema>>;
export type ProjectRegistry = z.infer<typeof CodeArtifactRegistrySchema>;
export declare const ProjectRegistriesSchema: z.ZodArray<z.ZodType<{
    kind: "codeartifact";
    name: string;
    format: "npm" | "maven" | "pypi";
    domain: string;
    domainOwner: string;
    repository: string;
    region: string;
    scope?: string | undefined;
}, unknown, z.core.$ZodTypeInternals<{
    kind: "codeartifact";
    name: string;
    format: "npm" | "maven" | "pypi";
    domain: string;
    domainOwner: string;
    repository: string;
    region: string;
    scope?: string | undefined;
}, unknown>>>;
/**
 * REGISTRY-TOLERANT-READ (arch rule 8): what a STORED project's `registries` reads as. A revision written before the company package token (c1f5aab4c) may hold a generic `npm`/`pypi`/`maven` entry (a name, an url and a
 * `credentialRef`, with or without one). The company's token replaced it, so the stored read DROPS those entries (the project reads, and no credential is used for them: setup installs from that host only with the
 * company's own token, or from the public registries) and keeps every CodeArtifact entry to the same rules as before. Only the STORED read does this: `ProjectRegistriesSchema` (a person's new input, an edit) still refuses a
 * generic entry with GENERIC_REGISTRY_REFUSED. A value that is not a list reads as it does for the strict schema (a refusal).
 */
export declare const StoredProjectRegistriesSchema: z.ZodPreprocess<z.ZodArray<z.ZodType<{
    kind: "codeartifact";
    name: string;
    format: "npm" | "maven" | "pypi";
    domain: string;
    domainOwner: string;
    repository: string;
    region: string;
    scope?: string | undefined;
}, unknown, z.core.$ZodTypeInternals<{
    kind: "codeartifact";
    name: string;
    format: "npm" | "maven" | "pypi";
    domain: string;
    domainOwner: string;
    repository: string;
    region: string;
    scope?: string | undefined;
}, unknown>>>, unknown>;
/** Whether a stored registry entry is one of the generic kinds (`npm`, `pypi`, `maven`) a project can no longer name. */
export declare function isGenericRegistryEntry(entry: unknown): boolean;
export declare function formatOf(entry: ProjectRegistry): RegistryFormat;
/**
 * The address a package manager is pointed at, always ending in `/` (npm and pip need it). CodeArtifact's is derived, never typed:
 * https://docs.aws.amazon.com/codeartifact/latest/ug/npm-auth.html , python-configure-pip.html , maven-mvn.html
 */
export declare function registryUrlOf(entry: ProjectRegistry): string;
export declare function registryHostOf(entry: ProjectRegistry): string;
/** What a worker is told of a registry: where it is, never how to reach it. The credential is asked for by `name`. */
export declare const PrepareRegistrySchema: z.ZodObject<{
    name: z.ZodString;
    kind: z.ZodEnum<{
        npm: "npm";
        codeartifact: "codeartifact";
        maven: "maven";
        pypi: "pypi";
    }>;
    format: z.ZodEnum<{
        npm: "npm";
        maven: "maven";
        pypi: "pypi";
    }>;
    url: z.ZodString;
    scope: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type PrepareRegistry = z.infer<typeof PrepareRegistrySchema>;
export declare const PrepareRegistriesSchema: z.ZodArray<z.ZodObject<{
    name: z.ZodString;
    kind: z.ZodEnum<{
        npm: "npm";
        codeartifact: "codeartifact";
        maven: "maven";
        pypi: "pypi";
    }>;
    format: z.ZodEnum<{
        npm: "npm";
        maven: "maven";
        pypi: "pypi";
    }>;
    url: z.ZodString;
    scope: z.ZodOptional<z.ZodString>;
}, z.core.$strict>>;
export type PrepareRegistries = z.infer<typeof PrepareRegistriesSchema>;
export declare function prepareRegistriesOf(registries: readonly ProjectRegistry[]): PrepareRegistry[];
export declare const RegistryCredentialRequestSchema: z.ZodObject<{
    registry: z.ZodString;
}, z.core.$strict>;
export declare const RegistryCredentialSchema: z.ZodObject<{
    username: z.ZodOptional<z.ZodString>;
    token: z.ZodString;
    expiresAt: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type RegistryCredential = z.infer<typeof RegistryCredentialSchema>;
/**
 * The registry hosts a company may hold a package token for. A fixed table of well-known hosts (each is on the default allow-list by its exact name, so an install reaches it with no staff step): the form, the exchange and the card refuse any other host
 * here. `key` is the host's id in the secret's name, `tokenPrefix` what its token starts with and `tokenShape` the whole shape the save-time check holds it to. GitHub Packages' npm and Maven registries take a classic personal access token only.
 * npmjs.com takes an npm access token: `npm_` and then base62 characters (npm's granular and automation tokens are 40 characters, `npm_` and 36; GitHub's own secret-scanning pattern for them is `npm_[A-Za-z0-9]{36}`), so the check takes 36 or more and does not pin the length.
 * Maven and Python registries a company runs itself (Nexus, Artifactory, GitLab, a CodeArtifact the project does not bind) are NOT here: they are CUSTOM hosts (`parseCustomRegistryUrl`), one exact https address each, kept under their own key (`customRegistryKey`).
 */
export declare const PRIVATE_REGISTRY_HOSTS: {
    readonly "npm.pkg.github.com": {
        readonly key: "ghnpm";
        readonly format: "npm";
        readonly tokenPrefix: "ghp_";
        readonly tokenShape: RegExp;
    };
    readonly "registry.npmjs.org": {
        readonly key: "npmjs";
        readonly format: "npm";
        readonly tokenPrefix: "npm_";
        readonly tokenShape: RegExp;
    };
    readonly "maven.pkg.github.com": {
        readonly key: "ghmvn";
        readonly format: "maven";
        readonly tokenPrefix: "ghp_";
        readonly tokenShape: RegExp;
    };
};
export type PrivateRegistryHost = keyof typeof PRIVATE_REGISTRY_HOSTS;
export declare const isPrivateRegistryHost: (host: string) => host is PrivateRegistryHost;
/** The formats a company may point at a host of its own. npm stays on the fixed table. */
export declare const CUSTOM_REGISTRY_FORMATS: readonly ["maven", "pypi"];
export type CustomRegistryFormat = (typeof CUSTOM_REGISTRY_FORMATS)[number];
/** At most this many custom registries per company (a Maven and a Python one on each of a few hosts is plenty). */
export declare const CUSTOM_REGISTRIES_MAX = 4;
export type CustomRegistryUrlResult = {
    ok: true;
    host: string;
    url: string;
} | {
    ok: false;
    reason: "not_https" | "not_a_host" | "internal" | "public" | "path";
};
/**
 * A company's own Maven or Python registry address, held to the rules that keep the install's token going to ONE exact, public, https host: `https://`, no credentials, no port, no query or fragment, a name of at least two
 * labels (never an IP number, never a wildcard), not a private or reserved name, not a public registry, and a plain path of at most 8 safe segments (a Nexus or Artifactory repository, a GitLab project's package URL).
 * Answers the host and the address as kept: lower-case, with no trailing slash.
 */
export declare function parseCustomRegistryUrl(value: string): CustomRegistryUrlResult;
/**
 * What a company set for one registry: the host, the format (implied by the fixed table, stated for a Maven or Python entry), the scopes whose packages come from it (npm scopes, Maven groupId prefixes, Python package names) and, for a Maven
 * or Python entry, the repository's address (an npm host's is `https://<host>/`; GitHub Packages' Maven needs its `/<owner>/<repository>` path too). Never a token.
 */
export interface CompanyRegistryEntry {
    host: string;
    scopes: readonly string[];
    format?: RegistryFormat;
    url?: string;
}
export declare const entryFormatOf: (entry: Pick<CompanyRegistryEntry, "host" | "format">) => RegistryFormat;
/** The address a package manager is pointed at: the entry's own (Maven, Python), `https://<host>/` for an npm host. A kept address has no trailing slash; the renderers add the one their tool wants. */
export declare const entryUrlOf: (entry: Pick<CompanyRegistryEntry, "host" | "url">) => string;
/** The registry's id in its secret's name and its settings row: the fixed table's key, or `c<m|p><16 hex>` of the format and exact host for a custom one. */
export declare function registryKeyOf(host: string, format?: RegistryFormat): string | undefined;
/**
 * The name of a company's package token for one registry: `agentx/<env>/org-connectors/<company>/pkgreg_<key>`. ONE secret per company per registry (npm keys its token by host; a custom host is one per format and host, and the scopes are the entry's
 * metadata, not part of the name). Built from the company of the run and the fixed table or the validated custom host, never from anything a worker, a browser or a project sends: the company is part of the name, the secrets
 * adapter reads a company path for that company only, and the company-tagged session fences it again in IAM. Undefined when the company id, the host or the format is not valid.
 * The company-side store that SAVES the secret must write exactly this name.
 */
export declare function companyRegistrySecretName(env: string, orgId: string, host: string, format?: RegistryFormat): string | undefined;
/** The registry name a worker asks for one scope of a company entry by: the registry's key and the scope's place in the entry's sorted scopes (`ghnpm-1`). Stable for one list of entries; a list that changed refuses the ask. */
export declare function companyRegistryNames(entries: readonly CompanyRegistryEntry[]): Array<{
    name: string;
    host: string;
    format: RegistryFormat;
    url: string;
    scope: string;
}>;
/** What a worker is told of the company's entries: one registry per scope (npm routes each scope to the host; Maven and Python name the groupIds and packages the address serves), each asked for by its name. An entry with no valid scope routes nothing and is left out. */
export declare function prepareRegistriesOfCompany(entries: readonly CompanyRegistryEntry[]): PrepareRegistry[];
export type RegistryProblemCode = "edition_kind" | "host_not_approved" | "domain_not_bound";
export interface RegistryProblem {
    code: RegistryProblemCode;
    registry: string;
}
/** Fixed sentences: they name a registry (a name the project chose), never a host's path or a value. */
export declare const REGISTRY_PROBLEM_MESSAGES: Readonly<Record<RegistryProblemCode, string>>;
/**
 * A CodeArtifact domain the install lets ONE org use, and the repositories of it that org's projects may read. The broker role's IAM is install-wide (a role holds its permissions for
 * every caller), so the org binding is what keeps one org from naming another's domain: the exchange and the start check it, and the infrastructure grants ReadFromRepository on the
 * listed repositories only (so the token, which carries its minter's permissions, reads nothing else).
 */
export interface BoundRegistryDomain {
    name: string;
    owner: string;
    region: string;
    orgId: OrgId;
    repositories: readonly string[];
}
/** The broker's variable that holds the bindings (`formatBoundRegistryDomains`). */
export declare const BOUND_REGISTRY_DOMAINS_VARIABLE = "PROJECT_REGISTRY_DOMAINS";
/** `name:owner:region:orgSuffix:repo+repo`, entries joined by `,`. The org id is written without its `org_` prefix (the Lambda environment is held to 4 KB). */
export declare function formatBoundRegistryDomains(domains: readonly BoundRegistryDomain[]): string;
/** Reads `formatBoundRegistryDomains`. Anything malformed yields no binding at all (fail closed: an unreadable value binds nothing). */
export declare function parseBoundRegistryDomains(text: string | undefined): BoundRegistryDomain[];
/** Whether `host` is one of `patterns`: exactly, or under a `*.` entry (subdomains only, as the DNS firewall reads it). */
export declare function hostMatchesDomain(host: string, patterns: readonly string[]): boolean;
/**
 * Everything that keeps a project's (CodeArtifact) registries from being used on this install, in registry order. The company's package-token hosts are not here: they are a fixed table (`PRIVATE_REGISTRY_HOSTS`), need no edition
 * (the secret is the company's own) and no approved website of the project (a project's allowed websites say what the AI may use, not what setup installs from).
 *  - Public uses no CodeArtifact yet: its install is shared by many companies and a CodeArtifact domain is install-wide until a per-org binding exists;
 *  - a CodeArtifact registry must name a domain, account, region AND repository that the install bound to the requesting org (`boundDomains`); another org's domain gets no token;
 *  - the registry's host must be on the project's approved websites (the normal egress approval).
 * Fail closed: an install that has no edition on record is held to Public's rule, and a missing org binds nothing.
 */
export declare function registryProblems(input: {
    edition: Edition | undefined;
    registries: readonly ProjectRegistry[];
    allowedDomains: readonly string[];
    orgId?: string | undefined;
    boundDomains?: readonly BoundRegistryDomain[];
}): RegistryProblem[];
/**
 * Removes a token from text in every spelling a tool or a transcript could carry it in: raw, JSON-escaped, percent-encoded (once and twice), base64, base64url and hex
 * (`e2eSecretSpellings`). Longest first, so a longer spelling is not left half-redacted by a shorter one. A secret shorter than the token minimum is ignored: it cannot be a token,
 * and replacing a short common string would corrupt output.
 */
export declare function scrubRegistrySecrets(text: string, secrets: readonly string[]): string;
export {};
