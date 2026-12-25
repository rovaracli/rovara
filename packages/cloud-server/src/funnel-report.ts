// Offline only. Input is a restricted export of the startedBy GSI for gsi1pk =
// FUNNEL#YYYY-MM-DD. Never return per-person keys in the report.
import type { FunnelEvent } from "./funnel.js";

const day = 86_400_000;
const stages = ["landing_viewed", "signup_started", "auth_completed", "workspace_created", "github_connect_started", "github_connected", "repo_listed", "repo_selected", "project_created", "task_submitted", "task_accepted", "task_running", "check_recorded", "activation_confirmed"] as const;
const percentile = (values: number[], fraction: number) => values.length === 0 ? null : values.sort((a, b) => a - b)[Math.ceil(values.length * fraction) - 1];
/** Rolling window (asOf - 7 days, asOf]. Count a task once, on its first qualifying viewed result.
 * A second human must actively accept work, answer a decision or inspect evidence. */
export function pilotReport(events: readonly FunnelEvent[], asOf: Date) {
  const end = asOf.getTime(), start = end - 7 * day;
  const byCompany = new Map<string, { people: Set<string>; tasks: Map<string, number> }>();
  for (const row of events) {
    const time = Date.parse(row.at);
    if (row.cohort !== "pilot" || !row.company || !row.person || !row.task || !(time > start && time <= end) || !(row.expiresAt * 1000 > end)) continue;
    const proof = row.event === "evidence_viewed" && row.candidate && row.check && (row.outcome === "pass" || row.outcome === "fail");
    if (!proof && row.event !== "task_accepted" && row.event !== "decision_answered") continue;
    const team = byCompany.get(row.company) ?? { people: new Set<string>(), tasks: new Map<string, number>() };
    team.people.add(row.person);
    if (proof) team.tasks.set(row.task, Math.min(time, team.tasks.get(row.task) ?? time));
    byCompany.set(row.company, team);
  }
  const teams = [...byCompany.values()].map(team => {
    const evidenceDays = new Set([...team.tasks.values()].map(time => new Date(time).toISOString().slice(0, 10))).size;
    return { humans: team.people.size, tasks: team.tasks.size, evidenceDays, qualified: team.people.size >= 2 && team.tasks.size >= 3 && evidenceDays >= 2 };
  });
  return { activeCompanies: teams.length, qualifiedCompanies: teams.filter(team => team.qualified).length, teams };
}
export function funnelReport(events: readonly FunnelEvent[], utcDate: string, asOf: Date) {
  const now = asOf.getTime();
  const eligible = [...new Map(events.map(event => [event.id, event])).values()]
    .filter(event => Date.parse(event.at) <= now && event.expiresAt * 1000 > now)
    .sort((a, b) => a.at.localeCompare(b.at));
  const people = new Set<string>(), landed = new Set<string>(), seen = new Set<string>(), delays: number[] = [];
  const counts = Object.fromEntries(stages.map(stage => [stage, 0])) as Record<typeof stages[number], number>;
  let censored = 0, activated = 0, passed = 0, repeated = 0, observedForWeek = 0;
  for (const row of eligible) {
    if (row.at.slice(0, 10) !== utcDate) continue;
    if (row.event === "landing_viewed" && row.cohort === "visitor") landed.add(row.journey);
    if (row.event !== "auth_completed" || row.cohort !== "self_serve" || row.outcome !== "github" || !row.person || people.has(row.person)) continue;
    people.add(row.person);
    const start = Date.parse(row.at);
    if (start + day > now) { censored++;continue; }
    const after = eligible.filter(item => item.person === row.person && item.at >= row.at && item.cohort === "self_serve");
    const visitor = eligible.filter(item => item.journey === row.journey && item.cohort === "visitor" && (item.at <= row.at || item.event === "github_connect_started" || item.event === "repo_selected"));
    const window = [...visitor, ...after].filter(item => Date.parse(item.at) <= start + day);
    for (const stage of stages) if (window.some(item => item.event === stage && (stage !== "github_connected" || item.outcome === "active") &&
      (stage !== "repo_listed" || item.outcome === "listed") && (stage !== "workspace_created" || item.outcome === "public"))) counts[stage]++;
    const evidence = window.find(item => item.event === "activation_confirmed");
    if (!evidence) continue;
    activated++;
    const signup = visitor.find(item => item.event === "signup_started");
    if (signup) delays.push(Date.parse(evidence.at) - Date.parse(signup.at));
    if (window.some(item => item.event === "first_pass")) passed++;
    if (Date.parse(evidence.at) + 7 * day <= now) {
      observedForWeek++;
      if (after.some(item => item.event === "task_repeated" && Date.parse(item.at) <= Date.parse(evidence.at) + 7 * day)) repeated++;
    }
  }
  for (const event of eligible) if (event.cohort === "self_serve" && event.event === "activation_confirmed" && landed.has(event.journey)) seen.add(event.journey);
  const mature = people.size - censored;
  return {
    pilots: pilotReport(eligible, asOf), utcDate, censored, mature, activated, activationRate: mature ? activated / mature : null, passed, observedForWeek, repeated,
    landingJourneys: landed.size, landingJourneysWithEvidence: seen.size,
    signupToEvidence: { sample: delays.length, medianMs: percentile(delays, 0.5), p90Ms: percentile(delays, 0.9) },
    stages: stages.map(stage => ({ stage, people: counts[stage], fractionOfMatureSignIns: mature ? counts[stage] / mature : null })),
  };
}
