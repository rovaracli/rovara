import { spentWords } from "@agentx/contracts/web";
/** An amount of money in dollars, in the one wording every screen shares (to the cent, "under $0.01" for less). */
export function Money({ usd, estimated = false }: { usd: number; estimated?: boolean }) { const micros = Math.round(usd * 1_000_000);if (!Number.isFinite(usd) || usd < 0 || !Number.isSafeInteger(micros)) return <span>Unavailable</span>;return <span className="rv-money">{estimated ? "Estimated " : ""}{spentWords(micros)}</span>; }
