// The company's private package token, as the web app sees it (PKG-TOKEN-UI, owner 2026-11-29; Code `GET`/`PUT`/`DELETE /v1/app/company/package-registries`, served by Code's core host).
// A company owner or admin pastes a classic GitHub token (read:packages only) or an npm access token (read-only) once, for each registry; Code checks it with GitHub, keeps it in its secret store, and never answers it back. Every answer here is a status line:
// who set it and when, the npm scopes it serves, never a token, a length or a hash of one. Cloud's server holds its own copy of the fixed words (it has no zod); a test keeps the two equal.
import { z } from "zod";

/** The path the app calls (Cloud's server forwards it to Code's route of the same path). */
export const PACKAGE_REGISTRIES_PATH = "/v1/app/company/package-registries" as const;
/** GitHub Packages' npm registry: the first registry Code can hold a token for. */
export const PACKAGE_REGISTRY_HOST = "npm.pkg.github.com" as const;
/** The package formats Code can hold a token for: npm, and (PRIVATE-REGISTRIES, owner 2026-12-12) Maven and Python. */
export type PackageFormat = "npm" | "maven" | "pypi";
/**
 * The registries Code can hold a token for at a FIXED host, in the order the page lists them: its host, the name a person reads, what the token is called on the form, what it starts with and its format. GitHub Packages' Maven registry also
 * takes an address (`https://maven.pkg.github.com/<owner>/<repository>`) and the GitHub user name beside the token.
 */
export const PACKAGE_REGISTRIES = [
  { host: PACKAGE_REGISTRY_HOST, name: "GitHub Packages", tokenLabel: "GitHub token", tokenStart: "ghp_", format: "npm" },
  { host: "registry.npmjs.org", name: "npmjs.com", tokenLabel: "npm token", tokenStart: "npm_", format: "npm" },
  { host: "maven.pkg.github.com", name: "GitHub Packages (Maven)", tokenLabel: "GitHub token", tokenStart: "ghp_", format: "maven" },
] as const;
/** A Maven or Python registry the company runs itself (Nexus, Artifactory, GitLab ...): any public https address, kept as one registry per format and host. At most this many. */
export const PACKAGE_CUSTOM_MAX = 4;
export const PACKAGE_CUSTOM_KINDS = [
  { format: "maven", name: "Maven repository", scopeLabel: "Maven groupIds", scopeHint: "A Maven groupId prefix, for example com.acme (it serves com.acme and everything under com.acme.).", addressHint: "The repository's address, for example https://nexus.example.com/repository/maven-releases" },
  { format: "pypi", name: "Python package index", scopeLabel: "Python packages", scopeHint: "A Python package name, for example acme-core.", addressHint: "The index's address (the one pip takes as --index-url), for example https://artifactory.example.com/artifactory/api/pypi/pypi-local/simple" },
] as const;
export type PackageRegistryHost = (typeof PACKAGE_REGISTRIES)[number]["host"];
export const packageRegistryOf = (host: string | undefined) => PACKAGE_REGISTRIES.find((one) => one.host === host);
export const isPackageRegistryHost = (host: string | undefined): host is PackageRegistryHost => packageRegistryOf(host) !== undefined;
/** The format of a status line: the one Code states, else the fixed host's, else npm (an older Code states none). */
export const packageFormatOf = (line: { host: string; format?: PackageFormat | undefined }): PackageFormat => line.format ?? packageRegistryOf(line.host)?.format ?? "npm";
/** GitHub's classic token page with the one scope Rovara needs and a note already filled in. The steps beside it say the same in words, so a changed page still works. */
export const PACKAGE_TOKEN_GITHUB_URL = "https://github.com/settings/tokens/new?scopes=read:packages&description=Rovara%20packages" as const;
/** npm's own guide to access tokens (the steps beside the link say the same in words). */
export const PACKAGE_TOKEN_NPM_URL = "https://docs.npmjs.com/creating-and-viewing-access-tokens" as const;

export const PackageScopeSchema = z.string().regex(/^@[a-z0-9][a-z0-9._~-]{0,213}$/u);
/** A Maven groupId prefix, a Python package name (any spelling: Code normalizes it) and the user name a registry takes beside the token. Code decides again. */
export const PackageMavenGroupSchema = z.string().max(200).regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,62}(?:\.[A-Za-z0-9][A-Za-z0-9_-]{0,62}){0,9}$/u);
export const PackagePythonNameSchema = z.string().max(100).regex(/^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/u);
export const PACKAGE_USERNAME = /^[A-Za-z0-9._~@-]{1,128}$/u;
/** The scope schema of a format. */
export const packageScopeSchemaOf = (format: PackageFormat) => (format === "maven" ? PackageMavenGroupSchema : format === "pypi" ? PackagePythonNameSchema : PackageScopeSchema);
/** The characters a token may have (Code refuses others for a registry you run yourself). */
export const PACKAGE_CUSTOM_TOKEN = /^[A-Za-z0-9._~+/=-]+$/u;
/** Code's most scopes for one host. */
export const PACKAGE_SCOPES_MAX = 8;
export const PACKAGE_TOKEN_MIN_LENGTH = 16;
export const PACKAGE_TOKEN_MAX_LENGTH = 8_192;

/** One host's status line. `setBy` is a person's Rovara id. Nothing in it is, or comes from, the token. */
export const PackageRegistryStatusSchema = z.object({
  host: z.string().min(1).max(253),
  /** Absent from an older Code: the fixed host's format, else npm. */
  format: z.enum(["npm", "maven", "pypi"]).optional(),
  /** A Maven or Python registry's address. */
  url: z.string().min(1).max(512).optional(),
  /** True for a registry you run yourself whose host is not on Rovara's built-in list of reachable sites. */
  needsAllow: z.boolean().optional(),
  state: z.enum(["not_set", "set", "being_removed"]),
  revision: z.number().int().min(0).max(1_000_000),
  scopes: z.array(z.string().min(1).max(214)).max(PACKAGE_SCOPES_MAX),
  setAt: z.string().datetime().optional(),
  setBy: z.string().min(1).max(128).optional(),
  removedAt: z.string().datetime().optional(),
});
export type PackageRegistryStatus = z.infer<typeof PackageRegistryStatusSchema>;
export const PackageRegistriesViewSchema = z.object({ registries: z.array(PackageRegistryStatusSchema).max(16) });
export type PackageRegistriesView = z.infer<typeof PackageRegistriesViewSchema>;

/** `PUT`: connect or replace. `expectedRevision` is the revision the person saw (0 when none). */
export const PackageTokenPutBodySchema = z.object({
  requestId: z.string().uuid(),
  expectedRevision: z.number().int().min(0).max(1_000_000),
  host: z.string().min(1).max(253),
  scopes: z.array(z.string().min(1).max(214)).min(1).max(PACKAGE_SCOPES_MAX).refine((scopes) => new Set(scopes).size === scopes.length),
  token: z.string().min(PACKAGE_TOKEN_MIN_LENGTH).max(PACKAGE_TOKEN_MAX_LENGTH),
  /** Maven and Python: the registry's format and address, and the user name it takes beside the token (write-only, like the token). A fixed npm host sends none of them. */
  format: z.enum(["maven", "pypi"]).optional(),
  url: z.string().min(1).max(512).optional(),
  username: z.string().regex(PACKAGE_USERNAME).optional(),
}).strict();
export type PackageTokenPutBody = z.infer<typeof PackageTokenPutBodySchema>;
/** `DELETE`: remove. */
export const PackageTokenDeleteBodySchema = z.object({ requestId: z.string().uuid(), expectedRevision: z.number().int().min(0).max(1_000_000), host: z.string().min(1).max(253), format: z.enum(["maven", "pypi"]).optional() }).strict();
export type PackageTokenDeleteBody = z.infer<typeof PackageTokenDeleteBodySchema>;

/** Cloud's own fixed words (the server's copy is in cloud-server/src/package-tokens-routes.ts). Code's own refusal words are shown as Code gave them, chosen by the error's code. */
export const PACKAGE_TOKEN_WORDS = Object.freeze({
  notAdmin: "Only a company owner or admin can see or change the company's package token.",
  invalid: "That request isn't in the shape this page sends.",
  notYet: "Private package tokens aren't available on this Rovara yet.",
  unavailable: "The company's package token couldn't be read or changed just now. Try again.",
});
/** The codes whose words Code wrote for a person (and Cloud passes on as given). Any other code reads as `unavailable`. */
export const PACKAGE_TOKEN_CODE_KEYS = ["CONFIG_INVALID", "CHANGE_STALE", "FORBIDDEN", "NOT_FOUND", "RUNTIME_UNAVAILABLE", "AUDIT_UNAVAILABLE"] as const;
