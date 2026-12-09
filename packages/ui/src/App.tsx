// RULING Q42: the used App entry owns global design CSS even when the library barrel is tree-shaken.
import "./design/design.css";
import { Suspense, lazy, useEffect, useMemo, useState, type ComponentProps } from "react";
import { RouterProvider, type RouteObject } from "react-router";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { AppNavReaderSchema, type AppNav } from "@agentx/contracts/web";
import { AppHostProvider, useAppHost, type AppHost } from "./host.js";
import { ThemeProvider } from "./theme.js";
import { Announcer } from "./design/Announcer.js";
import { Skeleton } from "./design/Skeleton.js";
import { PageError, ErrorBoundary } from "./shell/ErrorBoundary.js";
import { VersionBanner } from "./shell/VersionBanner.js";
import { createApiClient } from "./api/client.js";
import { ApiError } from "./api/errors.js";
import { createQueryClient } from "./api/query.js";
import { appRoutes } from "./routes.js";
import { SLACK_LINK_PAGE } from "./api/slack-person-link.js";
import "./shell/shell.css";
const SlackLinkNoCompanyScreen = lazy(async () => ({ default: (await import("./screens/onboarding/CompanyScreens.js")).SlackLinkNoCompanyScreen }));
type Router = ComponentProps<typeof RouterProvider>["router"];
export type AppRouterFactory = (routes: RouteObject[]) => Router;
const EMPTY_FEATURES: AppNav["features"] = { localAgents: false, usage: false, admin: false, chains: false, notices: false, describe: false };
function Startup({ createRouter }: { createRouter: AppRouterFactory }) {
 const host = useAppHost(), api = useMemo(() => createApiClient(host), [host]);
 const standalone = /^\/app\/(?:signup|signed-out|sign-in|sign-out|start|no-company|create-company|join|link-account|join-request|signed-in)\/?(?:\?|$)/u.test(host.currentPath());
 // The company pages (Start, Create a company, and the old no-company address) are for a person in no company. The same nav read the shell uses says whether this person has one: a member goes to Home.
 const companyPage = /^\/app\/(?:start|no-company|create-company)\/?(?:\?|$)/u.test(host.currentPath());
 const nav = useQuery({ queryKey: ["nav"], queryFn: () => api.get("/v1/app/nav", AppNavReaderSchema, undefined, companyPage ? { retry: "never" } : undefined), enabled: !standalone || companyPage });
 // A company page waits for that one read, so a member never sees "You're not in a company yet". Any refusal (no company, signed out, unreachable) shows the page as it was.
 const member = companyPage && nav.data !== undefined, checking = companyPage && nav.isPending;
 useEffect(() => { if (member) host.navigate("/app"); }, [host, member]);
 // L4-SIGNIN: signed in (the app's nav answered, or this is a page only a signed-in person reaches), the browser keeps this sign-in's Slack workspace as its last workspace (a hint for the next sign-in).
 const signedIn = nav.data !== undefined || companyPage;
 useEffect(() => { if (signedIn) void host.rememberSignInWorkspace?.(); }, [host, signedIn]);
 const features = nav.data?.features;
 const router = useMemo(() => !(member || checking) && (standalone || features !== undefined) ? createRouter(appRoutes(features ?? EMPTY_FEATURES)) : undefined, [createRouter, features, standalone, member, checking]);
 useEffect(() => () => { router?.dispose(); }, [router]);
 // DEC 253z: Code names no company for the person: the onboarding page, never the app.
 const noCompany = nav.error instanceof ApiError && nav.error.code === "NO_COMPANY";
 // A Slack link opened by someone in no company says so on its own page (who can invite them) instead of moving to "Create your company".
 const onLinkPage = (path: string) => { const at = path.split(/[?#]/u)[0]!; return at === SLACK_LINK_PAGE || at.startsWith(`${SLACK_LINK_PAGE}/`); };
 const slackLink = noCompany && onLinkPage(host.currentPath());
 useEffect(() => { if (noCompany && !slackLink && !companyPage) host.navigate("/app/start"); }, [host, noCompany, slackLink, companyPage]);
 if (router !== undefined) return <RouterProvider router={router} />;
 const waiting = <main className="rv-entry"><Skeleton label="Loading workspace" /></main>;
 if (slackLink) return <Suspense fallback={waiting}><SlackLinkNoCompanyScreen /></Suspense>;
 if (nav.isPending || noCompany || member) return waiting;
 return <PageError error={nav.error} reload={() => host.navigate(host.currentPath())} />;
}
export function App({ host, createRouter }: { host: AppHost; createRouter: AppRouterFactory }) {
 const [query] = useState(createQueryClient);
 useEffect(() => () => query.clear(), [query]);
 return <AppHostProvider host={host}><QueryClientProvider client={query}><ThemeProvider host={host}><Announcer><ErrorBoundary reload={() => host.navigate(host.currentPath())}><Startup createRouter={createRouter} /><VersionBanner /></ErrorBoundary></Announcer></ThemeProvider></QueryClientProvider></AppHostProvider>;
}
