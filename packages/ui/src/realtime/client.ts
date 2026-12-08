import { ChangesFeedPageReaderSchema, RealtimeNoticeReaderSchema, RealtimeTokenResponseReaderSchema, parseRealtimeChannel, sessionChannel, SessionIdSchema, type RealtimeNotice, type OrgId } from "@agentx/contracts/web";
import { REALTIME_BACKOFF_MS, REALTIME_REFRESH_BEFORE_SECONDS } from "../constants.js";
import type { AppHost, RealtimeSocket } from "../host.js";
import { ApiError } from "../api/errors.js";
/** While a server offers no live updates (its token route answers 404), how often the screen reads itself again instead. Only while the page is in view: see `pageHidden`. */
export const REALTIME_OFF_REFRESH_MS = 60_000;
/** A page in a hidden tab makes no reads of its own (beta 2026-12-08: every tab left open all day invalidated every query on this timer, around the clock, and tripped API Gateway's throttle in front of Code). Without a document (tests, a server render) the page counts as in view. */
const pageHidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
/** The longest random delay a tab adds to the start of its refresh timer, so the tabs and users of one deployment do not all read in the same second (the ticks of a minute's period land spread over a further half minute). */
export const REALTIME_OFF_JITTER_MS = 30_000;
/** A connection attempt made this recently is still under way: `wake()` leaves it alone (a task page woke its client in the same moment it started, so every page load asked for the live token twice). */
export const REALTIME_WAKE_GRACE_MS = 2_000;
/** This tab's own offset: chosen once per page load, kept for every screen of it. */
const tabOffset = new WeakMap<AppHost, number>();
const offsetOf = (host: AppHost) => { let offset = tabOffset.get(host);if (offset === undefined) { offset = Math.floor(Math.random() * REALTIME_OFF_JITTER_MS);tabOffset.set(host, offset); }return offset; };
/** Hosts whose page was loaded from an older build than the server now serves: their screens stop reading on a timer (the page says to reload; see `shell/VersionBanner.tsx`). */
const staleApps = new WeakSet<AppHost>();
const staleListeners = new WeakMap<AppHost, Set<() => void>>();
export function markAppStale(host: AppHost): void { if (staleApps.has(host)) return;staleApps.add(host);for (const listener of staleListeners.get(host) ?? []) listener(); }
export const appIsStale = (host: AppHost): boolean => staleApps.has(host);
export function onAppStale(host: AppHost, listener: () => void): () => void { let set = staleListeners.get(host);if (set === undefined) staleListeners.set(host, set = new Set());set.add(listener);return () => { set.delete(listener); }; }
/** Hosts whose token route said "not found" (no live updates): later screens of the same page load go straight to reading again now and then, and never ask a second time. A reload asks again. */
const withoutLiveUpdates = new WeakSet<AppHost>();
export function createRealtimeClient(host: AppHost, options: { onNotice: (notice: RealtimeNotice) => void; onStatus: (status: string) => void; /** Read everything shown again: a missed change feed, or a failed catch-up. */ onReset?: () => void; /** One tick of a server without live updates: the screen reads its few cheap reads (`invalidator.tick`). Without it a tick is `onReset`. */ onTick?: () => void }) {
 let running = false, generation = 0, attempt = 0, socket: RealtimeSocket | undefined, token = "", org: OrgId | undefined, ready = false, cursor: string | undefined;
 let retryTimer: ReturnType<typeof setTimeout> | undefined, refreshTimer: ReturnType<typeof setTimeout> | undefined, aliveTimer: ReturnType<typeof setTimeout> | undefined, offTimer: ReturnType<typeof setInterval> | undefined;
 let timeout = 300_000, serial = 0, startedAt = Number.NEGATIVE_INFINITY, offStart: ReturnType<typeof setTimeout> | undefined;
 const sessions = new Set<string>(), subscriptions = new Map<string, string>(), revisions = new Map<string, number>(), seen = new Set<string>();
 let cleanup: Array<() => void> = [];
 function disconnect() { for (const remove of cleanup) remove();cleanup = [];clearTimeout(refreshTimer);clearTimeout(aliveTimer);socket?.close();socket = undefined;ready = false;subscriptions.clear(); }
 function retry() { if (!running) return;startedAt = Number.NEGATIVE_INFINITY;generation++;disconnect();options.onStatus("reconnecting");clearTimeout(retryTimer);retryTimer = setTimeout(() => { void connect(); }, REALTIME_BACKOFF_MS[Math.min(attempt++, REALTIME_BACKOFF_MS.length - 1)]); }
 // No live updates here (the token route is not found): stop asking, say "off" rather than "reconnecting", and keep the screen fresh by reading it again now and then.
 // A tick that falls in a hidden tab reads nothing; the one read it skipped is made once, when the page comes back into view (a tab left open reads nothing while nobody looks at it).
 let skipped = false, watching = false;
 // An app page older than the server's build reads nothing on a timer either: it says "reload" (shell/VersionBanner.tsx) and the reads wait for that.
 const read = () => { (options.onTick ?? options.onReset)?.(); };
 const tick = () => { if (!running || appIsStale(host)) return;if (pageHidden()) { skipped = true;return; }skipped = false;read(); };
 // The read made on return starts the next full period: the old timer's next tick could fall a moment later and read the same screen twice.
 const back = () => { if (!running || !skipped || pageHidden() || appIsStale(host)) return;skipped = false;read();clearTimeout(offStart);offStart = undefined;clearInterval(offTimer);offTimer = setInterval(tick, REALTIME_OFF_REFRESH_MS); };
 function unwatch() { skipped = false;if (!watching) return;watching = false;document.removeEventListener("visibilitychange", back); }
 function off() {
 if (!running) return;generation++;disconnect();clearTimeout(retryTimer);options.onStatus("off");clearTimeout(offStart);clearInterval(offTimer);
 if (!watching && typeof document !== "undefined") { watching = true;document.addEventListener("visibilitychange", back); }
 // The period starts after this tab's own offset (0 to 30 s), so tabs that were opened together do not tick together.
 offStart = setTimeout(() => { offStart = undefined;offTimer = setInterval(tick, REALTIME_OFF_REFRESH_MS); }, offsetOf(host));
 }
 function alive() { clearTimeout(aliveTimer);aliveTimer = setTimeout(retry, timeout); }
 function emit(value: unknown) {
 const parsed = RealtimeNoticeReaderSchema.safeParse(value);if (!parsed.success || parsed.data.type === "unknown") return;
 const notice = parsed.data as RealtimeNotice;
 if ("revision" in notice) { const key = "sessionId" in notice ? notice.sessionId : "home";if ((revisions.get(key) ?? -1) >= notice.revision) return;revisions.set(key, notice.revision); }
 options.onNotice(notice);
 }
 async function catchUp(version: number) {
 try { for (let count = 0; count < 100 && running && generation === version; count++) {
 const response = await host.transport.request({ method: "GET", path: "/v1/app/changes" + (cursor === undefined ? "" : "?since=" + encodeURIComponent(cursor)) });
 if (!running || generation !== version || response.status !== 200) return;
 const page = ChangesFeedPageReaderSchema.parse(response.body);if (page.reset === true) options.onReset?.();
 for (const notice of page.notices) if (!seen.has(notice.sk)) { seen.add(notice.sk);emit(notice); }
 const previous = cursor;cursor = page.next;if (page.notices.length === 0 || previous === cursor) return;
 } } catch { options.onReset?.(); }
 }
 function subscribe(channel: string) { if (!ready || subscriptions.has(channel)) return;const id = String(++serial);subscriptions.set(channel, id);socket?.send(JSON.stringify({ type: "subscribe", id, channel, authorization: { Authorization: token } })); }
 async function connect() {
 if (!running) return;const version = ++generation;startedAt = Date.now();disconnect();
 if (withoutLiveUpdates.has(host)) { off();return; }
 try {
 const answer = RealtimeTokenResponseReaderSchema.parse(await host.realtimeToken());if (!running || version !== generation) return;
 const endpoint = new URL(answer.endpoint), user = parseRealtimeChannel(answer.channels.user);const remaining = Date.parse(answer.expiresAt) - Date.now() - REALTIME_REFRESH_BEFORE_SECONDS * 1000;
 if (endpoint.protocol !== "wss:" || endpoint.search || endpoint.hash || endpoint.username || endpoint.password || user?.kind !== "user" || remaining <= 0) throw new Error("Invalid connection");
 token = answer.token;org = ("org_" + user.orgBody);
 const header = JSON.stringify({ Authorization: token, host: endpoint.host.replace(".appsync-realtime-api.", ".appsync-api.") });
 const encoded = btoa(header).replace(/\+/gu, "-").replace(/\//gu, "_").replace(/=+$/u, "");
 socket = host.openSocket(endpoint.href, ["aws-appsync-event-ws", "header-" + encoded]);
 cleanup.push(socket.onOpen(() => { socket?.send(JSON.stringify({ type: "connection_init" }));timeout = 10_000;alive(); }), socket.onError(retry), socket.onClose(retry), socket.onMessage(data => {
 if (!running || generation !== version || typeof data !== "string") return;
 try { const frame = JSON.parse(data) as { type?: string; id?: string; event?: unknown; connectionTimeoutMs?: number };
 if (frame.type === "connection_ack") { ready = true;attempt = 0;timeout = typeof frame.connectionTimeoutMs === "number" && frame.connectionTimeoutMs > 0 ? frame.connectionTimeoutMs : 300_000;alive();options.onStatus("online");subscribe(answer.channels.user);for (const channel of Object.values(answer.channels.projects)) { const parsed = parseRealtimeChannel(channel);if (parsed?.kind === "project" && parsed.orgBody === user.orgBody) subscribe(channel); }for (const id of sessions) subscribe(sessionChannel("org_" + user.orgBody, id));void catchUp(version); }
 else if (frame.type === "ka") alive();
 else if (frame.type === "data" && [...subscriptions.values()].includes(frame.id ?? "") && Array.isArray(frame.event)) for (const item of frame.event) { try { if (typeof item === "string") emit(JSON.parse(item)); } catch { /* malformed notice */ } }
 else if (frame.type === "connection_error") retry();
 } catch { /* malformed frame */ }
 }));
 refreshTimer = setTimeout(() => { void connect(); }, remaining);
 } catch (error) { if (running && generation === version) { startedAt = Number.NEGATIVE_INFINITY;if (error instanceof ApiError && error.status === 404) { withoutLiveUpdates.add(host);off(); } else retry(); } }
 }
 return {
 start() { if (running) return;running = true;options.onStatus("connecting");void connect(); },
 stop() { running = false;generation++;clearTimeout(retryTimer);clearTimeout(offStart);offStart = undefined;clearInterval(offTimer);offTimer = undefined;unwatch();disconnect();sessions.clear();seen.clear();revisions.clear();token = "";org = undefined; },
 /** The page came back to view, or the network came back: a connection that is not up is tried again now instead of after its backoff (a hidden tab's timers run late and its socket may have died unnoticed). */
 wake() { if (!running || ready || withoutLiveUpdates.has(host) || Date.now() - startedAt < REALTIME_WAKE_GRACE_MS) return;attempt = 0;clearTimeout(retryTimer);void connect(); },
 subscribeSession(id: string) { if (!SessionIdSchema.safeParse(id).success) return;sessions.add(id);if (org !== undefined) subscribe(sessionChannel(org, id)); },
 unsubscribeSession(id: string) { if (!SessionIdSchema.safeParse(id).success) return;sessions.delete(id);if (org === undefined) return;const channel = sessionChannel(org, id), subscription = subscriptions.get(channel);if (subscription !== undefined) { socket?.send(JSON.stringify({ type: "unsubscribe", id: subscription }));subscriptions.delete(channel); } },
 };
}
