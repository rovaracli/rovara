export declare const STANDING_COMPANY_ROLES: readonly ["owner", "admin", "member"];
export type StandingCompanyRole = (typeof STANDING_COMPANY_ROLES)[number];
/** Roles in ONE project. The stored words are `administrator` and `developer`, the engine's `maintainer`, `contributor` and `viewer`, sessions add `collaborator`: `standingOf` reads them all (PROJECT_WORDS). */
export declare const STANDING_PROJECT_ROLES: readonly ["project_admin", "contributor", "collaborator", "viewer"];
export type StandingProjectRole = (typeof STANDING_PROJECT_ROLES)[number];
/**
 * The person's relation to ONE task, as Code's live People list and read rules say it: `owner` (the person it runs for now, or a co-owner), `commenter` and `viewer` (People entries), `reader` (the read rule
 * admits them some other way), `requester` (whose money it is: the stored starter, or the person the task's next step is charged to; a People co-owner is NOT one, DEC 254zzz398). A denied person has no relation.
 */
export declare const STANDING_TASK_RELATIONS: readonly ["owner", "commenter", "viewer", "reader", "requester"];
export type StandingTaskRelation = (typeof STANDING_TASK_RELATIONS)[number];
/** The permissions a key (script token) can hold; a row that a key may reach names the one it needs. */
export declare const KEY_PERMISSIONS: readonly ["read", "start", "lessons", "wiki"];
export type KeyPermission = (typeof KEY_PERMISSIONS)[number];
export interface Capability {
    /** Company roles that may. */
    company?: readonly StandingCompanyRole[];
    /** Roles in the project asked about that may. */
    project?: readonly StandingProjectRole[];
    /** Relations to the task asked about that may. */
    task?: readonly StandingTaskRelation[];
    /** With `task`: the relation counts only together with one of these roles in the project asked about (the task's owner AND still able to work in the project). */
    taskWith?: readonly StandingProjectRole[];
    /** The key permission a key needs to reach this row. A row without one is never reached by a key. */
    key?: KeyPermission;
    words: string;
}
declare const ROWS: {
    readonly "task.read": {
        readonly task: readonly ["owner", "commenter", "viewer"];
        readonly key: "read";
        readonly words: "Read a task";
    };
    readonly "task.people_read": {
        readonly task: readonly ["owner", "commenter", "viewer"];
        readonly words: "See who is on a task";
    };
    readonly "task.comment": {
        readonly task: readonly ["owner", "commenter"];
        readonly words: "Comment on a task";
    };
    readonly "task.suggest": {
        readonly task: readonly ["commenter"];
        readonly words: "Suggest a change on a task";
    };
    readonly "task.ask": {
        readonly task: readonly ["owner", "commenter"];
        readonly words: "Ask about a task";
    };
    readonly "task.take_ownership": {
        readonly task: readonly ["owner", "commenter", "viewer"];
        readonly words: "Take a task over";
    };
    readonly "task.act": {
        readonly task: readonly ["owner"];
        readonly words: "Act on a task as its owner";
    };
    readonly "task.stop": {
        readonly company: readonly ["owner", "admin"];
        readonly task: readonly ["owner"];
        readonly words: "Stop a task";
    };
    readonly "task.plan.decide": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly task: readonly ["owner"];
        readonly words: "Approve, ask for changes on or reject a task's plan";
    };
    readonly "task.people_view": {
        readonly company: readonly ["owner", "admin"];
        readonly task: readonly ["owner", "commenter", "viewer", "reader"];
        readonly words: "See a task's people";
    };
    readonly "company.records.read": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See the company's limits, rules, AI choice and lessons switch";
    };
    readonly "company.records.set": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Change the company's limits, rules, AI choice and lessons switch";
    };
    readonly "project.saved_env": {
        readonly project: readonly ["project_admin"];
        readonly words: "Reset or switch the project's saved environment";
    };
    readonly "project.setup.approve_low": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Approve a low or medium risk setup change";
    };
    readonly "project.setup.approve_high": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Approve a high risk setup change";
    };
    readonly "project.setup.reject": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Reject a setup change";
    };
    readonly "project.setup.website": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Allow or refuse a website for a setup run";
    };
    readonly "project.addresses.change": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Allow, add or remove an address a project's machines may reach";
    };
    readonly "project.test_env.approve_low": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Approve a low or medium risk test environment";
    };
    readonly "project.test_env.approve_high": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Approve a high risk test environment";
    };
    readonly "company.rename": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Rename the company";
    };
    readonly "company.details.read": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Read the company's details and its project catalog";
    };
    readonly "company.audit.read": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Read the company's audit trail and events";
    };
    readonly "company.people.list": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See the company's people and open the people screen";
    };
    readonly "company.people.invite": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Invite people to the company";
    };
    readonly "company.people.set_role": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Change a person's company role";
    };
    readonly "company.people.set_owner": {
        readonly company: readonly ["owner"];
        readonly words: "Make a person an owner, or change an owner's role";
    };
    readonly "company.people.remove": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Remove a person from the company";
    };
    readonly "company.people.remove_owner": {
        readonly company: readonly ["owner"];
        readonly words: "Remove an owner from the company";
    };
    readonly "company.people.signin_links": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Manage a person's sign-in links";
    };
    readonly "company.people.signin_links_owner": {
        readonly company: readonly ["owner"];
        readonly words: "Manage an owner's sign-in links";
    };
    readonly "company.people.account_links": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See and remove people's linked accounts";
    };
    readonly "company.people.erase": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Erase a person's data";
    };
    readonly "company.connect": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Connect GitHub, Linear or Slack to the company";
    };
    readonly "company.disconnect": {
        readonly company: readonly ["owner"];
        readonly words: "Disconnect a company connection";
    };
    readonly "company.projects.create": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Create a project for the company";
    };
    readonly "company.egress": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See the addresses the company's traffic comes from";
    };
    readonly "company.model": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Choose the company's engine model";
    };
    readonly "company.learning_model": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Choose the company's learning model";
    };
    readonly "company.agent_model": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Choose the company's agent model";
    };
    readonly "company.guardrails.set": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Change what Rovara may do on its own";
    };
    readonly "company.identity_linking": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See and change whether people are recognised by their work email";
    };
    readonly "company.design_review": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See and change whether design review is allowed, and its company rules";
    };
    readonly "company.join.manage": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Choose who can join the company, and approve or decline requests to join";
    };
    readonly "company.agent_directory": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Manage the company's agent directory";
    };
    readonly "company.sources": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Add or approve context sources and MCP servers";
    };
    readonly "company.registry": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Manage the company's private package registries";
    };
    readonly "company.report": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Read the company report and manage its features";
    };
    readonly "company.knowledge": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Open or close the company's knowledge to tools";
    };
    readonly "company.system_runs": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Allow or withdraw automatic system runs";
    };
    readonly "company.wiki_auto": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See and change whether new projects build their wiki automatically";
    };
    readonly "company.second_review": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Change the company's second review settings";
    };
    readonly "company.lessons_numbers": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Read the company's lesson repeat numbers";
    };
    readonly "project.linear_team": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Choose a project's Linear team";
    };
    readonly "project.slack_channel": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Link a Slack channel to a project";
    };
    readonly "project.knowledge": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Open or close a project's knowledge to tools";
    };
    readonly "project.upkeep": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Manage a project's upkeep and be told when it pauses";
    };
    readonly "project.start_estimates.full": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See a start estimate in full";
    };
    readonly "project.manage": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Manage a project: its lifecycle, code settings and setup run";
    };
    readonly "project.members": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "See and change a project's members";
    };
    readonly "project.machine_size": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Choose a project's machine size";
    };
    readonly "project.environment.save": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Save a project's environment";
    };
    readonly "project.secrets.write": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Set, replace or delete a project's secrets";
    };
    readonly "project.rules.set": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Change a project's rules";
    };
    readonly "project.known_failing": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Mark a check as already failing, or undo the mark";
    };
    readonly "project.setup.skip": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Set a setup row aside, or say the project runs no evals";
    };
    readonly "project.settings.change": {
        readonly project: readonly ["project_admin"];
        readonly words: "Change any of a project's settings";
    };
    readonly "project.settings.budget": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Change a project's per-task spending limit";
    };
    readonly "company.task_limit_default": {
        readonly company: readonly ["owner"];
        readonly words: "Change the company's default task limit";
    };
    readonly "project.browser_testing": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Set up and approve browser testing for a project";
    };
    readonly "project.compliance": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "List the company's projects with their compliance answers";
    };
    readonly "task.feature.move": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Move a task to another feature";
    };
    readonly "task.share": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Change a task's share mode";
    };
    readonly "task.merge": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin"];
        readonly words: "Merge a task's pull requests";
    };
    readonly "project.read": {
        readonly company: readonly ["owner", "admin"];
        readonly project: readonly ["project_admin", "contributor", "collaborator", "viewer"];
        readonly words: "Read a project";
    };
    readonly "task.money.view": {
        readonly company: readonly ["owner", "admin"];
        readonly task: readonly ["requester"];
        readonly words: "See what a task cost";
    };
    readonly "task.readers": {
        readonly task: readonly ["owner"];
        readonly words: "Choose who else may read a task";
    };
    readonly "keys.create": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Make an API key";
    };
    readonly "keys.list_all": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "See every API key of the company";
    };
    readonly "keys.revoke_any": {
        readonly company: readonly ["owner", "admin"];
        readonly words: "Revoke anyone's API key";
    };
    readonly "project.wiki.correct": {
        readonly project: readonly ["project_admin", "contributor"];
        readonly words: "Correct the project's wiki";
    };
};
export type CapabilityId = keyof typeof ROWS;
export declare const CAPABILITIES: typeof ROWS;
/** What a key (script token) is allowed: the permissions it holds and the projects it names. */
export interface KeyScope {
    permissions: readonly string[];
    projects: readonly string[];
}
/** What a person is, for one question: only ever built by `standingOf`. */
export interface Standing {
    readonly companyId?: string;
    readonly company?: StandingCompanyRole;
    readonly project?: {
        readonly name?: string;
        readonly role: StandingProjectRole;
    };
    readonly task?: StandingTaskRelation;
    /** `null` for a person; the token's scope for a key. */
    readonly key: KeyScope | null;
}
/** The facts a site just read, as the sources spell them. Nothing here is trusted: every word is looked up in a fixed list. */
export interface StandingFacts {
    /** The company the person's membership is in. */
    companyId?: unknown;
    /** The person's company role, from live membership. */
    companyRole?: unknown;
    /** The person's role in the project the question is about (the `name` makes a role held on another project give nothing). */
    project?: {
        name?: unknown;
        role?: unknown;
    } | undefined;
    /** The person's relation to the task, from Code's People list and read rules. */
    taskRelation?: unknown;
    /** `null` for a person; for a key, the token's scope. Required: anything else is a key with no power. */
    scriptToken: KeyScope | null;
    /** The no-company Code install's single owner. */
    installOwner?: true;
}
/** The standing the facts give. Never throws; a fact it cannot read holds nothing (see the rules at the top). */
export declare function standingOf(facts: StandingFacts): Standing;
export interface Decision {
    allowed: boolean;
    reason: "ok" | "not_a_member" | "other_company" | "not_allowed" | "key_not_allowed" | "unknown_capability";
}
/** What the question is about: the company and the project, when the row needs them. */
export interface CapabilityScope {
    companyId?: string | undefined;
    project?: string | undefined;
}
/** Whether `who` may take the action `id`, with the company and project the question is about. Pure; an unknown row or a hostile input is a refusal and nothing throws. */
export declare function can(who: Standing, id: string, scope?: CapabilityScope): Decision;
export {};
