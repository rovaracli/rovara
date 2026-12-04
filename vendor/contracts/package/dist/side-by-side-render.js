// TE-F10: the two renderings of a side-by-side summary, and the seam that maps it to a `pairs` part for the evidence writer (A2b).
//   public: fixed words, counts, verdict words and the judge's verified identity (its model and version, which DECISIONS 170 wants printed; checked and made inert) ONLY (B12's rule: no sentence a repository, a person, an agent or a customer wrote reaches the output). No input, no output, no prompt, no case name.
//   full:   the same headline and at most three examples, each answer cut and made inert (`inertEvidenceText`: links, images, mentions, issue references, HTML, block starts and hidden characters neutralised), never in a code block.
// Pure and browser-safe. No callers yet.
import { ArtifactRefSchema } from "./evidence.js";
import { inertEvidenceText } from "./evidence-inert.js";
import { redactText } from "./redaction.js";
import { judgeIdentityWords, verifySideBySideJudgeIdentity } from "./side-by-side-judge-pin.js";
import { SIDE_BY_SIDE_CHECK_KIND, SIDE_BY_SIDE_EXAMPLES_MAX, SIDE_BY_SIDE_VERDICTS } from "./side-by-side.js";
/** How much of one answer a full rendering shows. */
const ANSWER_SHOWN_CHARS = 280;
const SENTENCE_SHOWN_CHARS = 160;
const NOT_RUN_LISTED = 5;
/** The one sentence printed for a summary that is not the shape this file reads (it may have come from storage). */
export const SIDE_BY_SIDE_UNREADABLE_SENTENCE = "This side-by-side summary could not be read.";
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value) => (typeof value === "string" ? value : "");
/** A verdict as one of the four words; anything else prints as "unclear". */
const verdictWord = (value) => (SIDE_BY_SIDE_VERDICTS.includes(value) ? value : "unclear");
/** A side as one of two words; anything else prints as "unknown". */
const sideWord = (value) => (value === "old" || value === "new" ? value : "unknown");
const whole = (value) => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : 0);
/** The one line both renderings start with. Every part of it is a fixed word or a number. */
function headline(summary) {
    const counts = summary.counts;
    const planned = whole(counts.planned);
    const verdicts = [["same", counts.same], ["better", counts.better], ["worse", counts.worse], ["unclear", counts.unclear]].flatMap(([word, count]) => (whole(count) > 0 ? [`${String(whole(count))} ${word}`] : []));
    const sentences = [`Old vs new prompt on ${String(planned)} ${planned === 1 ? "input" : "inputs"}, compared by an independent judge: ${verdicts.length === 0 ? "no verdicts" : verdicts.join(", ")}.`];
    if (whole(counts.notRun) > 0)
        sentences.push(`${String(whole(counts.notRun))} not run.`);
    if (whole(counts.callFailed) > 0)
        sentences.push(`${String(whole(counts.callFailed))} failed to answer.`);
    if (whole(counts.judgeNotRun) > 0)
        sentences.push(`The judge did not run for ${String(whole(counts.judgeNotRun))}.`);
    if (whole(counts.possiblySteering) > 0)
        sentences.push(`${String(whole(counts.possiblySteering))} possibly steering the judge.`);
    if (whole(counts.refused) > 0)
        sentences.push(`${String(whole(counts.refused))} skipped because the two sides did not match.`);
    return sentences.join(" ");
}
const RANK = { worse: 0, unclear: 1, better: 2, same: 3, judge_not_run: 4 };
/** The cases as a list, whatever the summary held (it may have come from storage). */
function casesOf(summary) {
    const held = isObject(summary) ? summary.cases : undefined;
    return Array.isArray(held) ? held.filter((item) => isObject(item)) : [];
}
/** The cases worth showing, worst news first, at most three; ties keep the order the cases ran in. */
function examplesOf(summary) {
    const shown = casesOf(summary).filter((item) => item.status === "judged" || item.status === "judge_not_run");
    const rank = (item) => RANK[item.status === "judged" ? verdictWord(item.verdict) : "judge_not_run"];
    return shown.map((item, index) => ({ item, index })).sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index).slice(0, SIDE_BY_SIDE_EXAMPLES_MAX).map((entry) => entry.item);
}
export function renderSideBySide(summary, options) {
    if (!isObject(summary) || !isObject(summary.counts))
        return SIDE_BY_SIDE_UNREADABLE_SENTENCE;
    const first = headline(summary);
    // The judge's pinned identity is part of what is printed, in both renderings (DECISIONS 170): every part of it is a fixed word, a checked name or a number.
    const judge = judgeIdentityWords(summary.judge);
    if (options.mode !== "full")
        return `${first} ${judge}`;
    const lines = [first, judge];
    const examples = examplesOf(summary);
    if (examples.length > 0)
        lines.push("Examples (answers cut and made inert):");
    examples.forEach((item, index) => {
        lines.push(`- Example ${String(index + 1)} (judge: ${item.status === "judged" ? verdictWord(item.verdict) : "not run"}${item.possiblySteering === true ? "; possibly steering the judge" : ""})`);
        lines.push(`  - Old: ${inertEvidenceText(text(item.oldText), ANSWER_SHOWN_CHARS)}`);
        lines.push(`  - New: ${inertEvidenceText(text(item.newText), ANSWER_SHOWN_CHARS)}`);
    });
    const missing = casesOf(summary).filter((item) => item.status === "not_run" || item.status === "call_failed");
    for (const item of missing.slice(0, NOT_RUN_LISTED)) {
        lines.push(`- ${item.status === "not_run" ? "Not run" : "No answer"} (${sideWord(item.side)} prompt): ${inertEvidenceText(text(item.sentence), SENTENCE_SHOWN_CHARS)}`);
    }
    return lines.join("\n");
}
/** The start of the check's label; the judge's identity follows it. */
export const SIDE_BY_SIDE_CHECK_LABEL = "Old vs new prompt";
/**
 * The `pairs` part of a `prompt_side_by_side` check: at most three pairs, each the old and new answer as artifact refs (never text), with no trust class and no proof basis. Public mode has no pairs: an artifact is customer data. Texts go to the writer
 * redacted. A ref the pack's schema would refuse, a writer that throws and a writer that stores nothing all leave that side out.
 */
export function sideBySidePairsPart(summary, options, write) {
    const pairs = [];
    if (options.mode === "full") {
        const store = (pairId, side, answer) => {
            try {
                const parsed = ArtifactRefSchema.safeParse(write({ pairId, side, text: redactText(answer) }));
                return parsed.success ? parsed.data : undefined;
            }
            catch {
                return undefined;
            }
        };
        examplesOf(summary).forEach((item, index) => {
            const id = `pair-${String(index + 1)}`;
            const before = store(id, "old", text(item.oldText));
            const after = store(id, "new", text(item.newText));
            if (before !== undefined || after !== undefined)
                pairs.push({ id, ...(before === undefined ? {} : { before }), ...(after === undefined ? {} : { after }) });
        });
    }
    const judge = isObject(summary) ? summary.judge : undefined;
    const verified = verifySideBySideJudgeIdentity(judge);
    return { kind: SIDE_BY_SIDE_CHECK_KIND, label: verified ? `${SIDE_BY_SIDE_CHECK_LABEL} (judge: ${inertEvidenceText(judge.model, 128)} ${inertEvidenceText(judge.version, 128)}, ${judge.independence === "different_family" ? "different model family" : "spot-checked against human labels"})` : `${SIDE_BY_SIDE_CHECK_LABEL} (judge identity could not be verified)`, pairs };
}
