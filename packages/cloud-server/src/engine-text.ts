// Words the engine (Rovara Code) sends for a person to read are SHOWN, not checked against a copy of Code's wording. Cloud keeps no list of Code's sentences or end words for display:
// it checks only the shape and the safety of the text (a string, no control or format character, a length cap), so a Code wording change can never blank a page.
// The text is plain text: it is returned as a JSON string and the website draws it as text (React escapes it; nothing is ever put into HTML here), so markup in it is inert.

/** The longest sentence of Code's that is passed on; a longer one is cut at this length with an ellipsis (never refused). */
export const ENGINE_TEXT_MAX = 400;
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/** Code's sentence as plain display text: one line (new lines become spaces), no control or format character, trimmed, cut to `max` characters. undefined when nothing readable is left or it is not a string. */
export function engineText(value: unknown, max: number = ENGINE_TEXT_MAX): string | undefined {
  if (typeof value !== "string") return undefined;
  const clean = value.replace(/[\r\n\t\u2028\u2029]+/gu, " ").replace(UNSAFE, "").replace(/ {2,}/gu, " ").trim();
  if (clean === "") return undefined;
  const characters = [...clean];
  return characters.length <= max ? clean : `${characters.slice(0, max - 1).join("").trimEnd()}…`;
}

/** A machine word of Code's (an end word, a state): only its SHAPE is read, never its membership of a list. */
export const ENGINE_WORD = /^[a-z][a-z0-9_]{0,39}$/u;
/** A machine code of Code's refusal (FORBIDDEN, BUDGET_EXCEEDED): shape only. */
export const ENGINE_CODE = /^[A-Z][A-Z0-9_]{0,63}$/u;
