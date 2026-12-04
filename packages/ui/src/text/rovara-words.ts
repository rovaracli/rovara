/**
 * Code still stores some sentences in the old product name (a block reason kept in "AgentX" wording for old-CLI compatibility, and tasks stored before the rename). The app says "Rovara".
 * Only the exact, capitalised whole word "AgentX" is replaced; nothing else is touched. Display only.
 *
 * Code also stores one block reason in older wordings that used jargon ("candidate checks"): a task blocked before the plain wording keeps what it stored, and is shown the present sentence.
 * Only the exact old sentences are read this way (with or without the full stop), never a longer text that mentions them.
 */
export const CHECKS_NOT_PASSED_WORDS = "Some checks failed or couldn't be run.";
const OLD_CHECKS_NOT_PASSED = new Set(["the candidate checks failed or have unknown results", "candidate checks failed or have unknown results"]);
export const rovaraWords = (text: string): string => {
 const said = text.replace(/\bAgentX\b/gu, "Rovara");
 return OLD_CHECKS_NOT_PASSED.has(said.trim().replace(/\.$/u, "").toLowerCase()) ? CHECKS_NOT_PASSED_WORDS : said;
};
