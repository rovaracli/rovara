// ONE-PLAN 1210, M10 (PLAN.md section 6.6 and 14.1): the app loop's TRACES. Browser evidence used to keep a picture and a console error COUNT per page. A trace keeps what the page printed (console errors and
// warnings) and what the app's own origin refused or dropped (a response with status 400 or more, and a request that failed), during the before and the after visit, so a planted console error or a broken
// request is seen, not just counted.
//
// What is kept is small and safe by construction: only the app's own origin is looked at (every other origin is blocked by the driver, so its failures are Rovara's, not the change's); a console line is
// shortened, stripped of control characters, of the query strings of the addresses in it, and run through the redactor; a request is its method, its PATH (never the query, and id-like path pieces become `:id`)
// and its status. Equal entries are counted once. At most `BROWSER_TRACE_LIMITS` entries of each kind are kept; the totals are never capped by that.
// Evidence only, like the pictures: a trace never counts toward the change proof. Browser-safe and pure: nothing here imports a Node module.
import { z } from "zod";
import { redactText } from "./redaction.js";
export const BROWSER_TRACE_LIMITS = Object.freeze({ consoleLines: 8, requests: 8, text: 160, path: 120, count: 1_000_000 });
export const BROWSER_TRACE_LEVELS = ["error", "warning"];
/** The unit of the failed request count a browser-evidence page carries in the check's `measures` (base: before, head: after), beside the console error count. */
export const BROWSER_EVIDENCE_FAILED_REQUESTS_UNIT = "failed requests";
const CONTROL = /[\p{Cc}\p{Cf}]/gu;
const QUERY_IN_URL = /(https?:\/\/[^\s?#"'`)<>]+)[?#][^\s"'`)<>]*/gu;
const ID_SEGMENT = /^(?:\d{3,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{16,}|[A-Za-z0-9_-]{24,})$/u;
/** The path of an address in a console line, after its origin (the query is already gone). */
const URL_PATH = /(https?:\/\/[^\s/?#"'`)<>]+)(\/[^\s"'`)<>]*)/gu;
const PATH_PARAMETERS = /;.*$/u;
/** A path piece that names a one-time link (`/reset/<tok>`, `/verify-email/<tok>`, `/invitations/<tok>`, `/magic-link/<tok>`, `/confirm/<tok>`, `/token/<tok>`): the piece after it is a secret, however short. */
const SENSITIVE_PREFIX = /^(?:reset|verif|invit|magic|token|confirm)/iu;
/** What may follow a sensitive piece as a plain page or action name; anything else after one is taken as the token. */
const PLAIN_AFTER_SENSITIVE = new Set(["password", "email", "phone", "account", "accept", "decline", "resend", "request", "refresh", "sms", "link", "success", "done", "complete", "completed", "sent", "new", "expired", "invalid", "login", "signup", "code"]);
const TOKEN_CHARS = /^[A-Za-z0-9_-]{16,}$/u;
const HIGH_ENTROPY_BITS = 3;
/** Bits per character of the piece (Shannon). */
function entropyOf(piece) {
    const counts = new Map();
    for (const char of piece)
        counts.set(char, (counts.get(char) ?? 0) + 1);
    let bits = 0;
    for (const count of counts.values())
        bits -= (count / piece.length) * Math.log2(count / piece.length);
    return bits;
}
/** A piece of 16 characters or more that reads as random, not as a name: it holds a digit or both cases, and its characters are spread. (Pieces of 24 or more, and long digits, hex and uuids, are caught by `ID_SEGMENT` already.) */
const looksHighEntropy = (piece) => TOKEN_CHARS.test(piece) && (/\d/u.test(piece) || (/[a-z]/u.test(piece) && /[A-Z]/u.test(piece))) && entropyOf(piece) >= HIGH_ENTROPY_BITS;
/** The pieces of a path with every secret-looking one replaced by `:id`: an id-like piece, a long high-entropy piece, and the piece after a one-time-link word (reset, verify, invite, magic, token, confirm). */
function maskedPieces(pieces) {
    return pieces.map((piece, index) => {
        if (piece === "")
            return piece;
        if (ID_SEGMENT.test(piece) || looksHighEntropy(piece))
            return ":id";
        if (PLAIN_AFTER_SENSITIVE.has(piece.toLowerCase()))
            return piece;
        // The piece before it, skipping plain words (`/verify/email/<tok>`), names a one-time link.
        let back = index - 1;
        while (back > 0 && PLAIN_AFTER_SENSITIVE.has((pieces[back] ?? "").toLowerCase()))
            back -= 1;
        const before = pieces[back];
        return back >= 0 && before !== undefined && SENSITIVE_PREFIX.test(before) ? ":id" : piece;
    });
}
/** An email address: the redactor does not know addresses of people, and a path or a message of the app can carry one. */
const EMAIL = /[^\s/@"'`<>()]+@[^\s/@"'`<>()]+\.[^\s/@"'`<>()]+/gu;
const METHOD = /^[A-Z]{3,10}$/u;
/** Console text made fit to keep: one line, no control or format character, no query string or fragment in an address, redacted, cut. Never throws. */
export function safeTraceText(text, max = BROWSER_TRACE_LIMITS.text) {
    if (typeof text !== "string")
        return "";
    const flat = text.replace(CONTROL, " ").replace(/\s+/gu, " ").trim().replace(QUERY_IN_URL, "$1").replace(URL_PATH, (_match, origin, path) => `${origin}${maskedPieces(path.split("/")).join("/")}`);
    const redacted = redactText(flat).replace(EMAIL, "[email]");
    const chars = [...redacted];
    return chars.length <= max ? redacted : `${chars.slice(0, Math.max(0, max - 1)).join("")}…`;
}
/** The path of an address on the app's origin, without its query or fragment; id-like pieces (long digits, uuids, long hex or token-like names) become `:id`. A value that is no address reads as "/". */
export function safeTracePath(address) {
    let pathname = "/";
    if (typeof address === "string") {
        try {
            pathname = new URL(address, "http://app.invalid").pathname;
        }
        catch {
            pathname = "/";
        }
    }
    // A path parameter (`;jsessionid=...`) is a session or a tracker, never a page: dropped from every piece. Then a piece becomes `:id` when it is id-like, when it is 16 characters or more and looks random, or when it follows a
    // one-time-link word (`/reset/<tok>`, however short the token). The whole path then goes through the redactor, which catches a token of a known vendor shape (a JWT: its dots stop the piece rules; a key with a prefix), and an
    // email address is replaced. A short token that follows no such word and has no known shape is NOT recognised: the path keeps it.
    const pieces = pathname.split("/").map((piece) => piece.replace(CONTROL, "").replace(PATH_PARAMETERS, ""));
    const cleaned = redactText(maskedPieces(pieces).join("/")).replace(EMAIL, ":email");
    const chars = [...(cleaned === "" ? "/" : cleaned)];
    return chars.length <= BROWSER_TRACE_LIMITS.path ? chars.join("") : `${chars.slice(0, BROWSER_TRACE_LIMITS.path - 1).join("")}…`;
}
/** A request with a status the trace keeps: 400 and above, or 0 for a request that failed with no answer. */
export const isFailedStatus = (status) => Number.isInteger(status) && (status === 0 || (status >= 400 && status <= 599));
const Count = z.number().int().min(1).max(BROWSER_TRACE_LIMITS.count);
const Total = z.number().int().min(0).max(BROWSER_TRACE_LIMITS.count);
const ConsoleEntrySchema = z.object({ level: z.enum(BROWSER_TRACE_LEVELS), text: z.string().max(2_000).transform((text) => safeTraceText(text)), count: Count }).strict();
const RequestEntrySchema = z.object({
    method: z.string().regex(METHOD), path: z.string().max(2_000).transform((path) => safeTracePath(path)),
    status: z.number().int().refine(isFailedStatus, "a failed status"), count: Count,
}).strict();
/** The trace as the wire, the store and the pack carry it. Strict about shape and bounds; the text and the path are made safe again on every read (a producer that forgot cannot put a query string in the pack). */
export const BrowserTraceSchema = z.object({
    consoleLines: z.array(ConsoleEntrySchema).max(BROWSER_TRACE_LIMITS.consoleLines),
    requests: z.array(RequestEntrySchema).max(BROWSER_TRACE_LIMITS.requests),
    consoleErrors: Total, consoleWarnings: Total, failedRequests: Total, truncated: z.boolean(),
}).strict().superRefine((trace, context) => {
    const listedErrors = trace.consoleLines.filter((entry) => entry.level === "error").reduce((sum, entry) => sum + entry.count, 0);
    const listedFailures = trace.requests.reduce((sum, entry) => sum + entry.count, 0);
    if (listedErrors > trace.consoleErrors)
        context.addIssue({ code: "custom", path: ["consoleErrors"], message: "the total is at least the errors listed" });
    if (listedFailures > trace.failedRequests)
        context.addIssue({ code: "custom", path: ["failedRequests"], message: "the total is at least the requests listed" });
});
export const BrowserTracePairSchema = z.object({ before: BrowserTraceSchema, after: BrowserTraceSchema }).strict();
export const EMPTY_BROWSER_TRACE = Object.freeze({ consoleLines: [], requests: [], consoleErrors: 0, consoleWarnings: 0, failedRequests: 0, truncated: false });
export function createBrowserTraceRecorder() {
    const consoleRows = new Map();
    const requestRows = new Map();
    const totals = { errors: 0, warnings: 0, failed: 0 };
    let truncated = false;
    let stopped = false;
    const room = (rows, key, limit) => rows.has(key) || rows.size < limit;
    return {
        consoleMessage(level, text) {
            if (stopped || (level !== "error" && level !== "warning"))
                return;
            if (level === "error")
                totals.errors = Math.min(BROWSER_TRACE_LIMITS.count, totals.errors + 1);
            else
                totals.warnings = Math.min(BROWSER_TRACE_LIMITS.count, totals.warnings + 1);
            const clean = safeTraceText(text);
            const key = `${level}\u0000${clean}`;
            if (!room(consoleRows, key, BROWSER_TRACE_LIMITS.consoleLines)) {
                truncated = true;
                return;
            }
            const row = consoleRows.get(key) ?? { level, text: clean, count: 0 };
            row.count = Math.min(BROWSER_TRACE_LIMITS.count, row.count + 1);
            consoleRows.set(key, row);
        },
        request(method, address, status) {
            if (stopped || !isFailedStatus(status))
                return;
            totals.failed = Math.min(BROWSER_TRACE_LIMITS.count, totals.failed + 1);
            const verb = METHOD.test(method) ? method : "GET";
            const path = safeTracePath(address);
            const key = `${verb} ${path} ${String(status)}`;
            if (!room(requestRows, key, BROWSER_TRACE_LIMITS.requests)) {
                truncated = true;
                return;
            }
            const row = requestRows.get(key) ?? { method: verb, path, status, count: 0 };
            row.count = Math.min(BROWSER_TRACE_LIMITS.count, row.count + 1);
            requestRows.set(key, row);
        },
        stop() { stopped = true; },
        trace() {
            return { consoleLines: [...consoleRows.values()].map((row) => ({ ...row })), requests: [...requestRows.values()].map((row) => ({ ...row })), consoleErrors: totals.errors, consoleWarnings: totals.warnings, failedRequests: totals.failed, truncated };
        },
    };
}
export function browserTraceFindings(before, after) {
    const seenConsole = new Set(before.consoleLines.map((row) => `${row.level}\u0000${row.text}`));
    const seenRequests = new Set(before.requests.map((row) => `${row.method} ${row.path} ${String(row.status)}`));
    const newConsole = after.consoleLines.filter((row) => !seenConsole.has(`${row.level}\u0000${row.text}`));
    const newRequests = after.requests.filter((row) => !seenRequests.has(`${row.method} ${row.path} ${String(row.status)}`));
    const sum = (rows) => rows.reduce((total, row) => total + row.count, 0);
    return { newConsole, newRequests, newConsoleErrors: sum(newConsole.filter((row) => row.level === "error")), newFailedRequests: sum(newRequests) };
}
/** The new findings of a page in words and numbers only (never the page's own text): "1 new console error, 2 new failed requests", or undefined when there is nothing new. */
export function browserTraceWords(findings) {
    const parts = [
        ...(findings.newConsoleErrors > 0 ? [`${String(findings.newConsoleErrors)} new console error${findings.newConsoleErrors === 1 ? "" : "s"}`] : []),
        ...(findings.newFailedRequests > 0 ? [`${String(findings.newFailedRequests)} new failed request${findings.newFailedRequests === 1 ? "" : "s"}`] : []),
    ];
    return parts.length === 0 ? undefined : parts.join(", ");
}
// ---- small field helpers: the readers and writers of the traces stay out of the functions that carry them (the complexity ratchet counts every branch there)
/** `{ trace }` when there is one, else nothing: for spreading into an object that carries a trace only when the page has one. */
export function traceField(trace) {
    return trace === undefined ? {} : { trace };
}
/** `{ traces }` when the list is not empty, else nothing. */
export function tracesField(traces) {
    return traces.length === 0 ? {} : { traces: [...traces] };
}
/** The pair a v2 pack holds for one page (`traces[].id` is the route), read through the strict schema; a pair that does not read is left out, never a reason to drop the page. */
export function readHeldTrace(traces, id) {
    const held = traces?.find((entry) => entry.id === id);
    const read = BrowserTracePairSchema.safeParse({ before: held?.before, after: held?.after });
    return read.success ? read.data : undefined;
}
/** The console error counts of a page's trace (the pack stores the trace, so the counts come back from it); a page with no trace has none. */
export const traceErrorCounts = (trace) => ({ before: trace?.before.consoleErrors ?? 0, after: trace?.after.consoleErrors ?? 0 });
/** The panel's rows: each page that has a trace, with the new findings in words. */
export function tracePanelRows(routes) {
    return routes.flatMap((row) => {
        if (row.trace === undefined)
            return [];
        const words = browserTraceWords(browserTraceFindings(row.trace.before, row.trace.after));
        return [{ route: row.route, before: row.trace.before, after: row.trace.after, ...(words === undefined ? {} : { words }) }];
    });
}
