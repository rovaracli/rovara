import { trackFunnel } from "../funnel.js";
import { useEnvironment } from "../environment.js";
// AI-ALLOWANCE 1214: the company-wide banner about a new company's one-time Rovara AI allowance, at 80% used and when it is used up. An owner or admin sees the figures and the link to connect the
// company's own AI; a member is told who can. Nothing is drawn for a company with no allowance, under 80%, or when the read fails (never a guessed state).
import { Link } from "react-router";
import { Button as MantineButton } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { Banner } from "../design/Banner.js";
import { MantineAppearance } from "../design/MantineAppearance.js";
import { AI_ALLOWANCE_PATH, CONNECT_OWN_AI_LABEL, CONNECT_OWN_AI_PATH, allowanceBannerWords, allowanceDollars, readAllowance, type AllowanceRead } from "../api/ai-allowance.js";

export const ALLOWANCE_QUERY_KEY = ["org", "ai-allowance"] as const;

/** The banner for one read (drawn without fetching: tests and the shell share it). */
export function AllowanceBannerView({ read, admin }: { read: AllowanceRead; admin: boolean }) {
 const words = allowanceBannerWords(read, admin), { publicHelp } = useEnvironment();
 if (words === undefined) return null;
 return <MantineAppearance><div data-testid="allowance-banner" data-tone={words.tone}><Banner tone={words.tone} title={words.title} action={admin && read.state === "set" && read.agentsUse === undefined ? <MantineButton component={Link} to={CONNECT_OWN_AI_PATH} variant="default" size="sm">{CONNECT_OWN_AI_LABEL}</MantineButton> : undefined}>
  <p>{words.body}{publicHelp && <> <a href="/docs/quickstart#cost" target="_blank" rel="noopener noreferrer" onClick={() => trackFunnel("support_opened")}>Get help with spending</a></>}</p>
 </Banner></div></MantineAppearance>;
}

export function AllowanceBanner({ get, admin }: { get: (path: string, reader: { parse: (body: unknown) => AllowanceRead }) => Promise<AllowanceRead>; admin: boolean }) {
 const read = useQuery({ queryKey: ALLOWANCE_QUERY_KEY, queryFn: () => get(AI_ALLOWANCE_PATH, { parse: readAllowance }), retry: false, staleTime: 60_000 });
 return read.data === undefined ? null : <AllowanceBannerView read={read.data} admin={admin} />;
}

/** The line on Admin > Models and spending (owners and admins): what is used of the one-time allowance. Nothing for a company with none. */
export function AllowanceLineView({ read }: { read: AllowanceRead }) {
 if (read.state !== "set" || read.allowanceUsdMicros === undefined) return null;
 const total = allowanceDollars(read.allowanceUsdMicros);
 const used = read.spentMicros === undefined ? undefined : allowanceDollars(Math.min(read.spentMicros, read.allowanceUsdMicros));
 return <p data-testid="allowance-line" role="note">Rovara AI allowance: {used === undefined ? `${total} included, one time.` : `${used} of ${total} used (one time, not monthly).`}{read.agentsUse !== undefined ? (read.usedUp ? ` Used up. Your agents now use ${read.agentsUse}.` : "") : read.usedUp ? " Used up: connect your own AI key to continue." : read.warn ? " Connect your own AI key before it runs out." : ""}</p>;
}

export function AllowanceLine({ get }: { get: (path: string, reader: { parse: (body: unknown) => AllowanceRead }) => Promise<AllowanceRead> }) {
 const read = useQuery({ queryKey: ALLOWANCE_QUERY_KEY, queryFn: () => get(AI_ALLOWANCE_PATH, { parse: readAllowance }), retry: false, staleTime: 60_000 });
 return read.data === undefined ? null : <AllowanceLineView read={read.data} />;
}
