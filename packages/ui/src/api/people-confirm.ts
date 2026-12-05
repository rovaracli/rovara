// The People confirmation page's two calls (Cloud's `/v1/app/me/people-confirm/{token}`; Cloud passes them to Rovara Code as the signed-in person). A role or ownership change proposed from an AI tool or a
// script waits for a person to confirm it at `/app/people/confirm/<token>`; the token is `<task id>.<request id>`.
//   GET  -> { status: "pending", effect, requestedBy?, companyName?, expiresAt } | { status: "complete" }   (who asked and the company are optional: shown when Code gives them)
//   POST -> { status: "COMMITTED" | "PENDING" }
// Readers are total over untrusted data; the effect sentence is plain text, drawn as text.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export const PEOPLE_CONFIRM_PAGE = "/app/people/confirm";
export const peopleConfirmPath = (token: string) => `/v1/app/me/people-confirm/${encodeURIComponent(token)}`;

export type PeopleConfirmView = { status: "complete" } | { status: "pending"; effect: string; requestedBy?: string; companyName?: string; expiresAt: string };
const plain = (value: unknown): string | undefined => typeof value === "string" && value.length > 0 && value.length <= 200 && !/[\p{Cc}\p{Cf}]/u.test(value) ? value : undefined;
export function readPeopleConfirm(body: unknown): PeopleConfirmView {
 if (isRecord(body) && body["status"] === "complete") return { status: "complete" };
 const effect = isRecord(body) ? body["effect"] : undefined, expires = isRecord(body) ? body["expiresAt"] : undefined;
 if (isRecord(body) && body["status"] === "pending" && typeof effect === "string" && effect.length > 0 && effect.length <= 400 && !/[\p{Cc}\p{Cf}]/u.test(effect) && typeof expires === "string" && expires.length <= 40 && Number.isFinite(Date.parse(expires))) { const by = plain(body["requestedBy"]), company = plain(body["companyName"]); return { status: "pending", effect, ...(by === undefined ? {} : { requestedBy: by }), ...(company === undefined ? {} : { companyName: company }), expiresAt: expires }; }
 throw new Error("not a People confirmation");
}
export function readPeopleConfirmed(body: unknown): { status: "COMMITTED" | "PENDING" } {
 if (isRecord(body) && (body["status"] === "COMMITTED" || body["status"] === "PENDING")) return { status: body["status"] };
 throw new Error("not a People confirmation answer");
}
