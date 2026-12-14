// AI-ALLOWANCE 1214: a new company's one-time Rovara AI allowance (Cloud's `GET /v1/app/org/ai-allowance`), and the words every place in the app says about it. The reader is total over
// untrusted data: anything that is not the shape is unreadable (nothing is drawn), never a guessed figure. Owners and admins get the figures; a member gets only whether to warn.
import { ApiError } from "./errors.js";

export const AI_ALLOWANCE_PATH = "/v1/app/org/ai-allowance";
/** Where a company connects its own AI key (Admin > Models and spending > Models, "Connect company AI"). */
export const CONNECT_OWN_AI_PATH = "/app/admin/ai-spending";
export const CONNECT_OWN_AI_LABEL = "Connect your own AI";
export type AllowanceRead =
 | { state: "none" }
 | { state: "set"; warn: boolean; usedUp: boolean; allowanceUsdMicros?: number; spentMicros?: number; /** The company's own AI its agents now use ("OpenAI"), when they no longer run on Rovara's AI. */ agentsUse?: string };
/** The only names `agentsUse` may carry (cloud-server ai-allowance-routes.ts OWN_AGENT_AI_NAME): anything else is no name, never text from the answer. */
export const AGENTS_USE_NAMES: readonly string[] = ["Anthropic", "OpenAI", "OpenRouter", "your own Bedrock", "your own AI endpoint"];

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const micros = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
export function readAllowance(body: unknown): AllowanceRead {
 if (!isRecord(body)) throw new Error("not an allowance");
 if (body["state"] === "none") return { state: "none" };
 if (body["state"] !== "set" || typeof body["warn"] !== "boolean" || typeof body["usedUp"] !== "boolean") throw new Error("not an allowance");
 return { state: "set", warn: body["warn"], usedUp: body["usedUp"], ...(micros(body["allowanceUsdMicros"]) ? { allowanceUsdMicros: body["allowanceUsdMicros"] } : {}), ...(micros(body["spentMicros"]) ? { spentMicros: body["spentMicros"] } : {}), ...(typeof body["agentsUse"] === "string" && AGENTS_USE_NAMES.includes(body["agentsUse"]) ? { agentsUse: body["agentsUse"] } : {}) };
}
/** A Cloud that does not serve the read (an older server, or no company backend) counts as no allowance: nothing is drawn. */
export const allowanceAbsent = (error: unknown): boolean => error instanceof ApiError && (error.status === 404 || error.status === 501);

/** Dollars as the words say them: whole dollars without cents ($50), anything else to the cent ($40.25). */
export function allowanceDollars(amountMicros: number): string {
 const cents = Math.round(amountMicros / 10_000);
 return cents % 100 === 0 ? `$${String(cents / 100)}` : `$${(cents / 100).toFixed(2)}`;
}

/** The banner's words for this reader, or undefined when there is nothing to say (no allowance, or under the warning share). `admin`: an owner or admin, who has the figures and the link. */
export function allowanceBannerWords(read: AllowanceRead, admin: boolean): { title: string; body: string; tone: "info" | "warning" | "danger" } | undefined {
 if (read.state !== "set" || !(read.warn || read.usedUp)) return undefined;
 // The agents already run on the company's own AI: nothing is paused and nothing needs connecting. Used up: one calm line saying which AI they use; only near the end: nothing.
 if (read.agentsUse !== undefined) return read.usedUp ? { tone: "info", title: "Rovara AI allowance used.", body: `Your agents now use ${read.agentsUse}.` } : undefined;
 const total = read.allowanceUsdMicros === undefined ? undefined : allowanceDollars(read.allowanceUsdMicros);
 const spent = read.spentMicros === undefined ? undefined : allowanceDollars(Math.min(read.spentMicros, read.allowanceUsdMicros ?? read.spentMicros));
 if (read.usedUp) {
  const head = admin && total !== undefined ? `Your ${total} Rovara AI allowance is used up.` : "Your company's Rovara AI allowance is used up.";
  return { tone: "danger", title: head, body: `Tasks on Rovara AI are paused with their work kept. ${admin ? "Connect your own AI key to continue." : "A company admin can connect your own AI key to continue."}` };
 }
 const head = admin && total !== undefined && spent !== undefined ? `${spent} of ${total} Rovara AI used.` : "Most of your company's Rovara AI allowance is used.";
 return { tone: "warning", title: head, body: admin ? "Connect your own AI key before it runs out." : "A company admin can connect your own AI key before it runs out." };
}

/** The setup row's words: done once the company runs on its own AI; otherwise the to-do, with what is used when the reader may see it. */
export function allowanceSetupLine(read: AllowanceRead, admin: boolean): string {
 const total = read.state === "set" && read.allowanceUsdMicros !== undefined ? allowanceDollars(read.allowanceUsdMicros) : undefined;
 const used = read.state === "set" && admin && read.spentMicros !== undefined && total !== undefined ? ` ${allowanceDollars(Math.min(read.spentMicros, read.allowanceUsdMicros!))} of ${total} used so far.` : "";
 return `To do: connect your own AI before the ${total ?? "Rovara AI allowance"} runs out.${used}`;
}
