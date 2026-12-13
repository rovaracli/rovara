// Batch WIKI-AUTO-SWITCH (owner decision 2026-12-13): the company's default for the automatic wiki build of NEW projects, passed to Rovara Code as the signed-in person, with their own token.
//
//   GET /v1/app/company/wiki-auto   -> Code GET /v1/app/company/wiki-auto   { on, canManage, question, estimate }   (the app gets { on, canManage, question, estimateLine })
//   PUT /v1/app/company/wiki-auto   { requestId, on }  -> Code PUT /v1/app/company/wiki-auto
//
// Rules (as system-runs-routes.ts):
//   - Only a company owner or administrator uses it. Cloud asks Code who the person is and their role NOW; anyone else gets one fixed 403 and Code is not asked. Code checks the same rule on its live membership.
//   - The browser sends a request id and the one choice. Nothing else is forwarded; an extra field, a malformed body or any query is refused without asking Code.
//   - The answer is rebuilt field by field and must read, else the whole read is refused. Code's question and the estimate line are Code's own words, shown as plain text. No other dollar figure crosses.
//   - Code's refusals reach the app as Code's own sentence (400/403/503) or Cloud's fixed words. Until Code serves the route, its unknown-route 404 reads "isn't available on this Rovara yet" (501 NOT_ON_CODE_YET).
//   - The logs say what was done (on or off), never what the person wrote.
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { engineRefusal, engineText } from "./engine-text.js";
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";
import { WIKI_SETUP_ANSWERS as A } from "./wiki-setup-routes.js";
import { Unreadable, need, plain, rec } from "./wiki-routes.js";

const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
const CODE_PATH = "/v1/app/company/wiki-auto";
const NOT_ALLOWED = Object.freeze({ status: 403, body: Object.freeze({ error: Object.freeze({ code: "FORBIDDEN", message: "Only company owners and admins can change whether new projects build their wiki automatically." }) }) }) as RouteAnswer;
const UNAVAILABLE = Object.freeze({ status: 503, body: Object.freeze({ error: Object.freeze({ code: "RUNTIME_UNAVAILABLE", message: "The automatic wiki setting could not be read or changed just now. Try again." }) }) }) as RouteAnswer;
const NOT_YET = Object.freeze({ status: 501, body: Object.freeze({ error: Object.freeze({ code: "NOT_ON_CODE_YET", message: "The automatic wiki setting isn't available on this Rovara yet." }) }) }) as RouteAnswer;

/** The PUT body: exactly a request id and the choice, rebuilt (nothing else is passed on). */
export function wikiAutoDefaultBody(body: unknown): { requestId: string; on: boolean } | undefined {
  if (!plain(body)) return undefined;
  const keys = Object.keys(body);
  if (keys.length !== 2 || !keys.includes("requestId") || !keys.includes("on")) return undefined;
  const id = body["requestId"], on = body["on"];
  if (typeof id !== "string" || !REQUEST_ID.test(id) || typeof on !== "boolean") return undefined;
  return { requestId: id, on };
}

/** Code's answer rebuilt: the choice, who may change it, Code's question and the estimate line. Throws `Unreadable` for anything else. */
export function wikiAutoDefaultAnswer(value: unknown): { on: boolean; canManage: boolean; question: string; estimateLine: string } {
  const f = rec(value), estimate = rec(f["estimate"]);
  const question = engineText(f["question"], 200), estimateLine = engineText(estimate["line"], 300);
  need(typeof f["on"] === "boolean" && typeof f["canManage"] === "boolean" && question !== undefined && estimateLine !== undefined, f["on"]);
  return { on: f["on"] as boolean, canManage: f["canManage"] as boolean, question: question!, estimateLine: estimateLine! };
}

/** Code's refusal: a 404 reads "not available yet" in Cloud's words; Code's own sentence for its 400/403/503 is shown as sent; anything else is Cloud's own sentence. */
export function wikiAutoDefaultRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 404) return NOT_YET;
  const shown = engineRefusal(error);
  if (shown !== undefined) return shown;
  if (error.status === 403) return NOT_ALLOWED;
  if (error.status === 400) return A.invalid;
  return UNAVAILABLE;
}

const logged = (action: string): void => { console.log(JSON.stringify({ event: "cloud.wiki_auto_default", action })); };

async function authorised(context: RouteContext): Promise<RouteAnswer | undefined> {
  if ([...context.query.keys()].length > 0) return A.invalid;
  let who: Awaited<ReturnType<typeof companyCaller>>;
  try {
    who = await companyCaller(context);
  } catch (error) {
    if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
    if (error instanceof CodeError) return UNAVAILABLE;
    throw error;
  }
  if (refused(who)) return who;
  return isCompanyAdmin(who.companyRole) ? undefined : NOT_ALLOWED;
}

async function forward(context: RouteContext, init: { method?: string; body?: unknown } = {}): Promise<RouteAnswer> {
  let got: unknown;
  try {
    got = await context.client.json<unknown>(context.session, CODE_PATH, init);
  } catch (error) {
    if (error instanceof CodeError) return wikiAutoDefaultRefusal(error);
    throw error;
  }
  try { return { status: 200, body: wikiAutoDefaultAnswer(got) }; } catch (error) { if (error instanceof Unreadable) return UNAVAILABLE; throw error; }
}

export const WIKI_AUTO_DEFAULT_ROUTES: Route[] = [
  {
    method: "GET", path: /^\/company\/wiki-auto$/u,
    answer: async (context) => (await authorised(context)) ?? forward(context),
  },
  {
    method: "PUT", path: /^\/company\/wiki-auto$/u,
    answer: async (context) => {
      const refusal = await authorised(context);
      if (refusal !== undefined) return refusal;
      const sent = wikiAutoDefaultBody(context.body);
      if (sent === undefined) return A.invalid;
      const out = await forward(context, { method: "PUT", body: sent });
      if (out.status === 200) logged(sent.on ? "on" : "off");
      return out;
    },
  },
];
