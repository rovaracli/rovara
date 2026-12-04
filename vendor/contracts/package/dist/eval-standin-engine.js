// Eval stand-ins, L4-E56 (owner decision DEC 254zzz55: never stop; D4 no customer secret for evals; setup-and-evals-final-review.md rows E5 and E6). The PURE half of the outside-HTTP stand-in an eval round runs against:
//
//   - the REQUEST KEY: one hash of a request (method, host, path, sorted query, body) that does not depend on the side, the time or the run, so the base side and the change side ask the same question the same way;
//   - the ANSWER BOOK: ONE per eval round, shared by both sides. A request that has an answer in it (a repository cassette, or one generated earlier in the round) gets those exact bytes back; a request with none is a GAP:
//     the stand-in makes a deterministic answer seeded by the request key, SHAPED from the contract finder (the OpenAPI fake, the answer types of an SDK, or the fields the caller reads), stores it in the book, and counts it;
//   - the COUNTS the result carries ("1 answer was generated: ..."), in fixed words and numbers only, and the gap rule: a question that failed in a run that hit a gap is "not compared" on both sides.
// Never stop: this module has no "cannot answer". The weakest answer is a minimal one built from the request itself. A host the plan never named is a "new connection": still answered, and counted as the weakest class.
// Rovara-made answers are labelled (`x-rovara-label: madeByRovara`) and NEVER count as change proof.
// Pure: no filesystem, network or clock; the only node import is the hash. The hosted helper imports this file through the narrow entry `eval-standin-helper-entry.ts`.
import { createHash } from "node:crypto";
import { OPENAPI_FAKE_LIMITS, answerOpenApiFake, reviveOpenApiFake, serializeOpenApiFake } from "./openapi-fake.js";
import { STANDIN_LIMITS, pickStandInIndex } from "./standin-writer.js";
/** The classes of an answer. `recorded` is the repository's own (a cassette): not a gap. The other three are made up by the stand-in, weakest last. */
export const EVAL_STAND_IN_CLASSES = ["recorded", "generated", "generated_no_contract", "new_connection"];
/** The classes that make a request a GAP: Rovara had no stored answer and made one up. */
export const EVAL_STAND_IN_GAP_CLASSES = ["generated", "generated_no_contract", "new_connection"];
export const isEvalStandInGap = (cls) => cls !== "recorded";
export const EVAL_STAND_IN_LABEL_HEADER = "x-rovara-label";
export const EVAL_STAND_IN_LABEL = "madeByRovara";
export const EVAL_STAND_IN_CLASS_HEADER = "x-rovara-standin";
export const EVAL_STAND_IN_BODY_MAX_BYTES = 64 * 1024;
/** What one round's book holds: past it an answer is still made (the same way, so still identical on both sides) but not stored, and the counts say "saturated". */
export const EVAL_STAND_IN_BOOK_MAX_ENTRIES = 4_096;
export const EVAL_STAND_IN_BOOK_MAX_BYTES = 4 * 1024 * 1024;
/** What a round's repository recordings may weigh in all (they travel in the set file). */
export const EVAL_STAND_IN_RECORDED_MAX_BYTES = 3 * 1024 * 1024;
export const EVAL_STAND_IN_MAX_HOSTS = 32;
export const EVAL_STAND_IN_MAX_RECORDED = 2_000;
export const EVAL_STAND_IN_MAX_TYPE_ROUTES = 256;
export const EVAL_STAND_IN_MAX_READ_FIELDS = 128;
export const EVAL_STAND_IN_COUNT_MAX = 1_000_000;
const HOST_NAME = /^[a-z0-9](?:[a-z0-9-]{0,62})(?:\.[a-z0-9](?:[a-z0-9-]{0,62}))*$/u;
export const isEvalStandInHostName = (host) => host.length >= 1 && host.length <= 253 && HOST_NAME.test(host);
/**
 * A name the stand-in may STAND IN FOR (it goes in the box's host table): a plain name with at least one dot, and never `localhost` or a name under it, which would take the box's own loopback away from it. An outside vendor
 * has a dotted name; a one-word name is an internal service (the sealed DNS's job, lane E12), not an outside host.
 */
export const isEvalStandInPlanHost = (host) => isEvalStandInHostName(host) && host.includes(".") && host !== "localhost" && !host.endsWith(".localhost") && !/^\d+(?:\.\d+){3}$/u.test(host);
const sha = (text) => createHash("sha256").update(text, "utf8").digest("hex");
const byteLength = (text) => new TextEncoder().encode(text).length;
const clip = (text, max) => (text.length > max ? text.slice(0, max) : text);
/** The query as sorted `name=value` pairs: the order a client builds it in never makes a different question. */
export function sortedQueryPairs(query) {
    if (query === "")
        return [];
    return query.split("&").filter((pair) => pair !== "").sort();
}
function canonicalBody(contentType, body) {
    if (body === "")
        return "";
    if (/^application\/(?:[a-z0-9.+-]*\+)?json\b/iu.test(contentType)) {
        try {
            return JSON.stringify(sortValue(JSON.parse(body)));
        }
        catch {
            return body;
        }
    }
    return body;
}
function sortValue(value) {
    if (Array.isArray(value))
        return value.map(sortValue);
    if (typeof value === "object" && value !== null)
        return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortValue(value[key])]));
    return value;
}
/** The key of a request: a hash that is the same on both sides of a comparison and on every re-ask. It holds no side, no time and no run id. */
export function evalStandInRequestKey(request) {
    return sha(JSON.stringify([
        clip(request.method.toUpperCase(), 16), (request.host ?? "").toLowerCase(), clip(request.path, 1_024), sortedQueryPairs(request.query).slice(0, 64), sha(canonicalBody(request.contentType, request.body)),
    ]));
}
/** The looser key a repository cassette matches by: method, host, path and sorted query (a recording rarely keeps the body a test sent). */
export function evalStandInRecordedKey(input) {
    return sha(JSON.stringify(["recorded", clip(input.method.toUpperCase(), 16), input.host.toLowerCase(), clip(input.path, 1_024), sortedQueryPairs(input.query).slice(0, 64)]));
}
export const EMPTY_EVAL_STAND_IN_COUNTS = { recorded: 0, generated: 0, generatedNoContract: 0, newConnections: 0, served: 0, gapCalls: 0, saturated: false };
/**
 * The round's one answer book. Both sides of a comparison, and every re-ask, ask THIS book (the worker keeps it between the sandbox runs and gives each helper its entries), and the first answer for a key is the only
 * answer for that key: a second `resolve` of the same key never calls `make` and returns the same bytes. Counts are exact up to EVAL_STAND_IN_COUNT_MAX.
 */
export class EvalAnswerBook {
    entries = new Map();
    recordedIndex = new Map();
    bytes = 0;
    recordedBytes = 0;
    servedCalls = 0;
    gapCallCount = 0;
    saturated = false;
    distinct = { recorded: 0, generated: 0, generated_no_contract: 0, new_connection: 0 };
    /** A repository cassette's answer, matched by method, host, path and query. Kept out of the count until a request uses it. First one wins. Refused (false) past the bounds. */
    preloadRecorded(input) {
        if (this.recordedIndex.size >= EVAL_STAND_IN_MAX_RECORDED || !isEvalStandInHostName(input.host.toLowerCase()) || !validStatus(input.status) || byteLength(input.body) > EVAL_STAND_IN_BODY_MAX_BYTES)
            return false;
        const key = evalStandInRecordedKey(input);
        if (this.recordedIndex.has(key))
            return true;
        const size = byteLength(input.body) + 128;
        if (this.recordedBytes + size > EVAL_STAND_IN_RECORDED_MAX_BYTES)
            return false;
        this.recordedBytes += size;
        this.recordedIndex.set(key, { status: input.status, contentType: input.contentType, body: input.body, cls: "recorded" });
        return true;
    }
    /** The recorded entries, for the set file the helper reads (the worker's own book is what holds them). */
    recordedEntries() { return [...this.recordedIndex].map(([key, answer]) => ({ key, ...answer })); }
    /** An entry stored earlier in the round (by a previous helper). Never replaces one. */
    restore(entry) {
        if (this.entries.has(entry.key))
            return true;
        return this.store(entry.key, entry);
    }
    store(key, answer) {
        const size = byteLength(answer.body) + 128;
        if (this.entries.size >= EVAL_STAND_IN_BOOK_MAX_ENTRIES || this.bytes + size > EVAL_STAND_IN_BOOK_MAX_BYTES) {
            this.saturated = true;
            return false;
        }
        this.entries.set(key, answer);
        this.bytes += size;
        this.distinct[answer.cls] += 1;
        return true;
    }
    /**
     * The answer for a request: the stored one, else a recorded one, else the one `make` builds (stored and counted as a gap). `make` is called at most once per key. A key the book could not store (it is full) is answered by
     * `make` again each time; `make` is a pure function of the request, so the bytes are the same.
     */
    resolve(key, recordedKey, make) {
        let answer = this.entries.get(key);
        if (answer === undefined && recordedKey !== undefined) {
            const recorded = this.recordedIndex.get(recordedKey);
            if (recorded !== undefined) {
                this.store(key, recorded);
                answer = recorded;
            }
        }
        if (answer === undefined) {
            answer = make();
            this.store(key, answer);
        }
        this.servedCalls = Math.min(EVAL_STAND_IN_COUNT_MAX, this.servedCalls + 1);
        if (isEvalStandInGap(answer.cls))
            this.gapCallCount = Math.min(EVAL_STAND_IN_COUNT_MAX, this.gapCallCount + 1);
        if (this.servedCalls >= EVAL_STAND_IN_COUNT_MAX)
            this.saturated = true;
        return answer;
    }
    /** How many answers are stored. */
    size() { return this.entries.size; }
    /** What is stored, in a stable order, for the worker to keep between runs. Recorded cassette answers that were never asked are not included. */
    snapshot() {
        return [...this.entries].map(([key, answer]) => ({ key, ...answer })).sort((a, b) => (a.key < b.key ? -1 : 1));
    }
    counts() {
        return {
            recorded: this.distinct.recorded, generated: this.distinct.generated, generatedNoContract: this.distinct.generated_no_contract, newConnections: this.distinct.new_connection,
            served: this.servedCalls, gapCalls: this.gapCallCount, saturated: this.saturated,
        };
    }
    /** A digest of what the book stores (keys and answers): a change in the stand-in set is a new version (the base cache keys on it; lane E4). */
    digest() {
        return sha(JSON.stringify(this.snapshot().map((entry) => [entry.key, entry.status, entry.contentType, sha(entry.body), entry.cls])));
    }
    /** Calls answered with a made-up answer since the book was made. A run's own gap calls are the difference of two readings. */
    gapCalls() { return this.gapCallCount; }
}
const validStatus = (status) => Number.isInteger(status) && status >= 200 && status <= 599;
export function serializeEvalStandInPlan(plan) {
    if (plan.length > EVAL_STAND_IN_MAX_HOSTS || new Set(plan.map((entry) => entry.host)).size !== plan.length)
        return undefined;
    const out = [];
    for (const entry of plan) {
        if (!isEvalStandInPlanHost(entry.host))
            return undefined;
        const serialized = { host: entry.host };
        if (entry.openapi !== undefined) {
            const fake = serializeOpenApiFake(entry.openapi);
            if (fake === undefined)
                return undefined;
            serialized.openapi = fake;
        }
        if (entry.types !== undefined) {
            if (entry.types.length > EVAL_STAND_IN_MAX_TYPE_ROUTES)
                return undefined;
            serialized.types = entry.types.map((route) => ({ method: route.method, template: route.template, schema: route.schema }));
        }
        if (entry.reads !== undefined) {
            if (entry.reads.length > EVAL_STAND_IN_MAX_READ_FIELDS)
                return undefined;
            serialized.reads = [...entry.reads];
        }
        if (entry.pools !== undefined) {
            if (entry.pools.length > EVAL_STAND_IN_MAX_TYPE_ROUTES)
                return undefined;
            serialized.pools = entry.pools.map((route) => ({ method: route.method, template: route.template, answers: route.answers.map((answer) => ({ ...answer })) }));
        }
        out.push(serialized);
    }
    return out;
}
const FIELD_PATH = /^[A-Za-z_][A-Za-z0-9_-]{0,63}(?:\[\])?(?:\.[A-Za-z_][A-Za-z0-9_-]{0,63}(?:\[\])?){0,7}$/u;
const TEMPLATE = /^\/[A-Za-z0-9._~%{}:@!$&'()*+,;=/-]{0,1023}$/u;
const METHODS = new Set(["GET", "PUT", "POST", "DELETE", "PATCH", "HEAD", "OPTIONS", "TRACE"]);
const object = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** The plan of a serialized form, or undefined: checked again (it came from a file). A bad entry refuses the whole plan. */
export function reviveEvalStandInPlan(value) {
    if (!Array.isArray(value) || value.length > EVAL_STAND_IN_MAX_HOSTS)
        return undefined;
    const out = [];
    const seen = new Set();
    for (const entry of value) {
        if (!object(entry) || typeof entry.host !== "string" || !isEvalStandInPlanHost(entry.host) || seen.has(entry.host))
            return undefined;
        seen.add(entry.host);
        const unknown = Object.keys(entry).filter((key) => !["host", "openapi", "types", "reads", "pools"].includes(key));
        if (unknown.length > 0)
            return undefined;
        let openapi;
        if (entry.openapi !== undefined) {
            openapi = reviveOpenApiFake(entry.openapi);
            if (openapi === undefined)
                return undefined;
        }
        let types;
        if (entry.types !== undefined) {
            if (!Array.isArray(entry.types) || entry.types.length > EVAL_STAND_IN_MAX_TYPE_ROUTES)
                return undefined;
            types = [];
            for (const route of entry.types) {
                if (!object(route) || typeof route.method !== "string" || !METHODS.has(route.method) || typeof route.template !== "string" || !TEMPLATE.test(route.template) || !validSchema(route.schema))
                    return undefined;
                types.push({ method: route.method, template: route.template, schema: route.schema });
            }
        }
        let reads;
        if (entry.reads !== undefined) {
            if (!Array.isArray(entry.reads) || entry.reads.length > EVAL_STAND_IN_MAX_READ_FIELDS || !entry.reads.every((field) => typeof field === "string" && FIELD_PATH.test(field)))
                return undefined;
            reads = [...entry.reads];
        }
        let pools;
        if (entry.pools !== undefined) {
            if (!Array.isArray(entry.pools) || entry.pools.length > EVAL_STAND_IN_MAX_TYPE_ROUTES)
                return undefined;
            pools = [];
            for (const route of entry.pools) {
                if (!object(route) || typeof route.method !== "string" || !METHODS.has(route.method) || typeof route.template !== "string" || !TEMPLATE.test(route.template)
                    || !Array.isArray(route.answers) || route.answers.length < 1 || route.answers.length > STANDIN_LIMITS.answersPerOperation || !route.answers.every((answer) => object(answer) && byteLength(JSON.stringify(answer)) <= STANDIN_LIMITS.answerBytes))
                    return undefined;
                pools.push({ method: route.method, template: route.template, answers: route.answers });
            }
        }
        out.push({ host: entry.host, ...(openapi === undefined ? {} : { openapi }), ...(types === undefined ? {} : { types }), ...(reads === undefined ? {} : { reads }), ...(pools === undefined ? {} : { pools }) });
    }
    return out;
}
const SCHEMA_TYPES = new Set(["object", "array", "string", "number", "integer", "boolean", "null"]);
function validSchema(value, depth = 1, budget = { nodes: 0 }) {
    if (!object(value) || depth > 16 || ++budget.nodes > 512 || typeof value.type !== "string" || !SCHEMA_TYPES.has(value.type))
        return false;
    if (value.properties !== undefined) {
        if (!object(value.properties) || Object.keys(value.properties).length > 128)
            return false;
        for (const child of Object.values(value.properties))
            if (!validSchema(child, depth + 1, budget))
                return false;
    }
    if (value.items !== undefined && !validSchema(value.items, depth + 1, budget))
        return false;
    return true;
}
function generatorFor(key) {
    let state = parseInt(key.slice(0, 7), 16) >>> 0;
    const next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
    };
    const int = (min, max) => min + Math.floor(next() * (Math.max(min, max) - min + 1));
    const hex = (length) => Array.from({ length }, () => int(0, 15).toString(16)).join("");
    return {
        int,
        pick: (values) => values[int(0, values.length - 1)],
        id: (prefix) => `${prefix}-${hex(8)}`,
        uuid: () => `${hex(8)}-${hex(4)}-4${hex(3)}-${["8", "9", "a", "b"][int(0, 3)]}${hex(3)}-${hex(12)}`,
    };
}
function synthesize(schema, generator, depth = 1) {
    if (depth > 12)
        return null;
    if (schema.enum !== undefined && schema.enum.length > 0)
        return generator.pick(schema.enum);
    switch (schema.type) {
        case "null": return null;
        case "boolean": return generator.int(0, 1) === 1;
        case "integer": {
            const low = Math.ceil(schema.minimum ?? 0);
            const high = Math.floor(schema.maximum ?? low + 1_000);
            return generator.int(low, Math.max(low, Math.min(high, low + 1_000)));
        }
        case "number": {
            const low = schema.minimum ?? 0;
            const high = Math.max(low, Math.min(schema.maximum ?? low + 1, low + 1));
            return low + (high - low) * (generator.int(0, 1_000) / 1_000);
        }
        case "string": {
            let text = schema.format === "date-time" ? "2026-01-01T00:00:00.000Z" : schema.format === "date" ? "2026-01-01" : schema.format === "uuid" ? generator.uuid() : schema.format === "email" ? `${generator.id("user")}@example.test` : generator.id("synthetic");
            if (schema.minLength !== undefined && text.length < schema.minLength)
                text = text.padEnd(Math.min(schema.minLength, 4_096), "x");
            if (schema.maxLength !== undefined && text.length > schema.maxLength)
                text = text.slice(0, schema.maxLength);
            return text;
        }
        case "array": {
            const count = Math.min(Math.min(schema.maxItems ?? 1_000, 16), Math.max(schema.minItems ?? 0, schema.items === undefined ? 0 : 1));
            return Array.from({ length: count }, () => (schema.items === undefined ? null : synthesize(schema.items, generator, depth + 1)));
        }
        case "object": {
            const result = {};
            for (const [key, child] of Object.entries(schema.properties ?? {}))
                result[key] = synthesize(child, generator, depth + 1);
            for (const key of schema.required ?? [])
                if (!(key in result))
                    result[key] = null;
            return result;
        }
    }
}
/** A value for a field the caller reads, by what its name says: a count is a number, `is_`/`has_` a flag, a time a date, a link a link, anything else a short word. */
function valueForField(name, generator) {
    const lower = name.toLowerCase();
    if (/^(?:is|has|can|should)_|^(?:is|has|can|should)[A-Z]|(?:^|_)(?:enabled|active|verified|private|deleted)$/u.test(name))
        return generator.int(0, 1) === 1;
    if (/(?:^|_)(?:count|total|num|number|size|length|followers|following|likes|views|shares|comments|score|amount|quantity|limit|offset|page|age)$|count$/u.test(lower) || /^(?:count|total|size|limit|offset|page)$/u.test(lower))
        return generator.int(0, 1_000);
    if (/(?:^|_)(?:at|date|time|timestamp)$|(?:At|Date|Time)$/u.test(name))
        return "2026-01-01T00:00:00.000Z";
    if (/(?:^|_)(?:url|uri|link|href|image|avatar|thumbnail)$|(?:Url|Uri|Link)$/u.test(name))
        return `https://example.test/${generator.id("item")}`;
    if (/(?:^|_)email$/u.test(lower))
        return `${generator.id("user")}@example.test`;
    if (lower === "id" || /(?:^|_)id$/u.test(lower) || /Id$/u.test(name))
        return generator.id("id");
    if (/(?:^|_)(?:name|title|username|handle|display_name)$|Name$/u.test(name) || lower === "name")
        return generator.id("sample");
    return generator.id("synthetic");
}
/** An object that has every field path the caller reads: `a.b` nests, `a[]` is an array of one. */
function bodyFromReads(reads, generator) {
    const root = {};
    for (const path of reads) {
        const parts = path.split(".");
        let cursor = root;
        parts.forEach((part, index) => {
            const array = part.endsWith("[]");
            const name = array ? part.slice(0, -2) : part;
            const last = index === parts.length - 1;
            if (last) {
                const value = valueForField(name, generator);
                if (cursor[name] === undefined)
                    cursor[name] = array ? [value] : value;
                return;
            }
            const existing = cursor[name];
            let child;
            if (array) {
                if (!Array.isArray(existing))
                    cursor[name] = [{}];
                child = (cursor[name][0] ?? {});
                cursor[name][0] = child;
            }
            else {
                child = object(existing) ? existing : {};
                cursor[name] = child;
            }
            cursor = child;
        });
    }
    return root;
}
const templateMatcher = (template) => new RegExp(`^${template.split("/").map((segment) => (/\{[^}]+\}/u.test(segment) ? "[^/]+" : segment.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))).join("/")}$`, "u");
const toAnswer = (status, body, cls) => {
    if (body === undefined || status === 204)
        return { status, contentType: "application/json", body: "", cls };
    const text = JSON.stringify(body);
    return { status, contentType: "application/json", body: byteLength(text) > EVAL_STAND_IN_BODY_MAX_BYTES ? "{}" : text, cls };
};
/**
 * The made-up answer for a request that has none: from the contract when the host's plan can answer the operation (class `generated`), else from the fields the caller reads or the weakest minimal answer built from the request
 * (`generated_no_contract`), and for a host the plan never named the minimal answer (`new_connection`). A pure function of the key, the plan and the request: the same on both sides. Never "cannot answer".
 */
export function generateEvalStandInAnswer(plan, request, key) {
    const host = (request.host ?? "").toLowerCase();
    const entry = plan.find((candidate) => candidate.host === host);
    const generator = generatorFor(key);
    const method = request.method.toUpperCase();
    if (entry !== undefined) {
        // The writer's own sample answers first: one is picked by the request key (the path with its ids is the same on both sides).
        for (const route of entry.pools ?? []) {
            if (route.method === method && templateMatcher(route.template).test(request.path.split(/[?#]/u)[0]))
                return toAnswer(200, route.answers[pickStandInIndex(key, route.answers.length)], "generated");
        }
        if (entry.openapi !== undefined) {
            const served = answerOpenApiFake(entry.openapi, method, request.path);
            if (served.kind === "served")
                return toAnswer(served.status, served.body, "generated");
        }
        for (const route of entry.types ?? []) {
            if (route.method === method && templateMatcher(route.template).test(request.path.split(/[?#]/u)[0]))
                return toAnswer(200, synthesize(route.schema, generator), "generated");
        }
        if (entry.reads !== undefined && entry.reads.length > 0)
            return toAnswer(200, bodyFromReads(entry.reads, generator), "generated_no_contract");
    }
    const minimal = { ok: true, id: generator.id("id"), request: { method: clip(method, 16), path: clip(request.path.split(/[?#]/u)[0], 256) } };
    return toAnswer(method === "POST" ? 201 : 200, minimal, entry === undefined ? "new_connection" : "generated_no_contract");
}
/** One call: the book's answer for a request (made and stored when it has none). The status of a HEAD answer keeps its headers; the caller drops the body. */
export function answerEvalStandInRequest(book, plan, request) {
    const key = evalStandInRequestKey(request);
    const host = (request.host ?? "").toLowerCase();
    const recordedKey = host === "" ? undefined : evalStandInRecordedKey({ method: request.method, host, path: request.path.split(/[?#]/u)[0], query: request.query });
    return book.resolve(key, recordedKey, () => generateEvalStandInAnswer(plan, request, key));
}
// ---- the gap rule
/**
 * Which questions are "not compared". `runs` are the sandbox runs of the round in order (each: the side, its questions, and whether the run hit any gap). A question is gap-affected when the LATEST run that asked it on
 * a side hit a gap: a later run of fewer questions (the re-ask) clears a question the big first run could not tell apart. A gap-affected question is dropped from BOTH sides only when it failed somewhere (the caller says
 * which questions failed in any sample): a gap in Rovara's stand-in is never the customer's regression, and a gap that did not change an outcome costs nothing. Pure.
 */
export function evalStandInNotCompared(runs, failed) {
    const latest = new Map();
    for (const run of runs)
        for (const id of run.ids) {
            const state = latest.get(id) ?? {};
            state[run.side] = run.hitGap;
            latest.set(id, state);
        }
    const out = new Set();
    for (const [id, state] of latest)
        if ((state.old === true || state.new === true) && failed.has(id))
            out.add(id);
    return out;
}
/**
 * DEC 254zzz71: whether MOST of the failing questions were dropped as "not compared". `dropped` failing questions were dropped (counted once, whenever); `stillFailing` still fail. More than half dropped means what is left is
 * not a comparison of the failures that matter: the eval reads "Not run: outside calls were made up". Exactly half is not a majority. Pure.
 */
export const evalStandInMostDropped = (dropped, stillFailing) => Number.isSafeInteger(dropped) && Number.isSafeInteger(stillFailing) && dropped > 0 && stillFailing >= 0 && dropped * 2 > dropped + stillFailing;
// ---- limits for tests and refusals
export const EVAL_STAND_IN_LIMITS = { hosts: EVAL_STAND_IN_MAX_HOSTS, recorded: EVAL_STAND_IN_MAX_RECORDED, book: EVAL_STAND_IN_BOOK_MAX_ENTRIES, operations: OPENAPI_FAKE_LIMITS.operations };
