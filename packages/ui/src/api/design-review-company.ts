// Design review for the company (Code `GET`/`POST /v1/app/org/design-review` through Cloud, packages/cloud-server/src/design-review-company-routes.ts): whether design review is ALLOWED. It is on by default for large or high-risk tasks;
// a company owner or admin may forbid it. Code decides who may change it, applies the change at once and writes the audit entry; this client only asks. The reader is total over untrusted data: a body that is not the shape throws ("couldn't be read").
import { useMemo } from "react";
import { useAppHost, type AppHost } from "../host.js";
import { createApiClient } from "./client.js";
import { ApiError } from "./errors.js";

export const DESIGN_REVIEW_COMPANY_PATH = "/v1/app/org/design-review";
export interface DesignReviewCompanyRead {
 /** Whether design review is allowed. A company that never saved it reads allowed (revision 0). */
 allowed: boolean;
 /** The revision a change names; 0 while the company has never saved. */
 revision: number;
 /** The stored setting does not read: nothing is offered to change. */
 unreadable: boolean;
 /** A company rule holds every project to stricter design review than it may choose (any field of the lock is set). Not edited here. */
 locked: boolean;
}

export function readDesignReviewCompany(body: unknown): DesignReviewCompanyRead {
 const bad = () => new Error("not the company's design review setting");
 if (typeof body !== "object" || body === null || Array.isArray(body)) throw bad();
 const { allowed, revision, unreadable, lock } = body as Record<string, unknown>;
 if (typeof allowed !== "boolean" || typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0 || typeof unreadable !== "boolean" || typeof lock !== "object" || lock === null || Array.isArray(lock)) throw bad();
 return { allowed, revision, unreadable, locked: Object.keys(lock).length > 0 };
}

export function createDesignReviewCompanyApi(host: AppHost) {
 const api = createApiClient(host);
 return {
  read: () => api.get(DESIGN_REVIEW_COMPANY_PATH, { parse: readDesignReviewCompany }),
  /** Allow or do not allow, against the revision the page read (a changed one is refused as stale). */
  setAllowed: (expectedRevision: number, allowed: boolean) => api.sendAnswer("POST", DESIGN_REVIEW_COMPANY_PATH, { action: "allow", expectedRevision, allowed }, { parse: readDesignReviewCompany }, { retry: "never" }),
 };
}
export function useDesignReviewCompanyApi() { const host = useAppHost(); return useMemo(() => createDesignReviewCompanyApi(host), [host]); }

/** Cloud says this Rovara's Code does not serve the setting yet (501), or Code's own unknown-route 404. */
export const designReviewAbsent = (error: unknown) => error instanceof ApiError && (error.code === "NOT_ON_CODE_YET" || error.status === 501 || error.status === 404);
/** The sentences the card says, by the refusal's code: Cloud's own fixed words (the same as the server's), never the text a response carries. */
export const DESIGN_REVIEW_UNAVAILABLE = "Design review couldn't be read or saved just now. Nothing was changed. Try again in a moment.";
const BY_CODE: Record<string, string> = {
 FORBIDDEN: "Only a company owner or admin can see or change whether design review is allowed.",
 CONFIG_INVALID: "That isn't a change design review can make. Reload this page and try again.",
 CHANGE_STALE: "This changed since you opened it. Reload it and try again.",
 NOT_ON_CODE_YET: "Design review settings aren't available on this Rovara yet.",
};
export function designReviewWords(error: unknown): string {
 if (!(error instanceof ApiError)) return DESIGN_REVIEW_UNAVAILABLE;
 if (error.code === "NETWORK_ERROR") return error.message;
 return Object.hasOwn(BY_CODE, error.code) ? BY_CODE[error.code]! : DESIGN_REVIEW_UNAVAILABLE;
}
export const designReviewKey = (scope: readonly string[]) => ["admin", "lane-c", "design-review-company", ...scope] as const;
