// The company's private package token (PKG-TOKEN-UI; Code `GET`/`PUT`/`DELETE /v1/app/company/package-registries` through Cloud). Code decides who may; this client only asks.
// The token goes out in one PUT body and nowhere else: the request is never retried or stored, and a refusal is shown in Code's own words only when they are safe to show (chosen by the error's code).
import { useMemo } from "react";
import { PACKAGE_REGISTRIES_PATH, PACKAGE_TOKEN_CODE_KEYS, PACKAGE_TOKEN_WORDS, PackageRegistriesViewSchema, PackageRegistryStatusSchema, PackageTokenDeleteBodySchema, PackageTokenPutBodySchema, type PackageRegistryStatus, type PackageTokenPutBody } from "@agentx/contracts/web";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

export type { PackageRegistryStatus } from "@agentx/contracts/web";
export { PACKAGE_REGISTRIES, PACKAGE_REGISTRY_HOST, PACKAGE_TOKEN_GITHUB_URL, PACKAGE_TOKEN_NPM_URL, isPackageRegistryHost, packageFormatOf, packageRegistryOf } from "@agentx/contracts/web";
const NEVER = { retry: "never" } as const;

export function createPackageTokensApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: () => api.get(PACKAGE_REGISTRIES_PATH, PackageRegistriesViewSchema),
  connect: (body: PackageTokenPutBody) => api.sendAnswer("PUT", PACKAGE_REGISTRIES_PATH, PackageTokenPutBodySchema.parse(body), PackageRegistryStatusSchema, NEVER),
  remove: (body: { requestId: string; expectedRevision: number; host: string; format?: "maven" | "pypi" }) => api.sendAnswer("DELETE", PACKAGE_REGISTRIES_PATH, PackageTokenDeleteBodySchema.parse(body), PackageRegistryStatusSchema, NEVER),
 };
}
export function usePackageTokensApi() { const host = useAppHost(); return useMemo(() => createPackageTokensApi(host), [host]); }

/** Cloud says this Rovara's Code does not serve the route yet (501), or Code's own unknown-route 404. */
export const packageTokensAbsent = (error: unknown) => error instanceof ApiError && (error.code === "NOT_ON_CODE_YET" || error.status === 501 || error.status === 404);
/** Text that looks like a GitHub or npm token. */
const TOKEN_SHAPED = /\bgh[pousr]_[A-Za-z0-9]{6,}|github_pat_[A-Za-z0-9_]{6,}|\bnpm_[A-Za-z0-9]{6,}|\bpypi-[A-Za-z0-9_-]{16,}/u;
/**
 * A refusal's words: Code's own, as given, when the error's code is one whose words Code wrote for a person and they carry no token (not the token just sent, not token-shaped text);
 * a lost connection's fixed sentence; otherwise Cloud's fixed "couldn't be read or changed" words. Never the server's other text.
 */
export function packageTokenWords(error: unknown, sentToken?: string): string {
 if (!(error instanceof ApiError)) return PACKAGE_TOKEN_WORDS.unavailable;
 if (error.code === "NETWORK_ERROR") return error.message;
 const known = (PACKAGE_TOKEN_CODE_KEYS as readonly string[]).includes(error.code) || error.code === "NOT_ON_CODE_YET";
 const safe = error.message !== "" && !TOKEN_SHAPED.test(error.message) && (sentToken === undefined || sentToken === "" || !error.message.includes(sentToken));
 return known && safe ? error.message : PACKAGE_TOKEN_WORDS.unavailable;
}
export const packageTokensKey = (scope: readonly string[]) => ["admin", "private-packages", ...scope] as const;
export type PackageTokenStatus = PackageRegistryStatus;
