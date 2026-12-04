import { z } from "zod";
import type { ClientScope } from "./scopes.js";
/**
 * What a row needs from a sign-in client's token:
 * - a named scope: the token carries it, and the client's registration still allows it;
 * - `full`: only the Rovara CLI or a client registered with full access (spec 066), which is off unless an
 *   administrator turns it on for that client;
 * - `none`: the route checks its caller itself (the access check, or a read that shows only what the person may use).
 */
export type RouteRequirement = ClientScope | "full" | "none";
export type RouteMethod = "GET" | "POST" | "PUT" | "DELETE";
/** One refusal a route may answer with: the code and its status (`errorStatus`). Typing and examples only; the code list in errors.ts is the one list. */
export interface RouteRefusal {
    code: string;
    status: number;
}
export interface Route {
    /** A stable name for the route. Absent on a row nobody calls through the client yet; `routeIdOf` then gives `METHOD path`. A row that carries a schema names itself. */
    id?: string;
    method: RouteMethod;
    /** The path, with each `{name}` standing for one non-empty path segment. */
    path: string;
    requires: RouteRequirement;
    /** The caller must be the Rovara web app's own sign-in client. A fact about the route; Code's router enforces it. */
    webAppOnly?: boolean;
    /** The body, and the query, a caller sends. Strict: Code validates what comes in with it. Rows added by later cuts; no row in cut 1 has one. */
    request?: z.ZodType;
    /** The answer a caller reads. A tolerant reader (unknown keys ignored). Rows added by later cuts. */
    response?: z.ZodType;
    /** The refusals the route may answer with. */
    errors?: readonly RouteRefusal[];
    /** One request, one success answer and one refusal answer, as data (for journeys and for a pretend Code). */
    example?: {
        request?: unknown;
        response?: unknown;
        refusal?: unknown;
    };
}
/** A row's id: its own, or `METHOD path`. */
export declare function routeIdOf(route: Pick<Route, "id" | "method" | "path">): string;
/**
 * The /v1/dev/* rows (the developer API) first, then the core engine's /v1/app/* rows (Lane L12, served on the broker's HTTP API only while the core switch serves), each group in the order it
 * has always had: the first row that matches wins, so the order is part of the table.
 */
export declare const ROUTES: readonly Route[];
/** The /v1/dev/* rows, in table order. */
export declare const DEV_ROUTES: readonly Route[];
/** The /v1/app/* rows (Lane L12), in table order. */
export declare const APP_ROUTES: readonly Route[];
