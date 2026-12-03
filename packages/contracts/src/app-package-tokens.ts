// The company's private package token, as the web app sees it (PKG-TOKEN-UI, owner 2026-11-29; Code `GET`/`PUT`/`DELETE /v1/app/company/package-registries`, served by Code's core host).
// A company owner or admin pastes a classic GitHub token (read:packages only) or an npm access token (read-only) once, for each registry; Code checks it with GitHub, keeps it in its secret store, and never answers it back. Every answer here is a status line:
// who set it and when, the npm scopes it serves, never a token, a length or a hash of one. Cloud's server holds its own copy of the fixed words (it has no zod); a test keeps the two equal.
import { z } from "zod";

/** The path the app calls (Cloud's server forwards it to Code's route of the same path). */
export const PACKAGE_REGISTRIES_PATH = "/v1/app/company/package-registries" as const;
/** GitHub Packages' npm registry: the first registry Code can hold a token for. */
export const PACKAGE_REGISTRY_HOST = "npm.pkg.github.com" as const;
/** The registries Code can hold a token for, in the order the page lists them: its host, the name a person reads, what the token is called on the form and what it starts with. */
export const PACKAGE_REGISTRIES = [
  { host: PACKAGE_REGISTRY_HOST, name: "GitHub Packages", tokenLabel: "GitHub token", tokenStart: "ghp_" },
  { host: "registry.npmjs.org", name: "npmjs.com", tokenLabel: "npm token", tokenStart: "npm_" },
] as const;
export type PackageRegistryHost = (typeof PACKAGE_REGISTRIES)[number]["host"];
export const packageRegistryOf = (host: string | undefined) => PACKAGE_REGISTRIES.find((one) => one.host === host);
export const isPackageRegistryHost = (host: string | undefined): host is PackageRegistryHost => packageRegistryOf(host) !== undefined;
/** GitHub's classic token page with the one scope Rovara needs and a note already filled in. The steps beside it say the same in words, so a changed page still works. */
export const PACKAGE_TOKEN_GITHUB_URL = "https://github.com/settings/tokens/new?scopes=read:packages&description=Rovara%20packages" as const;
/** npm's own guide to access tokens (the steps beside the link say the same in words). */
export const PACKAGE_TOKEN_NPM_URL = "https://docs.npmjs.com/creating-and-viewing-access-tokens" as const;

export const PackageScopeSchema = z.string().regex(/^@[a-z0-9][a-z0-9._~-]{0,213}$/u);
/** Code's most scopes for one host. */
export const PACKAGE_SCOPES_MAX = 8;
export const PACKAGE_TOKEN_MIN_LENGTH = 16;
export const PACKAGE_TOKEN_MAX_LENGTH = 8_192;

/** One host's status line. `setBy` is a person's Rovara id. Nothing in it is, or comes from, the token. */
export const PackageRegistryStatusSchema = z.object({
  host: z.string().min(1).max(253),
  state: z.enum(["not_set", "set", "being_removed"]),
  revision: z.number().int().min(0).max(1_000_000),
  scopes: z.array(PackageScopeSchema).max(PACKAGE_SCOPES_MAX),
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
  scopes: z.array(PackageScopeSchema).min(1).max(PACKAGE_SCOPES_MAX).refine((scopes) => new Set(scopes).size === scopes.length),
  token: z.string().min(PACKAGE_TOKEN_MIN_LENGTH).max(PACKAGE_TOKEN_MAX_LENGTH),
}).strict();
export type PackageTokenPutBody = z.infer<typeof PackageTokenPutBodySchema>;
/** `DELETE`: remove. */
export const PackageTokenDeleteBodySchema = z.object({ requestId: z.string().uuid(), expectedRevision: z.number().int().min(0).max(1_000_000), host: z.string().min(1).max(253) }).strict();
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
