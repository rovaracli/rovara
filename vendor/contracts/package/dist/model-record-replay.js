// TE-F8 (release 0.5.19, additive, no callers): record the first real answer per changed prompt, replay it in later rounds.
//
// `createRecordReplay(options)` is what F1-c's bridge (or F2-B's `ModelBackend.serve` for the modes `record` and `replay`) calls for a model request. ONE wiring step from real: the bridge hands in the adapter it has as `egress`
// (the laptop adapter, or Cloud's), and nothing else changes. No real call is made here: every forwarded call goes through F1-a's port, `ModelEgress.forward(scope, frame)`, and every adapter keeps its own caps and keys.
//
// `serve(frame)` answers one of:
//   { kind: "stream", via: "forwarded" | "replayed", events }  head, chunks, settle (consume it, or stop it: a forwarded answer is stored only when its settle arrives)
//   { kind: "scripted" }                                        the call matches no changed prompt (or has no key): the caller answers from its own scripted replies; NO real call
//   { kind: "not_run", sentence }                               the fixed words for why: no recording (replay-only), budget reached, recording limit, unreadable report, unreadable scope or store
//
// Rules: a forwarded call is ONE attempt; a settle class `rate_limit`, `quota`, `overloaded`, `key_refused` or `cap` (and a provider error, a refusal, a withheld or oversize answer) is NOT stored and reads "not run" or "not
// recorded"; a settle with `overrun: true` stops every later real call in this task (DECISIONS 165/165a: over by at most one call); at most `maxRecordings` (default 20) real calls per task. Nothing is logged here, and no error
// carries a provider's text. A stored recording holds no request header, no request body (its key hash only) and no provider account header; it is labelled "Recorded on <date>", never "Real".
import { NOT_RUN_CLASSES, NOT_RUN_SENTENCES, capSentence } from "./model-egress/classify.js";
import { WITHHELD_ECHO_SENTENCE, WITHHELD_SCRUB_SENTENCE } from "./model-egress/sanitize.js";
import { modelRecordKeyOfView, readModelRequest } from "./model-record-key.js";
import { RECORDING_NOT_RECORDED_FAILED, RECORDING_NOT_RECORDED_INCOMPLETE, RECORDING_NOT_RECORDED_NO_CALL, RECORDING_NOT_RECORDED_TOO_LARGE, RECORDING_NOT_RECORDED_UNSAVED, RECORDING_NOT_RECORDED_WITHHELD, RECORDING_NOT_RUN_MISS, RECORDING_NOT_RUN_SCOPE, RECORDING_NOT_RUN_ENDED, RECORDING_NOT_RUN_STORE, decideRecording, matchChangedItems, recordingLimitSentence, } from "./model-record-policy.js";
import { RECORDING_ANSWER_BYTES_MAX, RECORDING_TASK_RECORDINGS_DEFAULT, RECORDING_TTL_MS_DEFAULT, RECORDING_TTL_MS_MAX, checkRecordingScope, isoDateOf, recordedLabel, } from "./model-recording-store.js";
export const RECORDING_ITEM_OUTCOMES = ["recorded", "replayed", "not_recorded", "not_run"];
const WITHHELD_BYTES_MAX = 4096;
/** The only response headers a recording keeps: how to read the body, and how long it may be cached. Every other header (request ids, rate limits, account headers, anything a provider can put a key in) is left out. */
export const RECORDED_HEADER_NAMES = ["content-type", "cache-control"];
const SAFE_HEADER_VALUE = /^[\x20-\x7e]{1,200}$/u;
/** The headers a recording keeps, lower-cased, each once, from a head's headers or from an older entry. */
export function recordedHeaders(headers) {
    const kept = new Map();
    for (const [name, value] of headers) {
        const lower = name.toLowerCase();
        if (RECORDED_HEADER_NAMES.includes(lower) && !kept.has(lower) && SAFE_HEADER_VALUE.test(value))
            kept.set(lower, value);
    }
    return [...kept.entries()];
}
const rec = (value) => (typeof value === "object" && value !== null && !Array.isArray(value) ? value : undefined);
const nonEmptyString = (value) => typeof value === "string" && value !== "";
/**
 * Whether a recorded answer is the WHOLE answer. A body that is not a stream must be one JSON document. A stream must show its family's own end: OpenAI-compatible `[DONE]` or a `finish_reason` (or a Responses
 * `response.completed`), Anthropic `message_stop`, Gemini and Vertex a candidate `finishReason`, Cohere `message-end`. Usage sent early proves nothing: a stream that closes cleanly before its end is not complete.
 */
export function answerIsComplete(family, isStream, bytes) {
    let text;
    try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    }
    catch {
        return false;
    }
    if (!isStream) {
        try {
            JSON.parse(text);
            return true;
        }
        catch {
            return false;
        }
    }
    const payloads = [];
    const eventNames = [];
    let done = false;
    if (text.trimStart().startsWith("[")) {
        try {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed))
                payloads.push(...parsed);
        }
        catch {
            return false;
        }
    }
    else {
        for (const line of text.split(/\r?\n/u)) {
            if (line.startsWith("event:"))
                eventNames.push(line.slice(6).trim());
            else if (line.startsWith("data:")) {
                const data = line.slice(5).trim();
                if (data === "[DONE]")
                    done = true;
                else {
                    try {
                        payloads.push(JSON.parse(data));
                    }
                    catch {
                        // a line that is not JSON says nothing about the end
                    }
                }
            }
        }
    }
    const types = payloads.map((payload) => rec(payload)?.type);
    switch (family) {
        case "openai_compatible":
            return done || types.includes("response.completed") || payloads.some((payload) => (Array.isArray(rec(payload)?.choices) ? rec(payload).choices.some((choice) => nonEmptyString(rec(choice)?.finish_reason)) : false));
        case "anthropic_messages":
            return eventNames.includes("message_stop") || types.includes("message_stop");
        case "gemini":
        case "vertex":
            return payloads.some((payload) => (Array.isArray(rec(payload)?.candidates) ? rec(payload).candidates.some((candidate) => nonEmptyString(rec(candidate)?.finishReason) && rec(candidate)?.finishReason !== "FINISH_REASON_UNSPECIFIED") : false));
        case "cohere":
            return eventNames.includes("message-end") || types.includes("message-end");
        default:
            return false;
    }
}
function joinChunks(chunks) {
    const out = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.byteLength, 0));
    let at = 0;
    for (const chunk of chunks) {
        out.set(chunk, at);
        at += chunk.byteLength;
    }
    return out;
}
export function createRecordReplay(options) {
    const ttlMs = Number.isSafeInteger(options.ttlMs) && options.ttlMs > 0 ? Math.min(options.ttlMs, RECORDING_TTL_MS_MAX) : RECORDING_TTL_MS_DEFAULT;
    const maxRecordings = Number.isSafeInteger(options.maxRecordings) && options.maxRecordings >= 0 ? options.maxRecordings : RECORDING_TASK_RECORDINGS_DEFAULT;
    let overrun = options.taskState?.overrun === true;
    let forwards = Number.isSafeInteger(options.taskState?.forwards) && options.taskState?.forwards >= 0 ? options.taskState?.forwards : 0;
    let replaysServed = 0;
    let ended = false;
    /** Why a changed item has no recording, from the calls that matched it. */
    const notes = new Map();
    /** Writes that have started and not finished: task end waits for them, then deletes. */
    const inflight = new Set();
    const track = async (work) => {
        inflight.add(work);
        try {
            await work;
        }
        finally {
            inflight.delete(work);
        }
    };
    /** One record-forward in flight at a time: the decision, the call and the store are one critical section, so two calls for one prompt are one real call. */
    let tail = Promise.resolve();
    const acquire = async () => {
        const previous = tail;
        let open;
        tail = new Promise((resolve) => {
            open = resolve;
        });
        await previous;
        let given = false;
        return () => {
            if (!given) {
                given = true;
                open();
            }
        };
    };
    const readScope = () => {
        try {
            return checkRecordingScope(options.scope());
        }
        catch {
            return undefined;
        }
    };
    const adapterCompany = () => {
        try {
            return options.egressCompanyOf(options.egressScope);
        }
        catch {
            return undefined;
        }
    };
    const note = (itemIds, sentence) => {
        for (const id of itemIds)
            notes.set(id, sentence);
    };
    const notRun = (reason, sentence, itemIds = []) => {
        note(itemIds, sentence);
        return { kind: "not_run", reason, sentence };
    };
    async function* replayEvents(entry) {
        yield { kind: "head", status: entry.answer.status, headers: recordedHeaders(entry.answer.headers) };
        for (const chunk of entry.answer.chunks)
            yield { kind: "chunk", bytes: chunk.slice() };
        const { settle } = entry.answer;
        // A replay costs nothing and says so: no cost, not an estimate, never an overrun.
        yield { kind: "settle", status: settle.status, class: "ok", ...(settle.inputTokens === undefined ? {} : { inputTokens: settle.inputTokens }), ...(settle.outputTokens === undefined ? {} : { outputTokens: settle.outputTokens }), costMicros: 0, estimated: false };
    }
    async function* forwardEvents(scope, frame, view, key, itemIds, signal, release, abandoned) {
        let head;
        let settle;
        const chunks = [];
        let bytes = 0;
        let oversize = false;
        let failed = false;
        if (abandoned())
            return;
        try {
            for await (const event of options.egress.forward(options.egressScope, frame, signal === undefined ? undefined : { signal })) {
                if (event.kind === "head" && head === undefined)
                    head = event;
                else if (event.kind === "chunk") {
                    bytes += event.bytes.byteLength;
                    if (bytes > RECORDING_ANSWER_BYTES_MAX)
                        oversize = true;
                    else
                        chunks.push(event.bytes.slice());
                }
                else if (event.kind === "settle")
                    settle = event;
                yield event;
            }
        }
        catch {
            // An adapter that fails, even after it sent its settle, broke its own contract: nothing it sent is recorded.
            failed = true;
            throw new Error("the model call failed");
        }
        finally {
            // Runs when the stream ends, fails, or the consumer stops early: only a settled answer can be recorded.
            try {
                if (settle?.overrun === true)
                    overrun = true;
                if (failed || head === undefined || settle === undefined)
                    note(itemIds, RECORDING_NOT_RECORDED_FAILED);
                else
                    await track(finishRecording({ scope, view, key, itemIds, head, settle, chunks, oversize }));
            }
            finally {
                release();
            }
        }
    }
    async function finishRecording(args) {
        const { settle, head, itemIds } = args;
        if (settle.class !== "ok") {
            if (NOT_RUN_CLASSES.includes(settle.class))
                note(itemIds, settle.class === "cap" ? capSentence(options.capMicros) : NOT_RUN_SENTENCES[settle.class]);
            else
                note(itemIds, RECORDING_NOT_RECORDED_FAILED);
            return;
        }
        if (head.status < 200 || head.status > 299 || settle.status < 200 || settle.status > 299)
            return note(itemIds, RECORDING_NOT_RECORDED_FAILED);
        if (args.oversize)
            return note(itemIds, RECORDING_NOT_RECORDED_TOO_LARGE);
        const whole = joinChunks(args.chunks);
        if (whole.byteLength <= WITHHELD_BYTES_MAX) {
            const text = new TextDecoder().decode(whole);
            if (text.includes(WITHHELD_ECHO_SENTENCE) || text.includes(WITHHELD_SCRUB_SENTENCE))
                return note(itemIds, RECORDING_NOT_RECORDED_WITHHELD);
        }
        const isStream = args.view.streaming || head.headers.some(([name, value]) => name.toLowerCase() === "content-type" && /event-stream/iu.test(value));
        if (!answerIsComplete(args.view.family, isStream, whole))
            return note(itemIds, RECORDING_NOT_RECORDED_INCOMPLETE);
        // The task has ended (its recordings are deleted): a late answer is not written back.
        if (ended)
            return;
        const now = options.clock();
        const answer = {
            status: head.status,
            headers: recordedHeaders(head.headers),
            chunks: args.chunks,
            settle: {
                status: settle.status,
                class: "ok",
                ...(settle.inputTokens === undefined ? {} : { inputTokens: settle.inputTokens }),
                ...(settle.outputTokens === undefined ? {} : { outputTokens: settle.outputTokens }),
                costMicros: settle.costMicros,
                estimated: settle.estimated,
            },
        };
        const entry = { key: args.key, family: args.view.family, row: args.view.row, itemIds, recordedOn: isoDateOf(now), recordedAtMs: now, expiresAtMs: now + ttlMs, replayCount: 0, answer };
        try {
            await options.store.put(args.scope, entry);
            for (const id of itemIds)
                notes.delete(id);
        }
        catch {
            note(itemIds, RECORDING_NOT_RECORDED_UNSAVED);
        }
    }
    async function serve(frame, serveOptions = {}) {
        let release;
        let handedOver = false;
        try {
            if (ended)
                return { kind: "not_run", reason: "ended", sentence: RECORDING_NOT_RUN_ENDED };
            if (options.plan.status !== "ready")
                return { kind: "not_run", reason: "plan", sentence: options.plan.sentence };
            const rowId = typeof frame?.row === "string" ? (frame.row) : undefined;
            const family = rowId === undefined ? undefined : options.familyOf?.(rowId);
            const read = readModelRequest(frame, family === undefined ? {} : { family });
            if (!read.ok)
                return { kind: "scripted" };
            const view = read.view;
            const matched = matchChangedItems(options.plan, view);
            if (matched.length === 0)
                return { kind: "scripted" };
            const keyed = modelRecordKeyOfView(view);
            if (!keyed.ok)
                return { kind: "scripted" };
            const scope = readScope();
            // The adapter's company and the recording's company must be one: a mismatch is a call nobody may make or serve.
            if (scope === undefined || adapterCompany() !== scope.companyId)
                return notRun("scope", RECORDING_NOT_RUN_SCOPE, matched);
            for (let round = 0; round < 4; round += 1) {
                let index;
                try {
                    index = await options.store.list(scope);
                }
                catch {
                    return notRun("store", RECORDING_NOT_RUN_STORE, matched);
                }
                const stored = { keys: new Set(index.map((row) => row.key)), itemIds: new Set(index.flatMap((row) => row.itemIds)) };
                const decision = decideRecording({ matched, key: keyed.key, stored, mode: options.mode });
                if (decision.action === "scripted")
                    return { kind: "scripted" };
                if (decision.action === "miss")
                    return notRun("no_recording", RECORDING_NOT_RUN_MISS, matched);
                if (decision.action === "replay") {
                    let entry;
                    try {
                        entry = await options.store.get(scope, keyed.key);
                    }
                    catch {
                        return notRun("store", RECORDING_NOT_RUN_STORE, matched);
                    }
                    // Expired or erased between the list and the read: decide again without it.
                    if (entry === undefined)
                        continue;
                    if (ended)
                        return { kind: "not_run", reason: "ended", sentence: RECORDING_NOT_RUN_ENDED };
                    replaysServed += 1;
                    await track(options.store.markReplayed(scope, keyed.key).catch(() => 0));
                    return { kind: "stream", via: "replayed", key: keyed.key, itemIds: matched, events: replayEvents(entry), abandon: () => undefined };
                }
                // record: take the one slot, then decide again on a fresh look at the store (a call ahead of us may have recorded this prompt).
                if (release === undefined) {
                    release = await acquire();
                    continue;
                }
                if (ended)
                    return { kind: "not_run", reason: "ended", sentence: RECORDING_NOT_RUN_ENDED };
                if (overrun)
                    return notRun("budget", capSentence(options.capMicros), matched);
                if (forwards >= maxRecordings || index.length >= maxRecordings)
                    return notRun("limit", recordingLimitSentence(maxRecordings), matched);
                forwards += 1;
                handedOver = true;
                let abandoned = false;
                const give = release;
                return {
                    kind: "stream",
                    via: "forwarded",
                    key: keyed.key,
                    itemIds: matched,
                    events: forwardEvents(scope, frame, view, keyed.key, matched, serveOptions.signal, give, () => abandoned),
                    abandon: () => {
                        abandoned = true;
                        give();
                    },
                };
            }
            return notRun("no_recording", RECORDING_NOT_RUN_MISS, matched);
        }
        catch {
            return { kind: "not_run", reason: "store", sentence: RECORDING_NOT_RUN_STORE };
        }
        finally {
            if (!handedOver)
                release?.();
        }
    }
    async function summary() {
        const plan = options.plan;
        const planned = plan.status === "ready" ? plan.items : [];
        const scope = readScope();
        let index = [];
        if (scope !== undefined) {
            try {
                index = await options.store.list(scope);
            }
            catch {
                index = [];
            }
        }
        const items = planned.map((item) => {
            const rows = index.filter((row) => row.itemIds.includes(item.id));
            const replays = rows.reduce((total, row) => total + row.replayCount, 0);
            const recordedOn = rows.map((row) => row.recordedOn).sort()[0];
            const keys = rows.map((row) => row.key).sort();
            if (rows.length > 0)
                return { id: item.id, outcome: replays > 0 ? "replayed" : "recorded", sentence: replays > 0 ? "replayed" : "recorded", ...(recordedOn === undefined ? {} : { recordedOn }), replays, keys };
            const held = notes.get(item.id);
            if (held === undefined)
                return { id: item.id, outcome: "not_recorded", sentence: RECORDING_NOT_RECORDED_NO_CALL, replays: 0, keys: [] };
            return { id: item.id, outcome: held.startsWith("not run") ? "not_run" : "not_recorded", sentence: held, replays: 0, keys: [] };
        });
        const count = (outcome) => items.filter((item) => item.outcome === outcome).length;
        const recordedOn = items.map((item) => item.recordedOn).filter((day) => day !== undefined).sort()[0];
        const replaysTotal = items.reduce((total, item) => total + item.replays, 0);
        const recorded = items.filter((item) => item.outcome === "recorded" || item.outcome === "replayed").length;
        const itemsOmitted = plan.status === "ready" && plan.itemsOmitted;
        const headline = `Model answers for ${String(items.length)} changed prompt${items.length === 1 ? "" : "s"}: ${recordedOn === undefined ? "none recorded" : `${recordedLabel(recordedOn)}${replaysTotal > 0 ? `, replayed ${String(replaysTotal)} time${replaysTotal === 1 ? "" : "s"}` : ""}${recorded < items.length ? `, ${String(items.length - recorded)} not recorded` : ""}`}${itemsOmitted ? "; some changed items not recorded (report truncated)" : ""}`;
        return {
            schemaVersion: 1,
            store: options.store.word,
            items,
            ...(recordedOn === undefined ? {} : { recordedOn, label: recordedLabel(recordedOn) }),
            counts: { recorded: count("recorded"), replayed: count("replayed"), notRecorded: count("not_recorded"), notRun: count("not_run"), forwards, replaysServed },
            headline,
            itemsOmitted,
        };
    }
    async function endTask() {
        const scope = readScope();
        if (scope === undefined)
            throw new Error("the recording scope could not be read");
        // First stop new writes, then let the ones already started finish, then delete: nothing survives the task.
        ended = true;
        await Promise.allSettled([...inflight]);
        try {
            return await options.store.deleteTask(scope);
        }
        catch {
            throw new Error("the recordings could not be deleted");
        }
    }
    return {
        serve,
        summary,
        endTask,
        get overrun() {
            return overrun;
        },
        get forwards() {
            return forwards;
        },
        get taskState() {
            return { overrun, forwards };
        },
    };
}
