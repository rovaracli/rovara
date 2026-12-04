/**
 * Rovara Code's own sentences, made plain for a row or a card. Two things only, and nothing else about the sentence changes:
 * a kind word the row already shows is not said twice ("Needs you · Needs you: Review the plan" reads "Needs you · Review the plan"), and the engine's first person
 * ("I could not tell whether the tests ran") is said about Rovara ("Rovara could not tell whether the tests ran"), because the person is not talking to a character.
 */
const FIRST_PERSON: ReadonlyArray<readonly [RegExp, string]> = [
 [/\bI['’]m\b/gu, "Rovara is"],
 [/\bI['’]ve\b/gu, "Rovara has"],
 [/\bI['’]ll\b/gu, "Rovara will"],
 [/\bI['’]d\b/gu, "Rovara would"],
 [/\bI (?=[a-z])/gu, "Rovara "],
 [/\bI['’]/gu, "Rovara'"],
 [/\b[Mm]y own\b/gu, "its own"],
 [/\b[Mm]y (?=[a-z])/gu, "its "],
];
export function plainEngineText(text: string): string {
 // The app says "task", never "session" (a session is how Cloud keeps a task, not something the person starts or opens).
 let out = text.replace(/\bSessions\b/gu, "Tasks").replace(/\bsessions\b/gu, "tasks").replace(/\bSession\b/gu, "Task").replace(/\bsession\b/gu, "task");
 for (const [pattern, words] of FIRST_PERSON) out = out.replace(pattern, words);
 // "Rovara can't tell" starting a sentence stays capitalised: only "I" was replaced, so a leading "its" after a full stop is capitalised again.
 return out.replace(/(^|[.!?]\s+)its\b/gu, (_all, lead: string) => lead + "Its");
}
/** A status line under a kind word the row already shows: the repeated "<kind>:" at its start is dropped. */
export function withoutKindWord(kindWords: string, status: string): string {
 const lead = kindWords.trim().toLowerCase(), text = status.trim();
 if (lead === "" || !text.toLowerCase().startsWith(lead)) return plainEngineText(text);
 const rest = text.slice(lead.length);
 const stripped = /^\s*[:\-–—]\s*/u.exec(rest);
 return plainEngineText(stripped === null ? text : rest.slice(stripped[0].length) || text);
}
