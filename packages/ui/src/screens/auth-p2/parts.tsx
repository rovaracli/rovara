// Small shared pieces of the auth wave 2 screens. Mantine only: no rv- class names, no CSS of its own (the legacy-UI ratchet).
import { useMemo, type ReactNode } from "react";
import { Alert } from "@mantine/core";
import { createApiClient } from "../../api/client.js";
import { ApiError } from "../../api/errors.js";
import { useAppHost } from "../../host.js";
import { viewerTime } from "../../design/viewer-time.js";
import { VisibleText } from "../../design/VisibleText.js";

export const useApi = () => { const host = useAppHost(); return useMemo(() => createApiClient(host), [host]); };

/** The sentence for a failed call: Cloud's own fixed words (ApiError.message) when it answered, else the page's fallback. */
export const failureText = (error: unknown, fallback: string): string => (error instanceof ApiError && error.message !== "" ? error.message : fallback);
/** True when Cloud says the route is not on Rovara Code yet (501) or this Rovara does not serve it. */
export const notOnCode = (error: unknown): boolean => error instanceof ApiError && error.code === "NOT_ON_CODE_YET";

export function Problem({ children, testId }: { children: ReactNode; testId?: string }) {
  return <Alert color="red" variant="light" role="alert" {...(testId === undefined ? {} : { "data-testid": testId })}>{children}</Alert>;
}
export function Good({ children, testId }: { children: ReactNode; testId?: string }) {
  return <Alert color="green" variant="light" role="status" {...(testId === undefined ? {} : { "data-testid": testId })}>{children}</Alert>;
}
export function Info({ children, testId }: { children: ReactNode; testId?: string }) {
  return <Alert color="blue" variant="light" role="status" {...(testId === undefined ? {} : { "data-testid": testId })}>{children}</Alert>;
}
export const When = ({ iso }: { iso: string }) => <time dateTime={iso}><VisibleText text={viewerTime(iso, { dateStyle: "medium", timeStyle: "short" })} /></time>;
export const Day = ({ iso }: { iso: string }) => <time dateTime={iso}><VisibleText text={viewerTime(iso, { dateStyle: "medium" })} /></time>;
