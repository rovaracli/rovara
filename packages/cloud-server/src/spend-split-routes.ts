// The Spending page's split (Code API 1.47, route id `report.spend.read`): what the company spent in one month by AI source and by step, and the tasks that began per project.
//
//   GET /v1/app/org/report/spend[?month=YYYY-MM]  -> Code GET /v1/app/org/report/spend[?month=YYYY-MM]   (a company owner or admin)
//     { month, spentUsd, bySource: [{ source, spentUsd, estimated?, note? }], byStep: [{ step, spentUsd, estimated?, note? }], byProject: [{ project, taskCount }] }
//
// Code works the split out from the gateway's counters: each list adds up to `spentUsd`, and what it did not record is ONE `other` entry, `estimated`, with its `note`. Cloud makes nothing up and guesses nothing:
//   - the company and the role are Code's access check now; a person who is not an owner or admin is refused here without asking Code. The only query kept is `month`; any other name is refused.
//   - the answer is rebuilt from the members the page draws (unknown members are dropped, an entry that does not read makes the whole answer unreadable), and Code's `note` is plain display text (engine-text.ts), never markup.
//   - Code's refusals reach the page as Cloud's fixed words: 403 (not an admin), 400 (a month the page does not offer), 404 or 501 (this Code does not serve it yet) and 503 (could not be read just now).
import { isCodeOutcomeUnknown, CodeError } from "./code-client.js";
import { companyCaller, isCompanyAdmin, refused } from "./company-caller.js";
import { engineText } from "./engine-text.js";
import type { Route, RouteAnswer, RouteContext } from "./routes.js";
import { plain } from "./wiki-routes.js";

export const SPEND_SPLIT_CODE_PATH = "/v1/app/org/report/spend";
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/u;
/** The most entries of one list an answer carries (Code's lists are a handful of sources and steps; its projects are the company's own). */
const LIST_MAX = 200;
const NAME_MAX = 200;
const NAME_UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

const refusal = (status: number, code: string, message: string): RouteAnswer => Object.freeze({ status, body: Object.freeze({ error: Object.freeze({ code, message }) }) });
export const SPEND_SPLIT_WORDS = Object.freeze({
  notAdmin: refusal(403, "FORBIDDEN", "Only a company owner or admin can view company spending."),
  badMonth: refusal(400, "CONFIG_INVALID", "That isn't a month this page offers."),
  notConnected: refusal(501, "NOT_ON_CODE_YET", "The split of spending isn't available on this Rovara yet."),
  unavailable: refusal(503, "RUNTIME_UNAVAILABLE", "The split of spending couldn't be read just now. Try again."),
  unreadable: refusal(502, "RUNTIME_UNAVAILABLE", "Rovara Code sent a split of spending Cloud couldn't read."),
});
const W = SPEND_SPLIT_WORDS;

const usd = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000_000;
const name = (value: unknown): value is string => typeof value === "string" && value !== "" && Array.from(value).length <= NAME_MAX && !NAME_UNSAFE.test(value);

export interface SpendPart { spentUsd: number; estimated?: true; note?: string }
export interface SpendSplit {
  month: string; spentUsd: number;
  bySource: Array<{ source: string } & SpendPart>; byStep: Array<{ step: string } & SpendPart>; byProject: Array<{ project: string; taskCount: number }>;
}

/** One list entry: its name and amount, whether Code worked it out (`estimated`) and its note as plain text. undefined when it does not read. */
function partOf(entry: unknown, key: "source" | "step"): ({ [k in typeof key]: string } & SpendPart) | undefined {
  if (!plain(entry) || !name(entry[key]) || !usd(entry["spentUsd"])) return undefined;
  const { estimated, note } = entry;
  if (estimated !== undefined && typeof estimated !== "boolean") return undefined;
  if (note !== undefined && typeof note !== "string") return undefined;
  const said = note === undefined ? undefined : engineText(note);
  return { [key]: entry[key], spentUsd: entry["spentUsd"], ...(estimated === true ? { estimated: true as const } : {}), ...(said === undefined ? {} : { note: said }) } as { [k in typeof key]: string } & SpendPart;
}
function listOf<K extends "source" | "step">(value: unknown, key: K): Array<{ [k in K]: string } & SpendPart> | undefined {
  if (!Array.isArray(value) || value.length > LIST_MAX) return undefined;
  const out: Array<{ [k in K]: string } & SpendPart> = [];
  for (const entry of value as unknown[]) { const part = partOf(entry, key); if (part === undefined) return undefined; out.push(part); }
  return new Set(out.map((part) => (part as Record<string, unknown>)[key])).size === out.length ? out : undefined;
}

/** Code's answer rebuilt from the members the page draws, or undefined when anything is off. `asked` is the month the person asked for (when they did): Code must answer that month. */
export function spendSplitView(value: unknown, asked: string | undefined): SpendSplit | undefined {
  if (!plain(value)) return undefined;
  const month = value["month"];
  if (typeof month !== "string" || !MONTH.test(month) || (asked !== undefined && month !== asked) || !usd(value["spentUsd"])) return undefined;
  const bySource = listOf(value["bySource"], "source"), byStep = listOf(value["byStep"], "step"), projects = value["byProject"];
  if (bySource === undefined || byStep === undefined || !Array.isArray(projects) || projects.length > LIST_MAX) return undefined;
  const byProject: SpendSplit["byProject"] = [];
  for (const entry of projects as unknown[]) {
    if (!plain(entry) || !name(entry["project"]) || typeof entry["taskCount"] !== "number" || !Number.isSafeInteger(entry["taskCount"]) || entry["taskCount"] < 0) return undefined;
    byProject.push({ project: entry["project"], taskCount: entry["taskCount"] });
  }
  if (new Set(byProject.map((row) => row.project)).size !== byProject.length) return undefined;
  return { month, spentUsd: value["spentUsd"], bySource, byStep, byProject };
}

/** Code's refusal in Cloud's fixed words. */
export function spendSplitRefusal(error: CodeError): RouteAnswer {
  if (isCodeOutcomeUnknown(error)) return { status: error.status, body: error.body };
  if (error.status === 403) return W.notAdmin;
  if (error.status === 400) return W.badMonth;
  if (error.status === 404 || error.status === 501) return W.notConnected;
  return W.unavailable;
}

/** The month the person asked for: none (Code answers the current month), one valid month, or `null` for anything else (a second name, a repeated or malformed month). */
function askedMonth(query: URLSearchParams): string | undefined | null {
  const names = [...query.keys()];
  if (names.length === 0) return undefined;
  const all = query.getAll("month");
  return names.every((one) => one === "month") && all.length === 1 && MONTH.test(all[0]!) ? all[0]! : null;
}

async function readSplit(context: RouteContext): Promise<RouteAnswer> {
  const who = await companyCaller(context);
  if (refused(who)) return who;
  // The role first (as Code does): a plain member learns nothing more, and Code is not asked.
  if (!isCompanyAdmin(who.companyRole)) return W.notAdmin;
  const month = askedMonth(context.query);
  if (month === null) return W.badMonth;
  let got: unknown;
  try {
    got = await context.client.json<unknown>(context.session, month === undefined ? SPEND_SPLIT_CODE_PATH : `${SPEND_SPLIT_CODE_PATH}?month=${month}`);
  } catch (error) {
    // An ended sign-in (SignInEnded) is not a CodeError: it reaches the handler, which signs the person out.
    if (error instanceof CodeError) return spendSplitRefusal(error);
    throw error;
  }
  const view = spendSplitView(got, month);
  return view === undefined ? W.unreadable : { status: 200, body: view };
}

export const SPEND_SPLIT_ROUTES: Route[] = [{ method: "GET", path: /^\/org\/report\/spend$/u, answer: readSplit }];
