// JOURNEY-CLOUD 1213 (Fable review J13): "Code decides, Cloud renders". The form of an action is the spec Code sends with it (Code's `InputSpec`: `text`, `choice`, `pick-many`, `per-item`), and this file is the ONE place the page reads it
// and checks an answer against it. Nothing here knows an action id: a move with no spec has no form, a move with one gets it drawn (`FormFields.tsx`) and its values are sent with the press, exactly as the door validates them.

export interface FormOption { value: string; label: string; selected?: boolean | undefined }
interface FieldBase { id: string; label: string; /** Lines Code shows above the field under a heading (what the person is about to accept). */ lines: string[]; heading?: string | undefined; /** The sentence said beside the button while a required answer is missing (else "Answer first: <label>"). */ missing?: string | undefined }
export type FormField =
 | (FieldBase & { kind: "text"; required: boolean; min?: number | undefined; max?: number | undefined; multiline?: boolean | undefined; initial?: string | undefined })
 /** One box to tick: a `tick`, or a `choice` with one option. Ticking sends `value`. */
 | (FieldBase & { kind: "tick"; required: boolean; value?: string | undefined })
 | (FieldBase & { kind: "choice"; required: boolean; options: FormOption[]; initial?: string | undefined })
 | (FieldBase & { kind: "pick-many"; min: number; max: number; options: FormOption[] })
 | (FieldBase & { kind: "per-item"; items: Array<{ id: string; text: string; role?: string | undefined }>; choices: FormOption[]; noteRequiredFor?: string | undefined; noteMax: number });

/** What a form holds while the person fills it: a text, the chosen value, the ticked values (a list), keyed by the spec's field ids (a per-item field's choice is `<itemId>` and its note `<itemId>#note`). */
export type FormAnswers = Record<string, string | string[]>;
export type FormValues = Record<string, string | string[]>;
export type FormCheck = { values: FormValues } | { missing: string };

const MAX_FIELDS = 8;
const words = (value: unknown, max: number): string | undefined => typeof value === "string" && value.trim() !== "" && value.length <= max ? value.trim() : undefined;
const linesOf = (value: unknown): string[] => (Array.isArray(value) ? value : []).flatMap(line => { const said = words(line, 600); return said === undefined ? [] : [said]; }).slice(0, 10);
const optionsOf = (value: unknown): FormOption[] => (Array.isArray(value) ? value : []).flatMap((entry): FormOption[] => {
 if (typeof entry !== "object" || entry === null) return [];
 const option = entry as Record<string, unknown>, id = words(option["value"], 200), label = words(option["label"], 400);
 return id === undefined || label === undefined ? [] : [{ value: id, label, ...(option["selected"] === true ? { selected: true } : {}) }];
}).slice(0, 100);
const num = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) ? value : undefined);

/** The raw list of fields an action carries: its `fields` (Code API 1.48, the registry's own `describe` list), or the `inputs` an earlier Code sent with a move (a list, or `{ fields }`). */
const listOf_ = (raw: unknown): unknown[] => (Array.isArray(raw) ? raw : typeof raw === "object" && raw !== null && Array.isArray((raw as { fields?: unknown }).fields) ? (raw as { fields: unknown[] }).fields : []);
export const rawFieldsOf = (action: object): unknown[] => { const sent = listOf_((action as { fields?: unknown }).fields); return sent.length > 0 ? sent : listOf_((action as { inputs?: unknown }).inputs); };

/** The form Code sent with an action, read tolerantly: a field this page cannot draw (an unknown kind or a malformed one) is left out, never drawn as a box that sends nothing. At most eight, as Code's spec holds. */
export const formFieldsOf = (action: object): FormField[] => readFields(rawFieldsOf(action));
/** The same reading for a list that did not come on an action (the fields a held confirm carries). */
export function readFields(raw: unknown): FormField[] {
 return listOf_(raw).flatMap((entry): FormField[] => {
  if (typeof entry !== "object" || entry === null) return [];
  const field = entry as Record<string, unknown>, id = words(field["id"], 64), label = words(field["label"], 400);
  if (id === undefined || label === undefined) return [];
  const base: FieldBase = { id, label, lines: linesOf(field["lines"]), ...(words(field["heading"], 120) === undefined ? {} : { heading: words(field["heading"], 120) }) };
  const required = field["required"] !== false;
  switch (field["kind"]) {
   case "text": return [{ ...base, kind: "text", required, ...(num(field["min"]) === undefined ? {} : { min: num(field["min"]) }), ...(num(field["max"]) === undefined ? {} : { max: num(field["max"]) }), ...(field["multiline"] === true ? { multiline: true } : {}), ...(typeof field["initial"] === "string" ? { initial: field["initial"] } : {}) }];
   case "tick": return [{ ...base, kind: "tick", required, ...(words(field["value"], 200) === undefined ? {} : { value: words(field["value"], 200) }) }];
   case "choice": {
    const options = optionsOf(field["options"]);
    // A choice with one option is one box to tick; ticking sends that option's value (the count the person saw, or "unchecked").
    // The field's own label is not lost: it heads the tick (as its legend) unless Code sent a heading or the two say the same.
    if (options.length === 1) return [{ ...base, kind: "tick", required, label: options[0]!.label, value: options[0]!.value, ...(base.heading === undefined && label !== options[0]!.label ? { heading: label } : {}) }];
    return options.length === 0 ? [] : [{ ...base, kind: "choice", required, options, ...(words(field["initial"], 200) === undefined ? {} : { initial: words(field["initial"], 200) }) }];
   }
   case "pick-many": case "pick_many": {
    const options = optionsOf(field["options"]);
    return options.length === 0 ? [] : [{ ...base, kind: "pick-many", options, min: num(field["min"]) ?? 0, max: num(field["max"]) ?? options.length }];
   }
   case "per-item": {
    const items = (Array.isArray(field["items"]) ? field["items"] : []).flatMap((item): Array<{ id: string; text: string; role?: string | undefined }> => {
     if (typeof item !== "object" || item === null) return [];
     const one = item as Record<string, unknown>, itemId = words(one["id"], 200), text = words(one["text"], 600);
     return itemId === undefined || text === undefined ? [] : [{ id: itemId, text, ...(words(one["role"], 40) === undefined ? {} : { role: words(one["role"], 40) }) }];
    }).slice(0, 20), choices = optionsOf(field["choices"]);
    return items.length === 0 || choices.length < 2 ? [] : [{ ...base, kind: "per-item", items, choices, noteMax: num(field["noteMax"]) ?? 500, ...(words(field["noteRequiredFor"], 40) === undefined ? {} : { noteRequiredFor: words(field["noteRequiredFor"], 40) }) }];
   }
   default: return [];
  }
 }).slice(0, MAX_FIELDS);
}

/** The answers a form starts with: a choice's `initial`, the options a pick-many starts ticked, a text's `initial`. */
export function initialAnswers(fields: readonly FormField[]): FormAnswers {
 const answers: FormAnswers = {};
 for (const field of fields) {
  if (field.kind === "choice" && field.initial !== undefined) answers[field.id] = field.initial;
  else if (field.kind === "text" && field.initial !== undefined) answers[field.id] = field.initial;
  else if (field.kind === "pick-many") answers[field.id] = field.options.filter(option => option.selected === true).map(option => option.value);
 }
 return answers;
}

const textOf = (answers: FormAnswers, id: string): string => { const said = answers[id]; return typeof said === "string" ? said.trim() : ""; };
const listOf = (answers: FormAnswers, id: string): string[] => { const said = answers[id]; return Array.isArray(said) ? said : []; };
const answerFirst = (field: FormField): string => field.missing ?? `Answer first: ${field.label}`;

/**
 * The values to send with the press, or what is still missing. Only the person's own answers are checked against what the spec itself says (required, at least, at most, the note an item needs); Code judges the press again. Nothing is sent until every
 * required input has an answer, and the missing one is said beside the button.
 */
export function checkForm(fields: readonly FormField[], answers: FormAnswers, ownReasonMin?: (field: FormField) => number | undefined): FormCheck {
 const values: FormValues = {};
 for (const field of fields) {
  switch (field.kind) {
   case "text": {
    const said = textOf(answers, field.id), least = field.min ?? ownReasonMin?.(field);
    if (field.required && said === "") return { missing: answerFirst(field) };
    if (said !== "" && least !== undefined && Array.from(said).length < least) return { missing: `Say a little more (at least ${String(least)} characters): ${field.label}` };
    if (said !== "") values[field.id] = said;
    break;
   }
   case "tick": {
    const ticked = answers[field.id] === "ticked";
    if (field.required && !ticked) return { missing: answerFirst(field) };
    if (ticked && field.value !== undefined) values[field.id] = field.value;
    break;
   }
   case "choice": {
    const picked = textOf(answers, field.id);
    if (field.required && picked === "") return { missing: answerFirst(field) };
    if (picked !== "") values[field.id] = picked;
    break;
   }
   case "pick-many": {
    const picked = field.options.map(option => option.value).filter(value => listOf(answers, field.id).includes(value));
    if (picked.length < field.min) return { missing: field.missing ?? `Pick at least ${String(field.min)}: ${field.label}` };
    values[field.id] = picked;
    break;
   }
   case "per-item": {
    for (const item of field.items) {
     const choice = textOf(answers, item.id), note = textOf(answers, `${item.id}#note`);
     if (choice === "") return { missing: field.missing ?? `Answer first: ${item.text}` };
     if (field.noteRequiredFor !== undefined && choice === field.noteRequiredFor && note === "") return { missing: `Say why: ${item.text}` };
     values[item.id] = choice;
     if (note !== "") values[`${item.id}#note`] = note;
    }
    break;
   }
  }
 }
 return { values };
}

/** The dialog's own title when it is not the label (Code API 1.48 `title` on an action): read tolerantly, since an older Code sends none. */
export const titleOf = (action: object): string | undefined => words((action as { title?: unknown }).title, 120);
