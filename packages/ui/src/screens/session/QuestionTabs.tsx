import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ANSWER_EVERY_QUESTION_MESSAGE, INTENT_ANSWER_MAX_CHARS } from "@agentx/contracts/web";
import { ApiError } from "../../api/errors.js";
import { Button } from "../../design/Button.js";
import { VisibleText, visibleText } from "../../design/VisibleText.js";
import type { AnswersSendBody, Open } from "./UnderstandQuestions.js";
import "./question-tabs.css";

type Question = Open["questions"][number];
type Answer = { kind: "option"; id: string } | { kind: "text"; text: string };
const REVIEW = "review";
const TAB_WORDS_MAX = 28;

/** A question's tab label: its first words, cut short (the panel shows the whole question). */
export function tabWords(text: string): string {
 const words = visibleText(text).replace(/\s+/gu, " ").trim();
 return words.length <= TAB_WORDS_MAX ? words : words.slice(0, TAB_WORDS_MAX - 1).trimEnd() + "…";
}

/**
 * One round of the agent's questions as tabs, like Claude Code's: a tab per question with a mark once it is answered, then a Review tab that sends them all.
 * A question with options takes one of them (pressed, or its number key) or the person's own words instead; picking moves on to the next unanswered
 * question. The same contract as the answer form (AnswerForm): one send with the round and the revision read, the same request id for the same answers,
 * and Code's "the questions moved on" is `onStale`.
 */
export function QuestionTabs({ open, send, onSent, onStale, idPrefix = "", locked = false }: { locked?: boolean; open: Open; send: (body: AnswersSendBody) => Promise<void>; onSent: () => Promise<void>; onStale: () => Promise<void>; idPrefix?: string }) {
 const questions = open.questions, [answers, setAnswers] = useState<Record<string, Answer>>({}), [tab, setTab] = useState<string>(questions[0]?.id ?? REVIEW);
 const [busy, setBusy] = useState(false), [error, setError] = useState<string>();
 const sending = useRef(false), request = useRef<{ key: string; id: string }>(undefined), tabs = useRef<Record<string, HTMLButtonElement | null>>({}), focusTab = useRef(false);
 const order = [...questions.map(question => question.id), REVIEW], index = Math.max(0, order.indexOf(tab));
 const answered = (question: Question) => { const answer = answers[question.id];return answer !== undefined && (answer.kind === "option" || answer.text.trim() !== ""); };
 useEffect(() => { if (focusTab.current) { focusTab.current = false;tabs.current[tab]?.focus(); } }, [tab]);
 const go = (next: string, focus = false) => { focusTab.current = focus;setTab(next);setError(undefined); };
 function nextAfter(id: string, chosen: Record<string, Answer>): string {
  const from = order.indexOf(id), later = [...questions.slice(from + 1), ...questions.slice(0, from)];
  return later.find(question => { const answer = chosen[question.id];return answer === undefined || (answer.kind === "text" && answer.text.trim() === ""); })?.id ?? REVIEW;
 }
 function pick(question: Question, optionId: string) {
  if (locked || busy) return;
  const chosen = { ...answers, [question.id]: { kind: "option" as const, id: optionId } };
  setAnswers(chosen);go(nextAfter(question.id, chosen), true);
 }
 function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
  const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  if (event.key === "Home" || event.key === "End") { event.preventDefault();go(event.key === "Home" ? order[0]! : REVIEW, true);return; }
  if (step === 0) return;
  event.preventDefault();go(order[(index + step + order.length) % order.length]!, true);
 }
 function onPanelKey(event: KeyboardEvent<HTMLElement>, question: Question) {
  if (event.defaultPrevented) return;
  if (event.target instanceof HTMLTextAreaElement || event.altKey || event.ctrlKey || event.metaKey) return;
  const number = Number.parseInt(event.key, 10), option = Number.isInteger(number) && number >= 1 ? question.options?.[number - 1] : undefined;
  if (option !== undefined) { event.preventDefault();pick(question, option.id); }
 }
 async function submit(event?: FormEvent) {
  event?.preventDefault();
  if (sending.current || locked) return;
  const missing = questions.find(question => !answered(question));
  if (missing !== undefined) { setError(ANSWER_EVERY_QUESTION_MESSAGE);return; }
  const body = questions.map(question => { const answer = answers[question.id]!;return answer.kind === "option" ? { questionId: question.id, optionId: answer.id } : { questionId: question.id, text: answer.text.trim() }; });
  const key = JSON.stringify([open.round, open.revision, body]);
  // The same answers sent again (after a dropped connection) keep their request id, so the server counts them once; other answers get a new one.
  if (request.current?.key !== key) request.current = { key, id: crypto.randomUUID() };
  sending.current = true;setBusy(true);setError(undefined);
  try { await send({ requestId: request.current.id, round: open.round, revision: open.revision, answers: body });await onSent(); }
  catch (failure) {
   if (failure instanceof ApiError && failure.code === "INTENT_NOT_WAITING") await onStale();
   else setError(failure instanceof ApiError ? failure.message : "Couldn't send your answers. Try again.");
  } finally { sending.current = false;setBusy(false); }
 }
 const tabId = (id: string) => idPrefix + "qtab-" + id, panelId = (id: string) => idPrefix + "qpanel-" + id;
 const current = questions.find(question => question.id === tab);
 // A number key picks that option of the open question from anywhere in the prompt (its tab too, where a pick leaves the focus), never while typing.
 return <form className="rv-qtabs" onSubmit={event => { void submit(event); }} onKeyDown={event => { if (current !== undefined) onPanelKey(event, current); }} noValidate data-testid="question-tabs">
  <div role="tablist" aria-label="Questions from Rovara" className="rv-qtabs-bar">
   {questions.map((question, at) => {
    const done = answered(question), selected = question.id === tab;
    return <button key={question.id} ref={element => { tabs.current[question.id] = element; }} type="button" role="tab" id={tabId(question.id)} aria-controls={panelId(question.id)} aria-selected={selected} tabIndex={selected ? 0 : -1} className="rv-qtab" data-answered={done || undefined} title={visibleText(question.text)} onClick={() => go(question.id)} onKeyDown={onTabKey}>
     <span className="rv-qtab-mark" aria-hidden="true">{done ? "✓" : String(at + 1)}</span><span className="rv-qtab-words">{tabWords(question.text)}</span><span className="rv-visually-hidden">{done ? ", answered" : ", not answered yet"}</span>
    </button>;
   })}
   <button ref={element => { tabs.current[REVIEW] = element; }} type="button" role="tab" id={tabId(REVIEW)} aria-controls={panelId(REVIEW)} aria-selected={tab === REVIEW} tabIndex={tab === REVIEW ? 0 : -1} className="rv-qtab rv-qtab-review" onClick={() => go(REVIEW)} onKeyDown={onTabKey}>
    <span className="rv-qtab-mark" aria-hidden="true">→</span><span className="rv-qtab-words">Review and send</span>
   </button>
  </div>
  {current !== undefined ? <div role="tabpanel" id={panelId(current.id)} aria-labelledby={tabId(current.id)} className="rv-qtabs-panel">
   <p className="rv-qtabs-count">Question {index + 1} of {questions.length}</p>
   <p className="rv-qtabs-question" id={idPrefix + "qtext-" + current.id}><VisibleText text={current.text} /></p>
   {current.options !== undefined && current.options.length > 0 && <div role="radiogroup" aria-labelledby={idPrefix + "qtext-" + current.id} className="rv-qtabs-options">
    {current.options.map((option, at) => {
     const chosen = answers[current.id]?.kind === "option" && (answers[current.id] as { id: string }).id === option.id;
     return <button key={option.id} type="button" role="radio" aria-checked={chosen} className="rv-qoption" disabled={locked || busy} onClick={() => pick(current, option.id)}>
      <span className="rv-qoption-key" aria-hidden="true">{at < 9 ? String(at + 1) : "·"}</span><span className="rv-qoption-label"><VisibleText text={option.label} /></span>{current.recommended === option.id && <span className="rv-qoption-recommended">Recommended</span>}
     </button>;
    })}
   </div>}
   <label className="rv-qtabs-own" htmlFor={idPrefix + "answer-" + current.id}>{current.options === undefined || current.options.length === 0 ? "Your answer" : "Or answer in your own words"}</label>
   <textarea id={idPrefix + "answer-" + current.id} className="rv-input rv-qtabs-text" rows={2} maxLength={INTENT_ANSWER_MAX_CHARS} disabled={locked || busy}
    value={answers[current.id]?.kind === "text" ? (answers[current.id] as { text: string }).text : ""}
    onChange={event => { const text = event.target.value;setAnswers(old => { const next = { ...old };if (text === "" && old[current.id]?.kind !== "text") return old;next[current.id] = { kind: "text", text };return next; }); }}
    onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && event.currentTarget.value.trim() !== "") { event.preventDefault();go(nextAfter(current.id, answers), true); } }} />
   <div className="rv-qtabs-actions">
    {index > 0 && <Button onClick={() => go(order[index - 1]!)}>Back</Button>}
    <Button variant={answered(current) ? "primary" : "secondary"} onClick={() => go(order[index + 1]!)}>{index + 1 === questions.length ? "Review" : "Next"}</Button>
    {current.options !== undefined && current.options.length > 0 && <span className="rv-muted rv-qtabs-hint">Press a number to pick an option.</span>}
   </div>
  </div> : <div role="tabpanel" id={panelId(REVIEW)} aria-labelledby={tabId(REVIEW)} className="rv-qtabs-panel">
   <p className="rv-qtabs-question">Review your answers</p>
   <ol className="rv-qtabs-review">{questions.map(question => {
    const answer = answers[question.id], words = answer === undefined ? undefined : answer.kind === "option" ? question.options?.find(option => option.id === answer.id)?.label : answer.text.trim() || undefined;
    return <li key={question.id}><span className="rv-qtabs-review-question"><VisibleText text={question.text} /></span>
     {words === undefined ? <span className="rv-qtabs-review-missing">Not answered yet. <button type="button" className="rv-link-button" onClick={() => go(question.id, true)}>Answer it</button></span> : <span className="rv-qtabs-review-answer"><VisibleText text={words} /> <button type="button" className="rv-link-button" onClick={() => go(question.id, true)} aria-label={"Change the answer to: " + visibleText(question.text)}>Change</button></span>}
    </li>;
   })}</ol>
   {error && <p role="alert"><VisibleText text={error} /></p>}
   <div className="rv-qtabs-actions"><Button type="submit" variant="primary" busy={busy} disabled={locked}>Send answers</Button></div>
  </div>}
  {current !== undefined && error && <p role="alert"><VisibleText text={error} /></p>}
 </form>;
}
