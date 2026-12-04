// "AI your app uses (for testing)": the seven providers a project can connect, in the order the picker and the list show them, and what a project's read says about each.
// One table drives the list's columns, the picker's choices and the last-tested line, so the three can't disagree.
import type { KeyTest, ProductAiRead, TestedProvider } from "../../../api/admin-product-ai.js";

/** `gemini` is Google AI Studio (the store's own name for it). */
export type ProviderId = TestedProvider;
export interface ProviderInfo {
  id: ProviderId;
  /** The short name used in the list and in sentences. */
  name: string;
  /** What the picker says about it: what you need before you start. */
  need: string;
  /** Only a company admin can connect it. */
  adminOnly?: true;
  /** Where to make a new key, for the providers that use a pasted key. */
  console?: { label: string; href: string };
}
export const AI_PROVIDERS: readonly ProviderInfo[] = [
  { id: "bedrock", name: "AWS Bedrock", need: "Your own AWS account. An AWS admin runs one setup command." },
  { id: "anthropic", name: "Anthropic", need: "An Anthropic API key.", console: { label: "Open Anthropic console", href: "https://console.anthropic.com/settings/keys" } },
  { id: "openai", name: "OpenAI", need: "An OpenAI API key.", console: { label: "Open OpenAI console", href: "https://platform.openai.com/api-keys" } },
  { id: "openrouter", name: "OpenRouter", need: "An OpenRouter API key.", console: { label: "Open OpenRouter console", href: "https://openrouter.ai/keys" } },
  { id: "gemini", name: "Google AI Studio", need: "A Google AI Studio API key.", console: { label: "Open Google AI Studio", href: "https://aistudio.google.com/apikey" } },
  { id: "vertex", name: "Google Vertex AI", need: "Your Google Cloud project. About 10 minutes in Cloud Shell." },
  { id: "endpoint", name: "Another OpenAI-compatible address", need: "LiteLLM and others. A public https address and its key. Company admins only.", adminOnly: true },
] as const;
/** The list's column heading for each provider (the picker's long name for the last one does not fit a column). */
export const COLUMN_NAME: Readonly<Record<ProviderId, string>> = { bedrock: "Bedrock", anthropic: "Anthropic", openai: "OpenAI", openrouter: "OpenRouter", gemini: "AI Studio", vertex: "Vertex AI", endpoint: "Other address" };
export const providerName = (id: ProviderId): string => AI_PROVIDERS.find(p => p.id === id)!.name;

/** What one provider's read says. `connected: null` is a status that could not be read (never "not connected" by guess). */
export interface ProviderState { connected: boolean | null; refusedAt?: number; changedAt?: number; test?: KeyTest }
export type ProviderStates = Record<ProviderId, ProviderState>;
const opt = <K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } => (value === undefined ? {} : ({ [key]: value } as { [P in K]?: V }));
/** All seven providers' status from one project's read. A Bedrock role Cloud checked before the last-test record existed counts as tested and accepted at that time. */
export function providerStates(data: ProductAiRead, unreadable: { gemini?: boolean; vertex?: boolean } = {}): ProviderStates {
  const b = data.bedrock;
  const one = (connected: boolean | null, refusedAt: number | undefined, changedAt: number | undefined, test: KeyTest | undefined): ProviderState => ({ connected, ...opt("refusedAt", refusedAt), ...opt("changedAt", changedAt), ...opt("test", test) });
  return {
    bedrock: one(b.connected, b.refusedAt, b.connectedAt, data.tests.bedrock ?? (b.connected && b.checkedAt !== undefined ? { at: b.checkedAt, result: "accepted" } : undefined)),
    anthropic: one(data.providers.anthropic.connected, data.providers.anthropic.refusedAt, data.providers.anthropic.updatedAt, data.tests.anthropic),
    openai: one(data.providers.openai.connected, data.providers.openai.refusedAt, data.providers.openai.updatedAt, data.tests.openai),
    openrouter: one(data.providers.openrouter.connected, data.providers.openrouter.refusedAt, data.providers.openrouter.updatedAt, data.tests.openrouter),
    gemini: one(unreadable.gemini === true ? null : data.key.connected, data.key.refusedAt, data.key.updatedAt, data.tests.gemini),
    vertex: one(unreadable.vertex === true ? null : data.vertex.connected, data.vertex.refusedAt, data.vertex.updatedAt, data.tests.vertex),
    endpoint: one(data.providers.endpoint.connected, data.providers.endpoint.refusedAt, data.providers.endpoint.updatedAt, data.tests.endpoint),
  };
}
export const connectedIds = (states: ProviderStates): ProviderId[] => AI_PROVIDERS.filter(p => states[p.id].connected === true).map(p => p.id);
export const refusedIds = (states: ProviderStates): ProviderId[] => AI_PROVIDERS.filter(p => states[p.id].refusedAt !== undefined).map(p => p.id);
