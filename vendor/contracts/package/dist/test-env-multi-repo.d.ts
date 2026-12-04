import { z } from "zod";
/** A worker lists this when it reads `repositoryCoverageMap` and `checks[].repositoryId` of the task plan. A plan that carries either goes only to such a worker (its strict parse would refuse the field). */
export declare const TEST_ENV_MULTI_REPO_FEATURE: "task.testEnvMultiRepo.v1";
/** The characters a repository id holds (the worker's own rule for the ids it derives edges for): no space, control or format character, none of the separators the selection builds keys from. */
export declare const REPOSITORY_ID_PATTERN: RegExp;
export declare const RepositoryIdSchema: z.ZodString;
export declare const REPOSITORY_MAP_TESTS_MAX = 5000;
/** One test of one repository. The same id can exist in two repositories: the repository tells them apart. */
export declare const RepositoryTestSchema: z.ZodObject<{
    repositoryId: z.ZodString;
    id: z.ZodString;
}, z.core.$strict>;
/**
 * Which tests touch each source file, across repositories, from a run Rovara trusts. `entries[i]` is a file of `repositoryId` at `path` (a path of that repository, never of the workspace), touched by the listed tests,
 * each of a repository of its own. At most one entry per (repository, path). It is only ever as old as its `builtAt`.
 */
export declare const RepositoryCoverageMapSchema: z.ZodObject<{
    builtAt: z.ZodString;
    entries: z.ZodArray<z.ZodObject<{
        repositoryId: z.ZodString;
        path: z.ZodString;
        tests: z.ZodArray<z.ZodObject<{
            repositoryId: z.ZodString;
            id: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type RepositoryCoverageMap = z.infer<typeof RepositoryCoverageMapSchema>;
