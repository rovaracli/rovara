// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { ApiError } from "../../packages/ui/src/api/errors.js";
import { isFinalActionRefusal } from "../../packages/ui/src/safe-action.js";
import "./support/render.js";
afterEach(() => { localStorage.clear(); });
it.each(["stop", "close", "take-over"])("%s: Cloud's pre-forward request validation and missing session are final", action => {
 const route = `/v1/app/sessions/ses_aaaaaaaaaaaaaaaaaaaa/${action}`;
 expect(isFinalActionRefusal(new ApiError(400, "CONFIG_INVALID", "requestId must be a UUID."), { route })).toBe(true);
 expect(isFinalActionRefusal(new ApiError(404, "SESSION_NOT_FOUND", "That session doesn't exist, or you can't see it."), { route })).toBe(true);
 // These Codes may also come from later work inside Code itself: no guess from the status alone.
 expect(isFinalActionRefusal(new ApiError(404, "TASK_NOT_FOUND", "no such task"), { route })).toBe(false);
 expect(isFinalActionRefusal(new ApiError(400, "CONFIG_INVALID", "A later Code operation failed"), { route })).toBe(false);
});
