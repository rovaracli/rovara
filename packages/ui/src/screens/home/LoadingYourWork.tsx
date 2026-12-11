import { useEffect, useState } from "react";
import { Text } from "@mantine/core";
import { Button } from "../../design/Button.js";
import { Skeleton } from "../../design/Skeleton.js";

/** How long Home waits for the first read before it says it is slow (d1210-300: a page that loads for ever reads as a dead page). */
export const HOME_SLOW_MS = 15_000;
/** What Home says once the first read has taken longer than that. */
export const HOME_SLOW_WORDS = "This is taking longer than usual. Rovara may be updating. Try again in a moment.";

/** Home's first read: "Loading your work…", and after HOME_SLOW_MS a plain note with a Try again button that asks again. */
export function LoadingYourWork({ onRetry }: { onRetry: () => void }) {
 const [slow, setSlow] = useState(false);
 useEffect(() => { const timer = setTimeout(() => { setSlow(true); }, HOME_SLOW_MS);return () => { clearTimeout(timer); }; }, []);
 return <div data-testid="home-loading"><Text size="sm" c="dimmed" role="status" mb="xs">Loading your work…</Text><Skeleton label="Loading what needs you" />
  {slow && <div data-testid="home-slow"><Text size="sm" role="status" mb="xs">{HOME_SLOW_WORDS}</Text><Button onClick={onRetry}>Try again</Button></div>}
 </div>;
}
