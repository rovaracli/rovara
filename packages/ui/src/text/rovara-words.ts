/**
 * Code still stores some sentences in the old product name (a block reason kept in "AgentX" wording for old-CLI compatibility, and tasks stored before the rename). The app says "Rovara".
 * Only the exact, capitalised whole word "AgentX" is replaced; nothing else is touched. Display only.
 */
export const rovaraWords = (text: string): string => text.replace(/\bAgentX\b/gu, "Rovara");
