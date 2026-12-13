const segment = encodeURIComponent;
function newSession({ project, agent }: { project?: string | undefined; agent?: string | undefined } = {}) {
 const params = new URLSearchParams();
 if (project !== undefined) params.set("project", project);
 if (agent !== undefined) params.set("agent", agent);
 return "/app/sessions/new" + (params.size === 0 ? "" : "?" + params.toString());
}
export const paths = {
 newSession,
 home: "/app", live: "/app/live", inbox: "/app/inbox", project: (name: string) => "/app/projects/" + segment(name), projectWiki: (name: string) => "/app/projects/" + segment(name) + "/wiki", projectHowWeWork: (name: string) => "/app/projects/" + segment(name) + "/how-we-work", projectLessons: (name: string) => "/app/projects/" + segment(name) + "/how-we-work/lessons", session: (id: string) => "/app/sessions/" + segment(id),
 directory: "/app/agents", agent: (id: string) => "/app/agents/" + segment(id), agentEdit: (id: string) => "/app/agents/" + segment(id) + "/edit", newAgent: "/app/agents/new",
 onboard: "/app/onboard", usage: "/app/usage", account: "/app/account",
 admin: { home: "/app/admin", people: "/app/admin/people", connections: "/app/admin/connections", privatePackages: "/app/admin/connections#private-packages" },
} as const;
