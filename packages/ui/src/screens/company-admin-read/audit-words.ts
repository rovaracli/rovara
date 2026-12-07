// The audit log's words for a person: an event name such as "company.engine_model_set" is shown as a sentence, and the raw name and id stay behind "Details".
// Nothing here comes from the server: a name this file does not know is turned into plain words, never hidden.
const KNOWN: Readonly<Record<string, string>> = {
 "company.rules.changed": "Changed the company rules",
 "company.rules.proposed": "Proposed a change to the company rules",
 "company.rules.withdrawn": "Withdrew a proposed change to the company rules",
 "company.budget.changed": "Changed the company's monthly limit",
 "company.budget.alert": "Warned owners and admins about the company's monthly limit",
 "company.task_limit.changed": "Changed a task limit",
 "company.invite.created": "Invited someone to the company",
 "company.invite.revoked": "Cancelled an invite",
 "company.signin_client.changed": "Changed how people sign in",
 "company.engine_model_set": "Chose an AI model for the company",
 "agent_ai.bedrock.connected": "Connected the company's Amazon Bedrock for agents",
 "agent_ai.bedrock.checked": "Checked the company's Amazon Bedrock for agents",
 "agent_ai.bedrock.recovered": "Recovered the company's Amazon Bedrock for agents",
 "agent_ai.bedrock.removed": "Removed the company's Amazon Bedrock for agents",
 "agent_ai.bedrock.rotated": "Replaced the key for the company's Amazon Bedrock for agents",
 "agent_ai.endpoint.connected": "Connected an AI endpoint for agents",
 "agent_ai.endpoint.removed": "Removed an AI endpoint for agents",
 "agent_ai.endpoint.rotated": "Replaced the key for an AI endpoint for agents",
 "agent_ai.source.changed": "Changed which AI source agents use",
 "learning_ai.key.connected": "Connected an AI key for learning",
 "learning_ai.key.removed": "Removed an AI key for learning",
 "learning_ai.key.rotated": "Replaced an AI key for learning",
 "learning_ai.vertex.connected": "Connected Google Vertex AI for learning",
 "learning_ai.vertex.removed": "Removed Google Vertex AI for learning",
 "learning_ai.vertex.rotated": "Replaced the key for Google Vertex AI for learning",
 "task.findings.accepted": "Accepted a task's blocking review findings",
 "pull_request.opened": "Opened a pull request",
 "pull_request.merged": "Merged a pull request",
 "pull_request.closed": "Closed a pull request",
};
const ACRONYMS: Readonly<Record<string, string>> = { pr: "pull request", ai: "AI", ci: "checks", id: "ID" };
/** A name like `company.engine_model_set` as one sentence: "Company engine model set". An unknown name is still readable. */
export function auditEventWords(action: string): string {
 const known = KNOWN[action.trim()];
 if (known !== undefined) return known;
 // A sentence already (spaces, no dots between letters): leave it as the server wrote it.
 if (/\s/u.test(action.trim())) return action.trim();
 const words = action.trim().split(/[._:-]+/u).filter(Boolean).map(word => ACRONYMS[word.toLowerCase()] ?? word.toLowerCase());
 if (words.length === 0) return action;
 const [first, ...rest] = words;
 return [first!.charAt(0).toUpperCase() + first!.slice(1), ...rest].join(" ");
}
/**
 * What the event was about, in words, or undefined when only an id is left: `task:aae6…` and `rules:company` mean nothing to a person, so they go behind Details.
 * A subject that is plain text (a project's name, a person's name) is kept.
 */
export function auditSubjectWords(subject: string): string | undefined {
 const text = subject.trim();
 if (text === "") return undefined;
 const kind = /^([a-z][a-z_]*):(.+)$/u.exec(text);
 if (kind === null) return text;
 const [, type] = kind;
 if (type === "rules") return "Company rules";
 if (type === "task") return "A task";
 if (type === "project") return kind[2]!;
 if (type === "invite") return "An invite";
 if (type === "member" || type === "person") return "A person";
 return undefined;
}
/** The result as one plain word: "ok", "— ok" and "recorded" are Done; "not confirmed" stays what it says. */
export function auditResultWords(outcome: string): string {
 const text = outcome.replace(/^[\s—–-]+/u, "").trim().toLowerCase();
 if (text === "" || text === "ok" || text === "recorded" || text === "success" || text === "succeeded") return "Done";
 if (text === "not confirmed") return "Not confirmed";
 if (text === "refused" || text === "denied" || text === "failed") return text.charAt(0).toUpperCase() + text.slice(1);
 return outcome.replace(/^[\s—–-]+/u, "").trim();
}
