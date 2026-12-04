export const EVAL_TELEMETRY_HOSTS = Object.freeze([
    { id: "sentry.io", domains: ["sentry.io"] },
    { id: "posthog.com", domains: ["posthog.com"] },
    { id: "datadoghq.com", domains: ["datadoghq.com", "datadoghq.eu"] },
    { id: "segment.io", domains: ["segment.io", "segment.com"] },
    { id: "mixpanel.com", domains: ["mixpanel.com"] },
    { id: "amplitude.com", domains: ["amplitude.com"] },
    { id: "honeycomb.io", domains: ["honeycomb.io"] },
    { id: "newrelic.com", domains: ["newrelic.com", "nr-data.net"] },
    { id: "grafana.net", domains: ["grafana.net"] },
    { id: "bugsnag.com", domains: ["bugsnag.com"] },
    { id: "rollbar.com", domains: ["rollbar.com"] },
    { id: "google-analytics.com", domains: ["google-analytics.com"] },
].map((entry) => Object.freeze({ id: entry.id, domains: Object.freeze([...entry.domains]) })));
/** The most entries one run's result names. */
export const EVAL_TELEMETRY_NAMES_MAX = EVAL_TELEMETRY_HOSTS.length;
const BY_ID = new Set(EVAL_TELEMETRY_HOSTS.map((entry) => entry.id));
/** Whether a text is one of the fixed list's entry names (what a result may carry). */
export const isEvalTelemetryId = (value) => typeof value === "string" && BY_ID.has(value);
/** The entry a host belongs to, or undefined. Only the fixed list is read. A host that is an address, has a trailing dot, upper-case letters or anything but plain DNS characters is not an entry. */
export function evalTelemetryEntryOf(host) {
    if (typeof host !== "string" || host.length < 3 || host.length > 253 || !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/u.test(host) || host.includes(".."))
        return undefined;
    for (const entry of EVAL_TELEMETRY_HOSTS) {
        for (const domain of entry.domains)
            if (host === domain || host.endsWith(`.${domain}`))
                return entry.id;
    }
    return undefined;
}
/** The fixed answer of the stand-in to a telemetry call (any method, any path): 200 and `OK`. */
export const EVAL_TELEMETRY_ANSWER = Object.freeze({ status: 200, contentType: "text/plain", body: "OK" });
/** The fixed class word the stand-in's header carries for it. */
export const EVAL_TELEMETRY_CLASS = "telemetry";
/** The PR words (fixed; the names come from the fixed list). */
export const evalTelemetryLine = (ids) => {
    const named = [...new Set(ids.filter(isEvalTelemetryId))].sort();
    return named.length === 0 ? undefined : `Telemetry calls answered with OK: ${named.join(", ")}.`;
};
