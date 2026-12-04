// AI for coding (AI-STORES V3-5b): the company's Coding AI as ONE list of sources, the same pattern as "AI your app uses (for testing)": a status line for each source, one provider picker,
// and the one form that source needs. Rovara's agents use it to write, review and test code in every project. Sources: AWS Bedrock, Anthropic, OpenAI, OpenRouter, Google
// AI Studio, Google Vertex AI, and an OpenAI-compatible address (LiteLLM and others). Gemini and Vertex serve lessons only for now (agents can't run on them yet: V3-6).
// The forms are the existing ones (keys with their held-change handling, Vertex, the address, Bedrock); nothing about how a change is saved moves.
import { useState } from "react";
import { Link } from "react-router";
import { AGENT_AI_PATH, readAgentAi } from "../../../api/admin-agent-ai.js";
import { LEARNING_AI_PATH, readLearningAi, type LearningAiRead } from "../../../api/admin-learning-ai.js";
import { Select } from "../../../design/Select.js";
import { VisibleText } from "../../../design/VisibleText.js";
import { BedrockConnection } from "../ai-spending/BedrockConnection.js";
import { useAdminRead } from "../models/read.js";
import { Endpoint } from "../agent-ai/AgentAiScreen.js";
import { PROVIDER_OPTIONS, type ProviderChoice } from "../product-ai/ProjectProviders.js";
import { CompanyKeyConnections, type CodingKeyChoice } from "./LearningAiScreen.js";

type Row = { value: ProviderChoice; source: string; status: string; usedFor: string };
const LESSONS_ONLY = "Lessons only for now";
const AGENTS = "Agents and lessons";

function statusOf(connected: boolean | null, refused: boolean): string {
 return connected === null ? "Can't tell right now" : connected ? (refused ? "Refused: replace the key" : "Connected") : "Not connected";
}

export function CodingAiSources() {
 const keys = useAdminRead("learning-ai", LEARNING_AI_PATH, { parse: readLearningAi }, { stable: true });
 const agent = useAdminRead("agent-connection", AGENT_AI_PATH, { parse: readAgentAi });
 const [picked, setPicked] = useState<ProviderChoice>();
 const learning: LearningAiRead | undefined = keys.data;
 const endpointListed = agent.data?.listed.includes("custom_endpoint") === true && agent.data.keysRevision !== null;
 const rows: Row[] = [
  // Bedrock is chosen as a source only once its role is connected, so the agent-AI read says whether it is (the form below holds its own, fuller state).
  { value: "bedrock", source: "AWS Bedrock (your AWS account)", status: statusOf(agent.data === undefined ? null : agent.data.available.bedrock_byo, false), usedFor: AGENTS },
  ...(["anthropic", "openai", "openrouter"] as const).filter(p => learning === undefined || learning.listed.includes(p)).map((p): Row => ({ value: p, source: PROVIDER_OPTIONS.find(o => o.value === p)!.label, status: statusOf(learning === undefined ? null : learning.accounts[p].connected, learning?.accounts[p].refusedAt !== undefined), usedFor: p === "anthropic" ? `${AGENTS} (hosted learning needs Anthropic)` : AGENTS })),
  { value: "gemini", source: "Google AI Studio (API key)", status: statusOf(learning === undefined ? null : learning.accounts.gemini.connected, learning?.accounts.gemini.refusedAt !== undefined), usedFor: LESSONS_ONLY },
  { value: "vertex", source: "Vertex AI (your Google Cloud project)", status: statusOf(learning === undefined ? null : learning.vertex.connected, learning?.vertex.refusedAt !== undefined), usedFor: LESSONS_ONLY },
  ...(endpointListed ? [{ value: "endpoint" as const, source: "Another OpenAI-compatible address (LiteLLM and others)", status: statusOf(agent.data?.endpointConnected ?? null, false), usedFor: AGENTS }] : []),
 ];
 const choice = picked ?? rows.find(r => r.status === "Connected" || r.status.startsWith("Refused"))?.value ?? "anthropic";
 const keyChoice: CodingKeyChoice = choice === "bedrock" || choice === "endpoint" ? "none" : choice;
 return <section aria-label="AI for coding">
  <h3>AI for coding</h3>
  <p>Rovara's agents use this to write, review and test code in every project. Connect your own AI here; Rovara's own AI needs no key and is chosen in the source order. These sources are never used for your projects' own AI calls: that is <Link to="/app/admin/product-ai">AI your app uses (for testing)</Link>.</p>
  {/* A list, not a table: it has to fit a dialog about 500 px wide, and each source says its status and what it is used for in a few words. */}
  <ul aria-label="Coding AI sources" style={{ listStyle: "none", margin: 0, padding: 0 }}>
   {rows.map(row => <li key={row.value} data-source={row.value} style={{ padding: "8px 0", borderBottom: "1px solid var(--rv-border)" }}>
    <strong>{row.source}</strong>: <span data-testid={`source-status-${row.value}`}>{row.status}</span>
    <br /><small data-testid={`source-used-${row.value}`}><VisibleText text={row.usedFor === LESSONS_ONLY ? (learning?.lessonsOnlyWords ?? "Lessons only for now. Rovara's agents can't run on this yet.") : row.usedFor} /></small>
   </li>)}
  </ul>
 <Select label="AI provider" value={choice} onValueChange={value => { setPicked(rows.find(r => r.value === value)?.value ?? "anthropic"); }} options={rows.map(row => ({ value: row.value, label: PROVIDER_OPTIONS.find(o => o.value === row.value)?.label ?? row.source }))} />
  {choice === "bedrock" && <BedrockConnection />}
  {choice === "endpoint" && agent.data !== undefined && agent.data.keysRevision !== null && <Endpoint key={agent.data.keysRevision} settings={agent.data} reload={() => { void agent.refetch(); }} />}
  <CompanyKeyConnections introduced={false} choice={keyChoice} />
 </section>;
}
