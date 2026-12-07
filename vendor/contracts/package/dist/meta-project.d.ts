import { z } from "zod";
/** The config file's places, in the order they are tried. The first that exists is the file. */
export declare const META_CONFIG_FILE_PATHS: readonly [".rovara/project.yaml", ".rovara/project.yml", ".rovara/project.json"];
/** A config file bigger than this is refused unread. */
export declare const META_CONFIG_MAX_BYTES = 262144;
export declare const META_CONFIG_VERSION = 1;
/** One of the project's 32 repositories is the meta repo, so the config lists at most 31 more. */
export declare const META_CONFIG_MAX_REPOSITORIES = 31;
export declare const META_CONFIG_MAX_COMMANDS_PER_REPOSITORY = 20;
export declare const META_CONFIG_COMMAND_MAX = 500;
export declare const META_CONFIG_MAX_CHECKS = 20;
export declare const META_CONFIG_MAX_SOURCES = 16;
export declare const META_CONFIG_MAX_INTAKE = 16;
export declare const META_CONFIG_MAX_KNOWLEDGE_PATHS = 16;
/** Where each kind of knowledge lives in the meta repo when the config does not say. The knowledge resolver (lane C) and the setup agent (lane B) read these. */
export declare const META_KNOWLEDGE_DEFAULTS: {
    readonly steering: readonly [".kiro/steering", ".rovara/rules", ".cursor/rules", ".claude/rules", ".github/instructions"];
    readonly skills: readonly [".agents/skills", ".claude/skills", ".kiro/skills"];
    readonly specs: readonly [".kiro/specs", "specs"];
    readonly runbooks: readonly ["runbooks", "docs/runbooks"];
    readonly keyDocs: string[];
};
export declare const META_KNOWLEDGE_KINDS: readonly ["steering", "skills", "specs", "runbooks", "keyDocs"];
export type MetaKnowledgeKind = (typeof META_KNOWLEDGE_KINDS)[number];
export declare const MetaConfigRepositorySchema: z.ZodObject<{
    name: z.ZodString;
    url: z.ZodString;
    path: z.ZodOptional<z.ZodString>;
    defaultBranch: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodLiteral<"code">>;
}, z.core.$strict>;
export type MetaConfigRepository = z.infer<typeof MetaConfigRepositorySchema>;
export declare const OpaqueSectionSchema: z.ZodPipe<z.ZodUnknown, z.ZodTransform<Record<string, unknown>, unknown>>;
export declare const MetaConfigCheckSchema: z.ZodObject<{
    name: z.ZodString;
    repo: z.ZodString;
    command: z.ZodString;
}, z.core.$strict>;
export declare const MetaConfigTestsSchema: z.ZodObject<{
    commands: z.ZodArray<z.ZodString>;
    affected: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/** A source is named, never described: the connection (an org connection's id or label) holds the endpoint and the secret. */
export declare const MetaConfigSourceSchema: z.ZodObject<{
    connection: z.ZodString;
    label: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const MetaProjectConfigSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    repositories: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        path: z.ZodOptional<z.ZodString>;
        defaultBranch: z.ZodOptional<z.ZodString>;
        role: z.ZodOptional<z.ZodLiteral<"code">>;
    }, z.core.$strict>>>;
    setup: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString>>>;
    tests: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodObject<{
        commands: z.ZodArray<z.ZodString>;
        affected: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    checks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        repo: z.ZodString;
        command: z.ZodString;
    }, z.core.$strict>>>;
    knowledge: z.ZodOptional<z.ZodObject<{
        steering: z.ZodOptional<z.ZodArray<z.ZodString>>;
        skills: z.ZodOptional<z.ZodArray<z.ZodString>>;
        specs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        runbooks: z.ZodOptional<z.ZodArray<z.ZodString>>;
        keyDocs: z.ZodOptional<z.ZodArray<z.ZodString>>;
    }, z.core.$strict>>;
    specTarget: z.ZodOptional<z.ZodObject<{
        where: z.ZodDefault<z.ZodEnum<{
            meta_repo: "meta_repo";
            code_repo: "code_repo";
            pr_description: "pr_description";
        }>>;
        pathTemplate: z.ZodOptional<z.ZodString>;
        format: z.ZodDefault<z.ZodString>;
        templatePath: z.ZodOptional<z.ZodString>;
        when: z.ZodDefault<z.ZodEnum<{
            always: "always";
            features: "features";
            medium_and_large: "medium_and_large";
            on_request: "on_request";
        }>>;
        linkStyle: z.ZodDefault<z.ZodEnum<{
            together: "together";
            spec_first: "spec_first";
        }>>;
        checklist: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    }, z.core.$strict>>;
    sources: z.ZodOptional<z.ZodArray<z.ZodObject<{
        connection: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
    intake: z.ZodOptional<z.ZodArray<z.ZodObject<{
        channel: z.ZodEnum<{
            jira: "jira";
            github_issue: "github_issue";
            tracker: "tracker";
        }>;
        system: z.ZodOptional<z.ZodString>;
        connection: z.ZodOptional<z.ZodString>;
        when: z.ZodObject<{
            label: z.ZodOptional<z.ZodString>;
            assignedToRovara: z.ZodOptional<z.ZodLiteral<true>>;
        }, z.core.$strict>;
        poll: z.ZodOptional<z.ZodObject<{
            everyMinutes: z.ZodOptional<z.ZodNumber>;
            maxCallsPerHour: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type MetaProjectConfig = z.infer<typeof MetaProjectConfigSchema>;
/**
 * Cross-checks that need to know the meta repo's own name (a file cannot say it): every repository that `setup`, `tests` or `checks` names must be one
 * the project will have (`alsoKnown`: repositories the project already has and the file does not list, when the file has no `repositories` section). Returns the
 * problems, empty when the config is consistent with the project.
 */
export declare function metaConfigReferenceProblems(config: MetaProjectConfig, metaRepositoryName: string, alsoKnown?: readonly string[]): Array<{
    path: string;
    message: string;
}>;
export interface MetaConfigProblem {
    path: string;
    message: string;
}
/** A key of a file made fit to be shown: only plain characters, cut short. Keys are the file's own words, never trusted as text. */
export declare function safePathPart(part: string | number | symbol): string;
/**
 * The problems a failed parse reports: where (a path made of plain characters) and what is wrong (our own wording or a fixed zod message, never the value).
 * At most 20.
 */
export declare function metaConfigProblems(error: z.ZodError): MetaConfigProblem[];
export type MetaConfigParse = {
    ok: true;
    config: MetaProjectConfig;
} | {
    ok: false;
    problems: MetaConfigProblem[];
};
/** An already-parsed JSON or YAML value as a config. Never throws. */
export declare function parseMetaProjectConfig(value: unknown): MetaConfigParse;
/** JSON text as a config: refused above `META_CONFIG_MAX_BYTES` before it is read. (YAML is parsed by the broker, which has the parser, into the same value.) */
export declare function parseMetaProjectConfigJson(text: string): MetaConfigParse;
/**
 * `POST /v1/app/projects` with a `metaRepository`: a project that starts from a meta repo.
 *   - With `codeRepositories`: the meta repo is a separate repository and the others are the code (1 to 31).
 *   - Without: one repository that acts as its own meta repo (config in `.rovara/`, knowledge in its own rule files). A person may later move to a separate
 *     meta repo.
 * The setup agent and the config file propose everything else; creation only records which repositories there are.
 */
export declare const CreateProjectFromMetaBodySchema: z.ZodObject<{
    requestId: z.ZodString;
    metaRepository: z.ZodString;
    codeRepositories: z.ZodOptional<z.ZodArray<z.ZodString>>;
    name: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CreateProjectFromMetaBody = z.infer<typeof CreateProjectFromMetaBodySchema>;
/** Whether a request body asks for a project from a meta repo (the route picks this body or the single-repository one). */
export declare function isCreateFromMetaBody(body: unknown): boolean;
/**
 * The meta repository a worker brings into the workspace beside the code (lane A, task A3). The prepare payload carries it next to the project, which no longer lists a meta
 * repository that is not also code. `repository` is the minimum a clone needs (never the installation pins); `paths` are the knowledge files and folders to materialize, read-only, at the
 * default branch's head. Sent only to a worker that lists `prepare.metaRepo`.
 */
export declare const PrepareMetaSchema: z.ZodObject<{
    repository: z.ZodObject<{
        name: z.ZodString;
        url: z.ZodString;
        path: z.ZodString;
        defaultBranch: z.ZodString;
        credentialRef: z.ZodString;
    }, z.core.$strict>;
    paths: z.ZodArray<z.ZodString>;
    commit: z.ZodString;
}, z.core.$strict>;
export type PrepareMeta = z.infer<typeof PrepareMetaSchema>;
