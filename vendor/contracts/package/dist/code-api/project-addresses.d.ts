import { z } from "zod";
/** The most addresses a project holds in the record a person changes (the project's own file has its own limit). */
export declare const PROJECT_ADDRESSES_LIMIT = 100;
/** The most of those that may be a pattern (`*.example.com`, every name under it). */
export declare const PROJECT_WILDCARDS_LIMIT = 10;
/** The fixed words a client shows. */
export declare const PROJECT_ADDRESSES_WORDS: {
    readonly stale: "The addresses changed since you opened them. Reload them and try again.";
    readonly onlyAdmins: "Only a company owner or admin, or the project's administrator, may change a project's allowed addresses.";
    readonly full: "This project already has the most allowed addresses. Remove one first.";
    readonly notThere: "That address is not on this project's list.";
    readonly notFromHere: "That address comes from the project's own file; change it there.";
    readonly unreadable: "The project's allowed addresses could not be read right now.";
    readonly projectGone: "The project is not active, so nothing was changed.";
    readonly neverAllowed: "Some addresses are never allowed: paste and file-drop sites, link shorteners, tunnels, open storage, IP numbers, AI model hosts, public suffixes and shared cloud names.";
    readonly notPlain: "An address is plain letters, digits, dots and hyphens (an international name is written in its xn-- form), with at most one leading *. for a pattern.";
    readonly badPattern: "A pattern is *. followed by a name, such as *.example.com. The * stands for the whole first part and nowhere else.";
    readonly publicSuffix: "A public suffix (such as com or co.uk), or a pattern over one, belongs to many different owners.";
    readonly provider: "A cloud provider's shared name space (such as amazonaws.com): anyone with an account can make names there. Allow the exact address you need instead.";
    readonly sharedHost: "A shared storage address (an S3 endpoint or bucket): any bucket of the region answers there. Name it in the project's own file instead.";
    readonly wildcardsFull: "This project already has the most patterns. Remove one first.";
    readonly patternCovers: "Covers every name under this address, but not the address itself.";
    readonly international: "An international name: it may look like another name.";
};
/** Where an address on the list comes from. */
export declare const PROJECT_ADDRESS_SOURCES: readonly ["allowed", "project_file"];
/** How an allowed address got there: a person Allowed an address a Get ready session asked for, or typed it. */
export declare const PROJECT_ADDRESS_VIAS: readonly ["ask", "person"];
export declare const ProjectAddressSchema: z.ZodObject<{
    host: z.ZodString;
    source: z.ZodCatch<z.ZodEnum<{
        allowed: "allowed";
        project_file: "project_file";
    }>>;
    via: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        ask: "ask";
        person: "person";
    }>>>;
    by: z.ZodOptional<z.ZodString>;
    at: z.ZodOptional<z.ZodString>;
    pattern: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    international: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
}, z.core.$strip>;
export type ProjectAddress = z.infer<typeof ProjectAddressSchema>;
export declare const ProjectAddressesViewSchema: z.ZodObject<{
    revision: z.ZodNumber;
    limit: z.ZodNumber;
    addresses: z.ZodArray<z.ZodObject<{
        host: z.ZodString;
        source: z.ZodCatch<z.ZodEnum<{
            allowed: "allowed";
            project_file: "project_file";
        }>>;
        via: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
            ask: "ask";
            person: "person";
        }>>>;
        by: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
        pattern: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        international: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    }, z.core.$strip>>;
    unreadable: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>;
export type ProjectAddressesView = z.infer<typeof ProjectAddressesViewSchema>;
export declare const ProjectAddressChangeRequestSchema: z.ZodObject<{
    host: z.ZodString;
    expectedRevision: z.ZodNumber;
}, z.core.$strict>;
export type ProjectAddressChangeRequest = z.infer<typeof ProjectAddressChangeRequestSchema>;
export declare const ProjectAddressChangedSchema: z.ZodObject<{
    host: z.ZodString;
    revision: z.ZodNumber;
    changed: z.ZodBoolean;
    pattern: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    international: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
}, z.core.$strip>;
export type ProjectAddressChanged = z.infer<typeof ProjectAddressChangedSchema>;
export declare const PROJECT_ADDRESSES_EXAMPLE: ProjectAddressesView;
