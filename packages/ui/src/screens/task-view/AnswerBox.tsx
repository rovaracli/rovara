// Beta 12-13 (E-5): a question-only task ends "Answered. No code change was needed." and the page showed no answer (only the raw details held it). Code's task view now carries `answer` (the words and where they were read); the page draws it
// with the one answer receipt the older session page used. Read tolerantly: a Code that sends none draws nothing, and nothing here words an answer of its own.
import { ANSWER_SOURCES_MAX, answerSourceLine, plainAnswerText, type OneTaskView } from "@agentx/contracts/web";
import { AnswerReceiptView, type AnswerReceiptFacts } from "../session/AnswerReceiptView.js";
import { ANSWERED_HEADING } from "../session/AnsweredSection.js";

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** The answer of an answered view, or nothing: only the view's outcome `answered` has one, as plain text, with at most `ANSWER_SOURCES_MAX` sources, each `repository/path:line`. */
export function answerFactsOf(view: OneTaskView): AnswerReceiptFacts | undefined {
 if (view.outcome !== "answered") return undefined;
 const answer: unknown = (view as { answer?: unknown }).answer;
 if (!isObject(answer) || typeof answer["text"] !== "string") return undefined;
 const text = plainAnswerText(answer["text"]);
 if (text.trim() === "") return undefined;
 const sources = (Array.isArray(answer["sources"]) ? answer["sources"] : []).flatMap((one: unknown) => {
  if (!isObject(one) || typeof one["repository"] !== "string" || typeof one["path"] !== "string") return [];
  const line = typeof one["line"] === "number" && Number.isInteger(one["line"]) && one["line"] > 0 ? one["line"] : undefined;
  return [{ line: answerSourceLine({ repository: one["repository"], path: one["path"], ...(line === undefined ? {} : { line }) }) }];
 }).slice(0, ANSWER_SOURCES_MAX);
 return { heading: ANSWERED_HEADING, answer: text, sources };
}

/** The answer under the headline of a task that ended Answered. */
export function AnswerBox({ view }: { view: OneTaskView }) {
 const facts = answerFactsOf(view);
 return facts === undefined ? null : <AnswerReceiptView facts={facts} headingLevel={2} />;
}
