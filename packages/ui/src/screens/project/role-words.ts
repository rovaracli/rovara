/** The highest role that applies, as words: the company role when it is higher than the project role. */
export function roleWords(orgRole: string | undefined, projectRole: string): string | undefined {
 if (orgRole === "owner") return "Company owner";
 if (orgRole === "admin") return "Company admin";
 return ({ maintainer: "Maintainer", contributor: "Contributor", viewer: "Viewer" } as Record<string, string>)[projectRole];
}
