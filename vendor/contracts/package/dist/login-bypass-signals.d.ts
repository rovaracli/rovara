/** An environment or request name that says "no authentication": a bypass of auth, a skipped or disabled login, a fake, test, E2E or dev sign-in or user. A bare BYPASS (a cache bypass is another thing) needs an auth word beside it. */
export declare const AUTH_SKIP_NAME: RegExp;
/** The request keys a line reads, upper-cased with dashes as underscores and a leading `HTTP_` or `X_` removed (`x-test-user` is `TEST_USER`). */
export declare function requestKeysOf(line: string): string[];
/** A request key named for skipping authentication (`x-skip-auth`, `x-test-user`, `login_as`): a flag whatever the code under it does. */
export declare const requestKeyIsSkipFlag: (key: string) => boolean;
/** A request key that only counts with an effect: `?as=`, `?sudo=`, `x-admin`. */
export declare const requestKeyIsSuspect: (key: string) => boolean;
/** A request key that names WHO the request is (`?as=`, `?sudo=`, `x-admin`): a request that passes on under it skips authentication. */
export declare const requestKeyNamesIdentity: (key: string) => boolean;
/** How far after a condition without a block a line that hands out an identity or passes the request on still belongs to it. */
export declare const WINDOW = 3;
/** The most lines a condition's block is read for. */
export declare const BODY_MAX = 40;
/**
 * How many lines under the condition at `at` belong to it. A block (`{ ... }`, or the lines indented under it) is read to its end, at most `BODY_MAX` lines; a condition that holds its body on its own line has the next `WINDOW` lines.
 * Neither goes past `stopAt` (the next condition on an environment value).
 */
export declare function bodyLength(texts: readonly string[], at: number, stopAt: (text: string) => boolean): number;
/** The names of the skip flags a line sets to a truthy value (`AUTH_DISABLED=true`, `- SKIP_AUTH=1`, `ENV SKIP_AUTH true`, `process.env.SKIP_AUTH = "1"`). Setting one to false, or reading it, is not it. */
export declare function skipFlagsSetIn(line: string): string[];
/** A compose file (`docker-compose.yml`, `docker-compose.override.yml`, `compose.yaml`, ...): not local, whatever its name says. */
export declare const isComposeFile: (path: string) => boolean;
/** A compose file named for an environment that is deployed: not even a non-auth emulator is ordinary there. */
export declare const isDeployedComposeFile: (path: string) => boolean;
/** A local env file: where an emulator address and a skip flag are ordinary local setup. */
export declare const isLocalSetupFile: (path: string) => boolean;
/** Whether a line SETS a service-role key (a name for one with a value, or a JWT that is one). Reading the name is not it. */
export declare function serviceRoleKeySetIn(line: string): boolean;
/** What a module specifier names, to match against a file's path: `exact` (a relative path resolved from the importer) or by its tail (an alias such as `@/test/helpers`, or a dotted Python module). */
export interface ImportRef {
    key: string;
    exact: boolean;
}
/** A path without its extension and without a trailing `/index` or `/__init__`: what two spellings of one module share. */
export declare const moduleKey: (path: string) => string;
/** The modules the lines of one file import: relative paths resolved from the file, aliases and dotted names by their tail. */
export declare function importRefsOf(importer: string, texts: readonly string[]): ImportRef[];
/** Whether a file's path is what one of the imports names. */
export declare function isImportedBy(refs: readonly ImportRef[], path: string): boolean;
