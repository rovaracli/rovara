export interface TestCommandOptions {
    /** Also read a package manager's `test:unit`, `test-e2e` scripts (and make's `test-unit`, `check-all` targets) as test runs, in any letter case. Off by default: a check the plan wrote to prove NEW behaviour (`npm run test:badge`) is not "the project's test suite". On for a guard that must not miss a removed test step. */
    testScripts?: boolean;
    /**
     * The plan links this command to a requirement as its check (proven-rate fix N3b). A Gradle task or Maven goal that is not a build step (`gradle check-names`, `mvn verify`, `mvn exec:java`) is then read as a test run, so it is compared on the
     * unchanged code like any test. Off by default: a build tool task nobody linked is not "the project's tests". A caller that knows the plan's `proves` links sets it for the checks in them.
     */
    planLinked?: boolean;
}
/**
 * Whether `words` (an executable and its arguments) run a project's tests: a package manager's test script, a test runner by name, a build tool's test task. Leading `env`, `NAME=value`, `timeout <n>` and a runner wrapper
 * (`uv run`, `poetry run`, `pipenv run`, `npx`, `bunx`, `uvx`, `pnpm exec`, `bundle exec`) are read past, so is any flag before the subcommand; the program is matched by its file name.
 * `python -m unittest` counts. A build (`gradle build`, `mvn package`, `cargo build`, `npm run build`) or a script that only happens to run beside them does not.
 */
export declare function isTestRunnerCommand(words: readonly string[], options?: TestCommandOptions): boolean;
/**
 * Whether a line of shell or workflow text (a `run:` line of a CI file, a shell wrapper's script, a command line as one string) runs the tests: it is split at `;`, `&&`, `|` and the like, and
 * `isTestRunnerCommand` reads from every word of each part (so a runner named anywhere in the text counts, `pip install pytest` too, as the regexes this replaces did), so `run: npm test`, `sh -c "uv run pytest"` and `- run: ./gradlew --console=plain test` all count.
 */
export declare function textRunsTests(text: string, options?: TestCommandOptions): boolean;
