import { z } from "zod";
/**
 * Web task channel C1 (plan 4.1, decisions D1, D2, D4): how a task person proves who they are, fixed when they are registered.
 * `slack`: a Slack sign-in, or an OIDC or GitHub sign-in linked to a Slack account; proved fresh through Slack, exactly as before.
 * `web`: any other built-in sign-in (cloud, saml, or oidc or github with no Slack link). It carries no Slack account id.
 */
export declare const TaskPersonIdentityKindSchema: z.ZodEnum<{
    slack: "slack";
    web: "web";
}>;
export type TaskPersonIdentityKind = z.infer<typeof TaskPersonIdentityKindSchema>;
/** D4 (no account linking): the words that tell two identities of one name apart, by sign-in method. */
export declare const TASK_PERSON_METHOD_LABELS: {
    readonly slack: "Slack";
    readonly oidc: "OIDC";
    readonly github: "GitHub";
    readonly cloud: "Cloud";
    readonly saml: "SAML";
};
/**
 * The kind of a stored task person identity (a PERSON row, or an identity built from one), or undefined when it is malformed.
 * The chat account field is read by key presence, never guessed: present means `slack` and it must be a valid Slack user id
 * on a `slack`, `oidc` or `github` method (DEC 254n 2: a GitHub sign-in linked to Slack is checked like an OIDC one); absent means `web` and the method must not be `slack`. Anything else is undefined, which
 * every caller treats as a fixed refusal, never as the other kind.
 */
export declare function taskPersonIdentityKind(fields: Readonly<Record<string, unknown>>): TaskPersonIdentityKind | undefined;
/**
 * The kind of one PEOPLE list entry, or undefined when it is malformed. An entry written before C1 has a chat account id and
 * no method, and is `slack` exactly as before. A `web` entry has a method and no chat account id. An entry with both, or
 * with neither, is undefined.
 */
export declare function taskPeopleEntryKind(entry: Readonly<Record<string, unknown>>): TaskPersonIdentityKind | undefined;
export declare const TaskPeopleRoleSchema: z.ZodEnum<{
    owner: "owner";
    viewer: "viewer";
    denied: "denied";
    commenter: "commenter";
}>;
export type TaskPeopleRole = z.infer<typeof TaskPeopleRoleSchema>;
export declare const TaskPeopleViewSchema: z.ZodObject<{
    revision: z.ZodNumber;
    orphaned: z.ZodBoolean;
    people: z.ZodArray<z.ZodObject<{
        personId: z.ZodString;
        name: z.ZodString;
        role: z.ZodEnum<{
            owner: "owner";
            viewer: "viewer";
            denied: "denied";
            commenter: "commenter";
        }>;
        you: z.ZodBoolean;
        effectiveRole: z.ZodNullable<z.ZodEnum<{
            owner: "owner";
            viewer: "viewer";
            commenter: "commenter";
        }>>;
        method: z.ZodOptional<z.ZodEnum<{
            slack: "slack";
            github: "github";
            saml: "saml";
            cloud: "cloud";
            oidc: "oidc";
        }>>;
    }, z.core.$strict>>;
    canManage: z.ZodBoolean;
    canTakeOwnership: z.ZodBoolean;
    changesAvailable: z.ZodOptional<z.ZodBoolean>;
    addPeopleUrl: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type TaskPeopleView = z.infer<typeof TaskPeopleViewSchema>;
export declare const TaskPeopleRoleRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedPeopleRevision: z.ZodNumber;
    personId: z.ZodString;
    role: z.ZodEnum<{
        owner: "owner";
        viewer: "viewer";
        denied: "denied";
        commenter: "commenter";
    }>;
}, z.core.$strict>;
export type TaskPeopleRoleRequest = z.infer<typeof TaskPeopleRoleRequestSchema>;
export declare const TaskPeopleTakeOwnershipRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedPeopleRevision: z.ZodNumber;
}, z.core.$strict>;
export type TaskPeopleTakeOwnershipRequest = z.infer<typeof TaskPeopleTakeOwnershipRequestSchema>;
export declare const TaskPeopleChangeResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    status: z.ZodLiteral<"PENDING">;
    requestId: z.ZodString;
    confirmationUrl: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    status: z.ZodLiteral<"COMMITTED">;
    view: z.ZodObject<{
        revision: z.ZodNumber;
        orphaned: z.ZodBoolean;
        people: z.ZodArray<z.ZodObject<{
            personId: z.ZodString;
            name: z.ZodString;
            role: z.ZodEnum<{
                owner: "owner";
                viewer: "viewer";
                denied: "denied";
                commenter: "commenter";
            }>;
            you: z.ZodBoolean;
            effectiveRole: z.ZodNullable<z.ZodEnum<{
                owner: "owner";
                viewer: "viewer";
                commenter: "commenter";
            }>>;
            method: z.ZodOptional<z.ZodEnum<{
                slack: "slack";
                github: "github";
                saml: "saml";
                cloud: "cloud";
                oidc: "oidc";
            }>>;
        }, z.core.$strict>>;
        canManage: z.ZodBoolean;
        canTakeOwnership: z.ZodBoolean;
        changesAvailable: z.ZodOptional<z.ZodBoolean>;
        addPeopleUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
}, z.core.$strict>], "status">;
export type TaskPeopleChangeResult = z.infer<typeof TaskPeopleChangeResultSchema>;
/** Strict REST transport envelope. The outer requestId is HTTP trace metadata, never proposal identity. */
export declare const TaskPeopleViewResponseSchema: z.ZodObject<{
    view: z.ZodObject<{
        revision: z.ZodNumber;
        orphaned: z.ZodBoolean;
        people: z.ZodArray<z.ZodObject<{
            personId: z.ZodString;
            name: z.ZodString;
            role: z.ZodEnum<{
                owner: "owner";
                viewer: "viewer";
                denied: "denied";
                commenter: "commenter";
            }>;
            you: z.ZodBoolean;
            effectiveRole: z.ZodNullable<z.ZodEnum<{
                owner: "owner";
                viewer: "viewer";
                commenter: "commenter";
            }>>;
            method: z.ZodOptional<z.ZodEnum<{
                slack: "slack";
                github: "github";
                saml: "saml";
                cloud: "cloud";
                oidc: "oidc";
            }>>;
        }, z.core.$strict>>;
        canManage: z.ZodBoolean;
        canTakeOwnership: z.ZodBoolean;
        changesAvailable: z.ZodOptional<z.ZodBoolean>;
        addPeopleUrl: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>;
    requestId: z.ZodString;
}, z.core.$strict>;
export type TaskPeopleViewResponse = z.infer<typeof TaskPeopleViewResponseSchema>;
/** Strict REST transport envelope that preserves the change's own proposal requestId. */
export declare const TaskPeopleChangeResponseSchema: z.ZodObject<{
    change: z.ZodDiscriminatedUnion<[z.ZodObject<{
        status: z.ZodLiteral<"PENDING">;
        requestId: z.ZodString;
        confirmationUrl: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        status: z.ZodLiteral<"COMMITTED">;
        view: z.ZodObject<{
            revision: z.ZodNumber;
            orphaned: z.ZodBoolean;
            people: z.ZodArray<z.ZodObject<{
                personId: z.ZodString;
                name: z.ZodString;
                role: z.ZodEnum<{
                    owner: "owner";
                    viewer: "viewer";
                    denied: "denied";
                    commenter: "commenter";
                }>;
                you: z.ZodBoolean;
                effectiveRole: z.ZodNullable<z.ZodEnum<{
                    owner: "owner";
                    viewer: "viewer";
                    commenter: "commenter";
                }>>;
                method: z.ZodOptional<z.ZodEnum<{
                    slack: "slack";
                    github: "github";
                    saml: "saml";
                    cloud: "cloud";
                    oidc: "oidc";
                }>>;
            }, z.core.$strict>>;
            canManage: z.ZodBoolean;
            canTakeOwnership: z.ZodBoolean;
            changesAvailable: z.ZodOptional<z.ZodBoolean>;
            addPeopleUrl: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
    }, z.core.$strict>], "status">;
    requestId: z.ZodString;
}, z.core.$strict>;
export type TaskPeopleChangeResponse = z.infer<typeof TaskPeopleChangeResponseSchema>;
export declare const TaskPeopleProposalSchema: z.ZodObject<{
    requestId: z.ZodString;
    taskId: z.ZodString;
    expectedPeopleRevision: z.ZodNumber;
    personId: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodEnum<{
        owner: "owner";
        viewer: "viewer";
        denied: "denied";
        commenter: "commenter";
    }>>;
    kind: z.ZodEnum<{
        role: "role";
        takeOwnership: "takeOwnership";
    }>;
    expiresAt: z.ZodString;
}, z.core.$strict>;
export type TaskPeopleProposal = z.infer<typeof TaskPeopleProposalSchema>;
/** Web task channel C4 (plan 4.2 "Add a person from the web"; decision D3): at most this many people are offered, and each is re-checked live. */
export declare const TASK_PEOPLE_CANDIDATES_MAX = 200;
/** One person a task owner may add from the web: a live member of the task's company with a developer or administrator grant on its project. Name and opaque id only. */
export declare const TaskPeopleCandidateSchema: z.ZodObject<{
    developerId: z.ZodString;
    name: z.ZodString;
}, z.core.$strict>;
export type TaskPeopleCandidate = z.infer<typeof TaskPeopleCandidateSchema>;
/** `GET /v1/dev/tasks/{taskId}/people/candidates`: owner only. `complete` is false when the project has more people than were checked. */
export declare const TaskPeopleCandidatesSchema: z.ZodObject<{
    candidates: z.ZodArray<z.ZodObject<{
        developerId: z.ZodString;
        name: z.ZodString;
    }, z.core.$strict>>;
    complete: z.ZodBoolean;
}, z.core.$strict>;
export type TaskPeopleCandidates = z.infer<typeof TaskPeopleCandidatesSchema>;
/** Strict REST transport envelope for the candidates read. */
export declare const TaskPeopleCandidatesResponseSchema: z.ZodObject<{
    candidates: z.ZodObject<{
        candidates: z.ZodArray<z.ZodObject<{
            developerId: z.ZodString;
            name: z.ZodString;
        }, z.core.$strict>>;
        complete: z.ZodBoolean;
    }, z.core.$strict>;
    requestId: z.ZodString;
}, z.core.$strict>;
export type TaskPeopleCandidatesResponse = z.infer<typeof TaskPeopleCandidatesResponseSchema>;
/** `POST /v1/dev/tasks/{taskId}/people/add`: registers a web candidate on the task, then proposes the role (the existing confirm step commits it). Remove = role `denied` through people/role. */
export declare const TaskPeopleAddRequestSchema: z.ZodObject<{
    requestId: z.ZodString;
    expectedPeopleRevision: z.ZodNumber;
    developerId: z.ZodString;
    role: z.ZodEnum<{
        owner: "owner";
        viewer: "viewer";
        commenter: "commenter";
    }>;
}, z.core.$strict>;
export type TaskPeopleAddRequest = z.infer<typeof TaskPeopleAddRequestSchema>;
