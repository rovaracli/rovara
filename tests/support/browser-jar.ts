import { createHash } from "node:crypto";
import { createCloudHandler as createRealCloudHandler, type CloudHandlerOptions, type CloudRequest, type CloudResponse } from "../../packages/cloud-server/src/index.js";

/**
 * SIGNIN-BIND: Cloud's sign-in callback completes only for the browser that started the sign-in, which holds the cookie `GET /v1/auth/browser/authorize` set (handler.ts), one per
 * sign-in. A test that drives a whole sign-in through one handler is one browser, so this wrapper keeps those cookies the way a browser would: kept from the Set-Cookie lines it
 * sees, sent back with the next request, dropped when the handler expires them. A test of the binding itself uses `createRealCloudHandler` and carries cookies by hand.
 */
export const SIGN_IN_BIND_NAME = /^(?:__Host-)?rovara_cloud_signin_[A-Za-z0-9_-]{12}$/u;

type Handler = (request: CloudRequest) => Promise<CloudResponse | undefined>;

/** The handler as one browser sees it; `.bare` is the same server with no browser (no cookies kept or sent), for a request from some other browser. */
export function createCloudHandler(options: CloudHandlerOptions): Handler & { bare: Handler } {
  const handler = createRealCloudHandler(options);
  const held = new Map<string, string>();
  const browser: Handler = async (request) => {
    const sentNames = new Set((request.headers.cookie ?? "").split(";").map((part) => part.trim().split("=")[0]));
    const extra = [...held].filter(([name]) => !sentNames.has(name)).map(([name, value]) => `${name}=${value}`);
    const sent = extra.length === 0 ? request
      : { ...request, headers: { ...request.headers, cookie: [request.headers.cookie, ...extra].filter((part) => part !== undefined && part !== "").join("; ") } };
    const answer = await handler(sent);
    for (const line of [answer?.headers["set-cookie"], ...(answer?.cookies ?? [])]) {
      const [pair = "", ...attributes] = (line ?? "").split(";").map((part) => part.trim());
      const [name = "", ...value] = pair.split("=");
      if (!SIGN_IN_BIND_NAME.test(name)) continue;
      if (attributes.includes("Max-Age=0")) held.delete(name);
      else held.set(name, value.join("="));
    }
    return answer;
  };
  return Object.assign(browser, { bare: handler });
}

export { createRealCloudHandler };

/** The cookie name of the sign-in `state` (handler.ts signInBindName). */
export const signInBindNameFor = (state: string, secure = true) =>
  `${secure ? "__Host-" : ""}rovara_cloud_signin_${createHash("sha256").update(`signin-bind-name.${state}`).digest("base64url").slice(0, 12)}`;

/** The cookie header of the browser that started the sign-in `state`, for a test that planted that state in the store instead of going through `authorize`. */
export const signInBindCookieFor = (state: string, secure = true) => `${signInBindNameFor(state, secure)}=${createHash("sha256").update(`signin-bind.${state}`).digest("base64url")}`;
