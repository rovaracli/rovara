import { z } from "zod";
import { type EvalBlockedReach } from "./eval-run-diagnostic.js";
export declare const EVAL_DEPENDENCY_LIST_VERSION = 1;
export declare const EVAL_DEPENDENCY_DATABASES_MAX = 8;
export declare const EVAL_DEPENDENCY_HOSTS_MAX = 16;
export declare const EVAL_DEPENDENCY_ENV_VARS_MAX = 16;
/** An environment variable's NAME: upper-case words (`DATABASE_URL`, `STRIPE_API_KEY`). Anything else is not kept. */
export declare const EVAL_DEPENDENCY_ENV_NAME: RegExp;
export declare const EVAL_DEPENDENCY_ENGINES: readonly ["postgres", "mysql", "redis", "mongodb", "other"];
/** The causes (`EvalRunFailureCode`) after which a dry run's list may be incomplete. */
export declare const EVAL_DEPENDENCY_STOPPED_EARLY: readonly ["missing_package", "missing_file", "command_not_found", "run_timed_out"];
export declare const EvalDependencyListSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    databases: z.ZodArray<z.ZodObject<{
        port: z.ZodOptional<z.ZodNumber>;
        engine: z.ZodEnum<{
            other: "other";
            postgres: "postgres";
            mysql: "mysql";
            redis: "redis";
            mongodb: "mongodb";
        }>;
    }, z.core.$strict>>;
    hosts: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        port: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strict>>;
    envVars: z.ZodArray<z.ZodString>;
    modelCalls: z.ZodLiteral<0>;
    ended: z.ZodEnum<{
        failed: "failed";
        timed_out: "timed_out";
        finished: "finished";
    }>;
    stoppedEarly: z.ZodOptional<z.ZodEnum<{
        missing_package: "missing_package";
        missing_file: "missing_file";
        command_not_found: "command_not_found";
        run_timed_out: "run_timed_out";
    }>>;
    servicesOff: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type EvalDependencyList = z.infer<typeof EvalDependencyListSchema>;
/** Whether a list found nothing the eval reaches. */
export declare const evalDependencyListIsEmpty: (list: EvalDependencyList) => boolean;
/**
 * The TH1 view of a list: databases by port, outside hosts by name, at most 3 items (a longer list says `more`). The words come from `evalBlockedReachClause`, so a dry run and a failed eval say the same thing the
 * same way. Undefined when the list names nothing a person could see (a variable alone is shown by `evalDependencyListWords`).
 */
export declare function evalDependencyListToBlockedReach(list: EvalDependencyList): EvalBlockedReach | undefined;
/** Said when test services are off on the install the dry run ran on. */
export declare const EVAL_TEST_SERVICES_OFF_WORDS: "Test services are off on this install, so your evals get no database or stand-in here yet.";
/**
 * The fixed sentence for a list, or undefined when it found nothing. "A free dry run of your eval on main found it reaches a database (port 5432) and an outside service (api.example.com) and needs the
 * variable DATABASE_URL. Test services are off on this install, so your evals get no database or stand-in here yet." Never echoes free text: a port is an integer, a host passed the shape, a variable its name shape.
 */
export declare function evalDependencyListWords(list: EvalDependencyList): string | undefined;
