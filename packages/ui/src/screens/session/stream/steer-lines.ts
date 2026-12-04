/**
 * A person's message to the agent (a steer) reaches the agent as a plain user message, so the activity feed cannot tell it from Rovara's own prompts by the event alone.
 * The session's messages know who wrote it: a user message in the feed that is one of those messages reads "You told the agent: ..." (or "<Name> told the agent: ..."),
 * with the person's own words shown as they wrote them. Every other user message is Rovara's own prompt and keeps its plain line.
 */
export interface SteerSource { kind: string; text: string; author: { developerId: string; name: string }; deletedAt?: string | undefined }
export interface SteerLine { you: boolean; name: string; text: string }
export type SteerLookup = (activityText: string) => SteerLine | undefined;
/** Long enough that a steer quoted inside a longer prompt is not a coincidence. */
const QUOTED_MIN = 20;
export function steerLookup(messages: readonly SteerSource[], viewer: string | undefined): SteerLookup {
 const steers = messages.filter(message => message.kind === "steer" && message.deletedAt === undefined && message.text.trim() !== "");
 if (steers.length === 0) return () => undefined;
 return activityText => {
  const said = activityText.trim();
  const found = steers.find(message => message.text.trim() === said) ?? steers.find(message => message.text.trim().length >= QUOTED_MIN && said.includes(message.text.trim()));
  return found === undefined ? undefined : { you: viewer !== undefined && found.author.developerId === viewer, name: found.author.name, text: found.text.trim() };
 };
}
export const steerLead = (line: SteerLine): string => (line.you ? "You" : line.name) + " told the agent:";
