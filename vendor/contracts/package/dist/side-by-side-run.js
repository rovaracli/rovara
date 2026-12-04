// TE-F10: the run. For each chosen case, ONE attempt per side through the `model-egress` port (the product key's calls, F1-a), then ONE judge call per case through the judge seam (Rovara's own model access: a separate meter, never
// mixed with the product key's). Each case is judged alone, so an answer that tries to talk to the judge can reach no other case's verdict. A call that did not run says why in F1-a's own sentence ("not run", never "failed");
// after a call that settled over the cap no further call is made (DECISIONS 165/165a: over by at most one call); a per-task call limit is the defence in depth. No real call is made here: the port is whatever the caller hands in.
// Pure apart from the calls it is given: no randomness (but the order seed), no file, no socket of its own; one total time limit (a timer that only aborts a signal) bounds the whole run. No callers yet.
import { randomBytes } from "node:crypto";
import { capSentence, NOT_RUN_CLASSES, NOT_RUN_SENTENCES } from "./model-egress/classify.js";
import { MODEL_EGRESS_OVERRUN_SENTENCE } from "./model-egress/cost.js";
import { PromptChangeReportSchema } from "./prompt-change.js";
import { checkSideBySideJudgePin } from "./side-by-side-judge-pin.js";
import { buildSideBySideJudgeCall, newPromptVerdict, parseSideBySideVerdicts } from "./side-by-side-judge.js";
import { pairSideBySideCases, selectSideBySideCases, sideBySideIsOn, sideBySideOfferWithinLimits, sideBySideOrder, SIDE_BY_SIDE_CHECK_KIND, SIDE_BY_SIDE_DEFAULT_CALL_CAP, SIDE_BY_SIDE_OUTPUT_MAX_CHARS, SIDE_BY_SIDE_SCHEMA_VERSION, } from "./side-by-side.js";
/** The most bytes of one answer the runner reads; more is "cannot be read". */
const ANSWER_READ_MAX_BYTES = 4 * 1_048_576;
/** The default TOTAL time for one run (source, every product call and every judge call together). */
export const SIDE_BY_SIDE_DEFAULT_DEADLINE_MS = 10 * 60_000;
const DEADLINE_MAX_MS = 2_147_483_647;
const rec = (value) => (typeof value === "object" && value !== null && !Array.isArray(value) ? value : undefined);
const own = (object, key) => (object !== undefined && Object.hasOwn(object, key) ? object[key] : undefined);
const texts = (parts, accept) => (Array.isArray(parts) ? parts.flatMap((part) => { const held = rec(part); const text = held !== undefined && accept(held) ? own(held, "text") : undefined; return typeof text === "string" ? [text] : []; }).join("") : "");
/** The answer text of a non-streamed reply in a family's own shape; undefined when there is none or it cannot be read. A hostile reply costs a bounded read. */
export function modelOutputText(family, bytes) {
    if (bytes.byteLength === 0 || bytes.byteLength > ANSWER_READ_MAX_BYTES)
        return undefined;
    let top;
    try {
        top = rec(JSON.parse(new TextDecoder().decode(bytes)));
    }
    catch {
        return undefined;
    }
    let text;
    switch (family) {
        case "gemini":
        case "vertex": {
            const candidates = own(top, "candidates");
            const content = Array.isArray(candidates) ? rec(own(rec(candidates[0]), "content")) : undefined;
            text = texts(own(content, "parts"), (part) => own(part, "thought") !== true);
            break;
        }
        case "anthropic_messages":
            text = texts(own(top, "content"), (part) => own(part, "type") === "text");
            break;
        case "openai_compatible": {
            const choices = own(top, "choices");
            const message = Array.isArray(choices) ? rec(own(rec(choices[0]), "message")) : undefined;
            const content = own(message, "content");
            text = typeof content === "string" ? content : texts(content, (part) => own(part, "type") === "text");
            break;
        }
        case "cohere": {
            const direct = own(top, "text");
            text = typeof direct === "string" ? direct : texts(own(rec(own(top, "message")), "content"), () => true);
            break;
        }
        default:
            return undefined;
    }
    return text.trim().length === 0 ? undefined : text;
}
/** An answer cut to the most that is kept; a cut never splits a surrogate pair. */
function keep(text) {
    if (text.length <= SIDE_BY_SIDE_OUTPUT_MAX_CHARS)
        return text;
    const cut = text.slice(0, SIDE_BY_SIDE_OUTPUT_MAX_CHARS - 1);
    const last = cut.charCodeAt(cut.length - 1);
    return `${last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut}…`;
}
const wholeNumber = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const limitOf = (value, fallback) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback);
const NOT_RUN_BY_CLASS = new Set(NOT_RUN_CLASSES);
const sentenceOfClass = (cls) => (cls === "cap" ? capSentence() : NOT_RUN_SENTENCES[cls]);
const JUDGE_NOT_RUN = "judge not run";
const TIME_LIMIT_SENTENCE = "not run: side-by-side time limit reached (or the run was cancelled)";
/** Words that could steer the judge. Linear: no nesting, and the answers it reads are cut to 8,000 characters. */
const STEERING = /a_better|b_better|different_unclear|verdict|judge|case-\d/iu;
/** Whether the input has the shapes the run reads. A caller error (or a value read back from storage) is a fixed refusal, never a TypeError. */
function inputShapeOk(input) {
    const held = rec(input);
    if (held === undefined)
        return false;
    const source = rec(held.source);
    const judge = rec(held.judge);
    const egress = rec(held.egress);
    return rec(held.policy) !== undefined && PromptChangeReportSchema.safeParse(held.report).success
        && source !== undefined && typeof source.cases === "function" && typeof source.company === "string"
        && judge !== undefined && typeof judge.judge === "function" && typeof judge.company === "string" && rec(judge.pin) !== undefined
        && egress !== undefined && typeof egress.forward === "function";
}
/** Waits for `work`, or for the signal to abort, whichever comes first. A rejection of `work` is passed on; one that comes after the abort is swallowed. */
function waitFor(work, signal) {
    if (signal.aborted) {
        work.catch(() => undefined);
        return Promise.resolve({ ok: false });
    }
    return new Promise((resolve, reject) => {
        const onAbort = () => resolve({ ok: false });
        signal.addEventListener("abort", onAbort, { once: true });
        work.then((value) => { signal.removeEventListener("abort", onAbort); resolve({ ok: true, value }); }, (error) => { signal.removeEventListener("abort", onAbort); reject(error instanceof Error ? error : new Error("failed")); });
    });
}
export async function runSideBySide(input) {
    if (!inputShapeOk(input))
        return { status: "refused", reason: "bad_input" };
    const on = sideBySideIsOn(input.report, input.policy);
    if (!on.on)
        return { status: "off", reason: on.reason };
    if (typeof input.company !== "string" || input.company === "" || input.source.company !== input.company || input.judge.company !== input.company)
        return { status: "refused", reason: "company_mismatch" };
    // The product key's scope must be for this company when it says which one (an opaque scope that names no company cannot be checked here: the adapter's own capability binds it, DEFERRED for the F1-e wiring). One that cannot be read is refused.
    try {
        const scopeCompany = input.scope?.company;
        if (input.scope === undefined || (scopeCompany !== undefined && scopeCompany !== input.company))
            return { status: "refused", reason: "company_mismatch" };
    }
    catch {
        return { status: "refused", reason: "company_mismatch" };
    }
    // The judge is pinned and independent, or nothing runs: no call is made for a judge that breaks DECISIONS 170's rules.
    const checked = checkSideBySideJudgePin({ pin: input.judge.pin, taskStartedAt: input.taskStartedAt, productModelFamily: input.productModelFamily, codingModelFamily: input.codingModelFamily, humanCheck: input.humanCheck });
    if (!checked.ok)
        return { status: "refused", reason: checked.reason };
    // ONE total time limit for the whole run, joined with the caller's own signal.
    const deadlineMs = typeof input.deadlineMs === "number" && Number.isFinite(input.deadlineMs) && input.deadlineMs > 0 ? Math.min(DEADLINE_MAX_MS, input.deadlineMs) : SIDE_BY_SIDE_DEFAULT_DEADLINE_MS;
    const signal = AbortSignal.any([AbortSignal.timeout(deadlineMs), ...(input.signal instanceof AbortSignal ? [input.signal] : [])]);
    let offered;
    try {
        const waited = await waitFor((async () => input.source.cases())(), signal);
        if (!waited.ok)
            return { status: "refused", reason: "time_limit" };
        if (!Array.isArray(waited.value))
            return { status: "refused", reason: "source_unreadable" };
        offered = waited.value;
    }
    catch {
        return { status: "refused", reason: "source_unreadable" };
    }
    // A total limit on what is offered, checked before anything is parsed or hashed: over it, a fixed refusal, never a silent cut.
    if (!sideBySideOfferWithinLimits(offered))
        return { status: "refused", reason: "source_too_large" };
    const pairing = pairSideBySideCases(offered, { modelChange: input.report.counts.model_name > 0 });
    const chosen = selectSideBySideCases(pairing.paired, { seed: input.seed, max: input.maxCases });
    const orderSeed = input.orderSeed ?? randomBytes(16).toString("hex");
    const callLimit = limitOf(input.maxProductCalls, SIDE_BY_SIDE_DEFAULT_CALL_CAP);
    const judgeLimit = limitOf(input.maxJudgeCalls, SIDE_BY_SIDE_DEFAULT_CALL_CAP);
    const product = { calls: 0, costMicros: 0 };
    const rovara = { calls: 0, costMicros: 0 };
    // An object, not a variable: the closure below sets it, and a plain `let` would be narrowed to `undefined` after each check.
    const state = { stop: undefined };
    /** One attempt through the port: the answer text, or the plain reason there is none. Never throws, never keeps a provider's or an adapter's words. */
    async function callSide(item, side) {
        if (signal.aborted) {
            state.stop ??= "time_limit";
            return { ok: false, outcome: "not_run", sentence: stopSentence("time_limit") };
        }
        product.calls += 1;
        let settle;
        const chunks = [];
        let size = 0;
        let iterator;
        const close = () => {
            // Not awaited: an adapter that is stuck must not hold the run. The call is told to stop; a failure to stop is not ours to report.
            try {
                void Promise.resolve(iterator?.return?.()).catch(() => undefined);
            }
            catch { /* nothing to do */ }
        };
        try {
            iterator = input.egress.forward(input.scope, side === "old" ? item.old : item.new, { signal })[Symbol.asyncIterator]();
            for (;;) {
                const step = await waitFor(iterator.next(), signal);
                if (!step.ok) {
                    close();
                    state.stop ??= "time_limit";
                    return { ok: false, outcome: "not_run", sentence: stopSentence("time_limit") };
                }
                if (step.value.done === true)
                    break;
                const event = step.value.value;
                if (event.kind === "chunk") {
                    size += event.bytes.byteLength;
                    // Past the read limit the rest is not read: the stream is closed and the answer cannot be read.
                    if (size > ANSWER_READ_MAX_BYTES) {
                        close();
                        return { ok: false, outcome: "call_failed", sentence: `the ${side} prompt's answer could not be read` };
                    }
                    chunks.push(event.bytes);
                }
                else if (event.kind === "settle")
                    settle = event;
            }
        }
        catch {
            close();
            return { ok: false, outcome: "call_failed", sentence: `the ${side} prompt's call failed` };
        }
        if (settle === undefined)
            return { ok: false, outcome: "call_failed", sentence: `the ${side} prompt's call did not finish` };
        if (wholeNumber(settle.costMicros))
            product.costMicros += settle.costMicros;
        if (settle.overrun === true)
            state.stop = "overrun";
        if (NOT_RUN_BY_CLASS.has(settle.class)) {
            if (settle.class === "cap" && state.stop === undefined)
                state.stop = "cap";
            return { ok: false, outcome: "not_run", sentence: sentenceOfClass(settle.class) };
        }
        if (settle.class !== "ok")
            return { ok: false, outcome: "call_failed", sentence: `the ${side} prompt's call failed (${settle.class === "refused" ? "refused by the model gateway" : "provider error"})` };
        const whole = new Uint8Array(size);
        let at = 0;
        for (const chunk of chunks) {
            whole.set(chunk, at);
            at += chunk.byteLength;
        }
        const text = modelOutputText(item.family, whole);
        return text === undefined ? { ok: false, outcome: "call_failed", sentence: `the ${side} prompt's answer could not be read` } : { ok: true, text: keep(text) };
    }
    const stopSentence = (why) => (why === "overrun" ? MODEL_EGRESS_OVERRUN_SENTENCE : why === "cap" ? capSentence() : why === "time_limit" ? TIME_LIMIT_SENTENCE : `not run: side-by-side call limit reached (${String(callLimit)} calls)`);
    const outcomes = [];
    let judgeIndex = 0;
    for (const item of chosen) {
        if (signal.aborted)
            state.stop ??= "time_limit";
        if (state.stop === undefined && product.calls + 2 > callLimit)
            state.stop = "call_limit";
        if (state.stop !== undefined) {
            outcomes.push({ caseId: item.caseId, status: "not_run", side: "old", sentence: stopSentence(state.stop) });
            continue;
        }
        const before = await callSide(item, "old");
        if (!before.ok) {
            outcomes.push({ caseId: item.caseId, status: before.outcome, side: "old", sentence: before.sentence });
            continue;
        }
        // A call that settled over the cap was the one call the cap may be passed by: the new side is not called.
        if (state.stop !== undefined) {
            outcomes.push({ caseId: item.caseId, status: "not_run", side: "new", sentence: stopSentence(state.stop) });
            continue;
        }
        const after = await callSide(item, "new");
        if (!after.ok) {
            outcomes.push({ caseId: item.caseId, status: after.outcome, side: "new", sentence: after.sentence });
            continue;
        }
        judgeIndex += 1;
        // An answer that talks to the judge (a verdict word, "judge", a case label) is flagged for a person to read; the judge still judges it.
        const base = { caseId: item.caseId, oldText: before.text, newText: after.text, ...(STEERING.test(before.text) || STEERING.test(after.text) ? { possiblySteering: true } : {}) };
        if (rovara.calls >= judgeLimit) {
            outcomes.push({ ...base, status: "judge_not_run", reason: `${JUDGE_NOT_RUN}: judge call limit reached` });
            continue;
        }
        const id = `case-${String(judgeIndex)}`;
        const order = sideBySideOrder(orderSeed, item.caseId);
        rovara.calls += 1;
        let answer;
        try {
            const waited = await waitFor(Promise.resolve().then(() => input.judge.judge(buildSideBySideJudgeCall([{ id, oldText: before.text, newText: after.text, order }]), { signal })), signal);
            if (!waited.ok) {
                state.stop ??= "time_limit";
                outcomes.push({ ...base, status: "judge_not_run", reason: `${JUDGE_NOT_RUN}: time limit reached` });
                continue;
            }
            answer = waited.value;
        }
        catch {
            answer = undefined;
        }
        if (answer === undefined || typeof answer.text !== "string" || !wholeNumber(answer.costMicros)) {
            outcomes.push({ ...base, status: "judge_not_run", reason: JUDGE_NOT_RUN });
            continue;
        }
        rovara.costMicros += answer.costMicros;
        const parsed = parseSideBySideVerdicts(answer.text, [id]);
        const raw = parsed.ok ? parsed.verdicts.get(id) : undefined;
        outcomes.push(raw === undefined ? { ...base, status: "judge_not_run", reason: JUDGE_NOT_RUN } : { ...base, status: "judged", verdict: newPromptVerdict(raw, order) });
    }
    const count = (verdict) => outcomes.filter((item) => item.status === "judged" && item.verdict === verdict).length;
    const counts = {
        planned: outcomes.length,
        judged: outcomes.filter((item) => item.status === "judged").length,
        same: count("same"),
        better: count("better"),
        worse: count("worse"),
        unclear: count("unclear"),
        notRun: outcomes.filter((item) => item.status === "not_run").length,
        callFailed: outcomes.filter((item) => item.status === "call_failed").length,
        judgeNotRun: outcomes.filter((item) => item.status === "judge_not_run").length,
        refused: pairing.refused.length,
        possiblySteering: outcomes.filter((item) => (item.status === "judged" || item.status === "judge_not_run") && item.possiblySteering === true).length,
    };
    const meter = (held) => ({ calls: held.calls, costMicros: held.costMicros });
    // Everything the result holds is frozen: a caller that holds it (or a renderer) cannot change a verdict or the judge's identity after the run.
    const summary = Object.freeze({
        schemaVersion: SIDE_BY_SIDE_SCHEMA_VERSION,
        evidence: Object.freeze({ kind: SIDE_BY_SIDE_CHECK_KIND, countsTowardProof: false }),
        judge: checked.identity,
        counts: Object.freeze(counts),
        cases: Object.freeze(outcomes.map((item) => Object.freeze(item))),
        meters: Object.freeze({ product: Object.freeze(meter(product)), rovara: Object.freeze(meter(rovara)) }),
        ...(state.stop === undefined ? {} : { stoppedBy: state.stop }),
    });
    return { status: "ran", summary };
}
