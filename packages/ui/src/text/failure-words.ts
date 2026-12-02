/** A served reason as a proper sentence: capital first letter and a full stop (Code's fixed reasons are lower case phrases). */
export function reasonSentence(reason: string): string {
 const text = reason.trim();
 if (text === "") return text;
 const capital = text.charAt(0).toUpperCase() + text.slice(1);
 return /[.!?]$/u.test(capital) ? capital : capital + ".";
}
