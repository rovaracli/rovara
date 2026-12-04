/** Case-insensitive repository path rules. Folder rules include every descendant, at any depth. */
export declare const AI_INSTRUCTION_PATH_RULES: {
    readonly files: readonly ["AGENTS.md", "AGENTS.override.md", "AGENT.md", "CLAUDE.md", "CLAUDE.local.md", "GEMINI.md", "WARP.md", "SKILL.md", ".cursorrules", ".windsurfrules", ".clinerules", ".goosehints"];
    readonly paths: readonly [".github/copilot-instructions.md"];
    readonly folders: readonly [".cursor", ".claude", ".windsurf", ".clinerules", ".continue", ".agents", ".codex", ".openhands", ".kilocode", ".amazonq", ".kiro", ".gemini", ".roo", ".cline", ".trae", ".junie", ".rovara", ".github/instructions", ".github/prompts", ".github/chatmodes"];
};
/** Git paths use slashes. One leading ./ is accepted; backslashes are ordinary filename characters, never separators. Empty segments and traversal are rejected. */
export declare function isAiInstructionPath(path: string): boolean;
