import { createHash } from "node:crypto";
import { createCloudHandler as createRealCloudHandler, type CloudHandlerOptions, type CloudRequest, type CloudResponse } from "../../packages/cloud-server/src/index.js";

/**
 * SIGNIN-BIND: Cloud's sign-in callback completes only for the browser that started the sign-in, which holds the cookie `GET /v1/auth/browser/authorize` set (handler.ts). A test that
 * drives a whole sign-in through one handler is one browser, so this wrapper keeps that one cookie the way a browser would: kept from the Set-Cookie lines it sees, sent back with the
 * next request, dropped when the handler expires it. A test of the binding itself uses `createRealCloudHandler` and carries cookies by hand.
 */
export const SIGN_IN_BIND_NAME = /^(?:__Host-)?rovara_cloud_signin$/u;

type Handler = (request: CloudRequest) => Promise<CloudResponse | undefined>;

/** The handler as one browser sees it; `.bare` is the same server with no browser (no cookies kept or sent), for a request from some other browser. */
export function createCloudHandler(options: CloudHandlerOptions): Handler & { bare: Handler } {
  const handler = createRealCloudHandler(options);
  let held: { name: string; value: string } | undefined;
  const browser: Handler = async (request) => {
    const sent = held === undefined || (request.headers.cookie ?? "").split(";").some((part) => part.trim().split("=")[0] === held!.name) ? request
      : { ...request, headers: { ...request.headers, cookie: [request.headers.cookie, `${held.name}=${held.value}`].filter((part) => part !== undefined && part !== "").join("; ") } };
    const answer = await handler(sent);
    for (const line of [answer?.headers["set-cookie"], ...(answer?.cookies ?? [])]) {
      const [pair = "", ...attributes] = (line ?? "").split(";").map((part) => part.trim());
      const [name = "", ...value] = pair.split("=");
      if (!SIGN_IN_BIND_NAME.test(name)) continue;
      held = attributes.includes("Max-Age=0") ? undefined : { name, value: value.join("=") };
    }
    return answer;
  };
  return Object.assign(browser, { bare: handler });
}

export { createRealCloudHandler };

/** The cookie header of the browser that started the sign-in `state`, for a test that planted that state in the store instead of going through `authorize`. */
export const signInBindCookieFor = (state: string, secure = true) => `${secure ? "__Host-" : ""}rovara_cloud_signin=${createHash("sha256").update(`signin-bind.${state}`).digest("base64url")}`;
