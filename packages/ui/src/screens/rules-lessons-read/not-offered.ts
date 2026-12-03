import { ApiError } from "../../api/errors.js";
import { accessEndedCode, isRouteNotServed } from "../../api/served-read.js";

/**
 * A read this install does not offer, or one that is switched off on purpose: Cloud's 501 NOT_ON_CODE_YET, Code's 404 ROUTE_NOT_SERVED and
 * Code's 404 LESSONS_SWITCHED_OFF ("Lessons are off."). None of these is lost access (the person is signed in and the page itself loaded), so
 * the page hides what the read would have filled in instead of drawing an error or a "can't tell yet" box with a Load again that can never succeed.
 */
export function isNotOffered(error: unknown): boolean {
 return error instanceof ApiError && accessEndedCode(error) === undefined && (error.status === 501 || error.code === "NOT_ON_CODE_YET" || error.code === "LESSONS_SWITCHED_OFF" || isRouteNotServed(error));
}
/** True once a read has failed because the install does not offer it. */
export function readNotOffered(read: { isError: boolean; error: unknown }): boolean { return read.isError && isNotOffered(read.error); }
export const NOT_OFFERED_LINE = "This isn’t available yet.";
