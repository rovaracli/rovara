import { Button as MantineButton, Flex, Group, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "../../design/Button.js";
import { useDesktopControls } from "../../design/desktop-controls.js";
import { VisibleText } from "../../design/VisibleText.js";

/** A titled block of the page; the heading names the region for readers and tests. */
export function Section({ title, aside, children, label }: { title: string; aside?: ReactNode; children: ReactNode; label?: string }) {
 return <section className="rv-wsr-section" aria-label={label ?? title}><div className="rv-wsr-section-head"><h2>{title}</h2>{aside}</div>{children}</section>;
}

/** The lead of a page body: one heading and one plain paragraph. */
export function Intro({ title, children }: { title: string; children?: ReactNode }) {
 return <div className="rv-wsr-intro"><h2>{title}</h2>{children !== undefined && <p>{children}</p>}</div>;
}

/** 4e list rows: a bordered group with one row per item. */
export function Rows({ label, children }: { label: string; children: ReactNode }) {
 const { List } = useDesktopControls();
 return <List className="rv-wsr-rows" aria-label={label}>{children}</List>;
}
export function Row({ title, level = 3, detail, extra, side, children }: { title: ReactNode; level?: 2 | 3; detail?: ReactNode; extra?: ReactNode; side?: ReactNode; children?: ReactNode }) {
 const Heading = level === 2 ? "h2" : "h3";
 return <li className="rv-wsr-row"><div className="rv-wsr-row-line"><div className="rv-wsr-row-main"><Heading>{title}</Heading>{detail !== undefined && <p>{detail}</p>}{extra}</div>{side !== undefined && <div className="rv-wsr-row-side">{side}</div>}</div>{children}</li>;
}

/** Label and value pairs in the 4e key-value form. */
export function Facts({ children }: { children: ReactNode }) {
 return <dl className="rv-wsr-facts">{children}</dl>;
}
export function Fact({ label, children }: { label: string; children: ReactNode }) {
 return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

/** A bordered card. `attention` is the quiet amber outline for something that needs a person. */
export function Card({ title, chip, tone, children, level = 2 }: { title?: string; chip?: ReactNode; tone?: "attention"; children: ReactNode; level?: 2 | 3 }) {
 const { Panel } = useDesktopControls();
 const Heading = level === 2 ? "h2" : "h3";
 return <Panel className="rv-wsr-card" data-tone={tone}>{(title !== undefined || chip !== undefined) && <div className="rv-wsr-card-head">{title !== undefined && <Heading>{title}</Heading>}{chip}</div>}{children}</Panel>;
}

type Tone = "ok" | "attention" | "running" | "neutral";
const CHIP_ICONS = {
 ok: <path d="m3 8 3 3 7-7" />,
 attention: <><circle cx="8" cy="8" r="6" /><path d="M8 4.5v4M8 11v.2" /></>,
 running: <path d="M8 2a6 6 0 1 1-6 6" />,
 clock: <><circle cx="8" cy="8" r="6" /><path d="M8 4v4l2.5 1.5" /></>,
 dash: <path d="M5 8h6" />,
 box: <rect x="4" y="4" width="8" height="8" rx="1.5" />,
 stop: <><circle cx="8" cy="8" r="6" /><rect x="6" y="6" width="4" height="4" rx="0.5" /></>,
} as const;
/** The design system's chip look (same tokens and hues) for facts the shared status set does not name. Neutral chips are quiet grey. */
export function Chip({ tone = "neutral", icon, dashed = false, children }: { tone?: Tone; icon?: keyof typeof CHIP_ICONS; dashed?: boolean; children: string }) {
 const glyph = icon ?? (tone === "ok" ? "ok" : tone === "attention" ? "attention" : tone === "running" ? "running" : "clock");
 return <span className="rv-status-chip rv-wsr-chip" data-hue={tone === "neutral" ? undefined : tone} data-dashed={dashed || undefined}><svg className="rv-status-chip-icon" aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{CHIP_ICONS[glyph]}</svg>{children}</span>;
}

/** "HH:MM" of the successful read, shown as "Read from Rovara HH:MM". */
export function readClock(updatedAt: number): string | undefined {
 if (!Number.isFinite(updatedAt) || updatedAt <= 0) return undefined;
 // The viewer's own local time: no fixed locale or zone.
 return new Date(updatedAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
/** A served calendar date stays on its day; instants use a short date in the viewer's own zone ("12 Nov"; the year only when it is not this year). */
export function day(iso: string) {
 const at = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
 if (Number.isNaN(at.getTime())) return iso;
 return at.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(at.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
}
/** A served instant as short date and time in the viewer's own zone. */
export function dayTime(iso: string) {
 const at = new Date(iso);
 return Number.isNaN(at.getTime()) ? iso : day(iso) + ", " + at.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/**
 * The head of a wiki or skills page, inside the project page's one frame (the host draws the name, tabs and pills). It holds only what the page adds: a "Back to Wiki" link on a page below the wiki's list, and one quiet line of facts.
 * No breadcrumb, no tab row and no read time ("Read from Rovara 11:20" was an internal note).
 */
export function Header({ trail, meta }: { trail: readonly string[]; meta?: string }) {
 // The link is drawn with the page itself (`meta` is only given once the page is read); a page that is not there, or not readable, has its own "Back to Wiki" in its held or error block.
 const below = trail[0] === "Wiki" && trail.length > 1 && meta !== undefined;
 if (!below && (meta === undefined || meta === "")) return <></>;
 return <Stack gap={4}>
  {below && <MantineButton component={Link} to="?tab=wiki" variant="subtle" size="compact-sm" w="fit-content">Back to Wiki</MantineButton>}
  {meta !== undefined && meta !== "" && <Text size="sm" c="dimmed">{meta}</Text>}
 </Stack>;
}

/** A page lead: heading and one plain paragraph on the left, quiet links on the right (the board's head row). */
export function HeadRow({ title, text, actions }: { title: string; text?: string; actions?: ReactNode }) {
 return <Group justify="space-between" align="flex-start" gap="md">
  <Stack className="rv-wsr-intro" flex="1 1 320px" maw="65ch" gap="xs"><h2>{title}</h2>{text !== undefined && <p>{text}</p>}</Stack>
  {actions !== undefined && <Group gap="sm" className="rv-wsr-actions">{actions}</Group>}
 </Group>;
}
/** The main column with its side rail (the board's two-column read). */
export function Two({ children, rail }: { children: ReactNode; rail: ReactNode }) {
 const wide = useMediaQuery("(min-width: 1151px)", false, { getInitialValueInEffect: false });
 return <Flex direction={wide ? "row" : "column"} gap="lg">
  <Stack className="rv-wsr-main" gap="lg" miw={0} flex={wide ? 1 : undefined}>{children}</Stack>
  <Stack component="aside" w={wide ? "clamp(245px, 28%, 330px)" : undefined} gap="lg" miw={0}>{rail}</Stack>
 </Flex>;
}
export function RailCard({ title, children }: { title: string; children: ReactNode }) {
 return <section className="rv-wsr-railcard" aria-label={title}><h2>{title}</h2><div className="rv-wsr-card">{children}</div></section>;
}

/** The 4e error block: full outline, what happened, what is safe, what to do, one recovery button and a copyable reference. */
export function ErrorBlock({ code, happened, onRetry, busy, title = "Rovara couldn't read this page", safe = "Nothing was changed. Your work and saved settings are kept.", todo = "Load the page again. If it still cannot be read, ask a project maintainer." }: { code: string; happened: string; onRetry: () => void; busy: boolean; title?: string; safe?: string; todo?: string }) {
 const [copied, setCopied] = useState(false);
 return <section className="rv-wsr-error" role="alert" aria-labelledby={code + "-title"}>
  <h2 id={code + "-title"}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="6.5" /><path d="M8 4.5v4M8 11v.2" /></svg>{title}</h2>
  <dl>
   <div><dt>What happened</dt><dd>{happened}</dd></div>
   <div><dt>What is safe</dt><dd>{safe}</dd></div>
   <div><dt>What to do</dt><dd>{todo}</dd></div>
  </dl>
  <div className="rv-wsr-recovery"><Button variant="primary" busy={busy} onClick={onRetry}>Load again</Button>
   <span className="rv-wsr-reference"><span>Ref <code>{code}</code></span><span aria-hidden="true">·</span><Button variant="quiet" aria-label="Copy reference" onClick={() => { void navigator.clipboard?.writeText(code).then(() => { setCopied(true); }, () => undefined); }}>{copied ? "Copied" : "Copy"}</Button></span>
  </div>
 </section>;
}

/** The board's stale form: the kept page, with one line saying when it was last read. */
export function StaleLine({ at }: { at: string | undefined }) {
 return <p className="rv-wsr-stale" role="status"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M8 2a6 6 0 1 1-6 6" /></svg>{at === undefined ? "Reconnecting" : "Updated " + at + " · Reconnecting"}</p>;
}

/** Access ended: the 4e error block with its own reference. The project's frame is the host's and keeps no project name. `bare` is kept for a block nested inside a page (it looks the same now that the frame is the host's). */
export function AccessEnded({ onRetry, busy = false }: { onRetry: () => void; busy?: boolean; bare?: boolean }) {
 return <ErrorBlock code="WIKI-ACCESS-ENDED" title="Access ended" happened="Your access to this project ended. Nothing from it is shown." safe="Nothing was changed. Nothing from this project stays on this page." todo="Ask a project maintainer to add you again, then load the page again." busy={busy} onRetry={onRetry} />;
}

/** A held read: Rovara has no answer to show, so it says so once and offers a way back. */
export function HeldLine({ children, back }: { children: ReactNode; back?: { label: string; href: string } }) {
 return <div className="rv-wsr-held" role="status"><p>{children}</p>{back !== undefined && <Link className="rv-button rv-button-secondary" to={back.href}>{back.label}</Link>}</div>;
}

export function Notice({ children, role }: { children: ReactNode; role?: "status" | "alert" }) {
 return <p className="rv-wsr-line" {...(role === undefined ? {} : { role })}>{children}</p>;
}

export function Loading({ children }: { children: ReactNode }) {
 return <div className="rv-wsr-loading"><p role="status" className="rv-wsr-loading-line"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M8 2a6 6 0 1 1-6 6" /></svg>{children}</p>
  <div aria-hidden="true" className="rv-wsr-skeleton-rows"><span className="rv-skeleton" /><span className="rv-skeleton" /><span className="rv-skeleton" /></div></div>;
}

export { VisibleText };
