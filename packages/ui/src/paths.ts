const segment = encodeURIComponent;
function newSession({ project, agent }: { project?: string | undefined; agent?: string | undefined } = {}) {
 const params = new URLSearchParams();
 if (project !== undefined) params.set("project", project);
 if (agent !== undefined) params.set("agent", agent);
 return "/app/sessions/new" + (params.size === 0 ? "" : "?" + params.toString());
}
export const paths = {
 newSession,
 home: "/app", live: "/app/live", inbox: "/app/inbox", project: (name: string) => "/app/projects/" + segment(name), projectHowWeWork: (name: string) => "/app/projects/" + segment(name) + "/how-we-work", projectLessons: (name: string) => "/app/projects/" + segment(name) + "/how-we-work/lessons", session: (id: string) => "/app/sessions/" + segment(id),
 directory: "/app/agents", agent: (id: string) => "/app/agents/" + segment(id), agentEdit: (id: string) => "/app/agents/" + segment(id) + "/edit", newAgent: "/app/agents/new",
 skills: "/app/skills", chains: "/app/chains", chain: (id: string) => "/app/chains/" + segment(id), onboard: "/app/onboard", signup: "/app/signup", signedOut: "/app/signed-out", usage: "/app/usage", account: "/app/account", trash: "/app/trash",
 admin: { home: "/app/admin", people: "/app/admin/people", github: "/app/admin/github", agents: "/app/admin/agents", sources: "/app/admin/sources", guardrails: "/app/admin/guardrails", audit: "/app/admin/audit", code: "/app/admin/code", connections: "/app/admin/connections", privatePackages: "/app/admin/connections#private-packages", trackerPeople: "/app/admin/tracker-people", secondReview: "/app/admin/second-review" },
} as const;
