/** The skill a link asked to open, from the link's own state (never the address): a name only, never anything else the state might hold. */
export const skillAsked = (state: unknown): string | undefined => (typeof state === "object" && state !== null && "skill" in state && typeof state.skill === "string" ? state.skill : undefined);
