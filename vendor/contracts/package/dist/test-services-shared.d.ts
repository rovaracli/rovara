import { z } from "zod";
export type HostProblem = "shape" | "single_label" | "numeric_label" | "address_shaped";
/**
 * Why a text is not an acceptable host name, or undefined when it is. A host is a plain lower-case name of at least two labels (no wildcard, port, path, credentials or trailing dot) that can never be
 * read as an IP address: its last label must start with a letter (every real top-level name does, and `127.1`, `0x7f.1`, `0177.0.0.1` and `169.254.43518` do not), and not every label may be numeric
 * or `0x` hex. Short and hex spellings of an address are refused here, not left to whatever resolves the name.
 */
export declare function hostProblem(host: string): HostProblem | undefined;
/** The one host schema for a dependency's `http:` family and a test account's hosts. */
export declare const TestServiceHostSchema: z.ZodString;
/** Whether Rovara or the system owns a variable name (compared in upper case). */
export declare function reservedDependencyEnvName(name: string): boolean;
/** A long-lived AWS access key id (and the ids of other long-lived principals). An AWS account is reached by assuming a role, so no stored AWS key is ever a test account's value. */
export declare const AWS_KEY_ID: RegExp;
/** Whether a piece of text looks like a secret value (a key, a token or a private key) and so must not sit in a label, a template or any other plain field of a record. Any known shape, live or test. */
export declare function looksLikeSecretValue(text: string): boolean;
