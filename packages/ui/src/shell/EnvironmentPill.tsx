import { Badge, Box } from "@mantine/core";
import { useEnvironment } from "../environment.js";
import { VisibleText } from "../design/VisibleText.js";

/** The environment's own label (for example "Beta"), shown only where this is not production. Nothing on production. */
export function EnvironmentPill({ compact = false }: { compact?: boolean } = {}) {
 const { label } = useEnvironment();
 if (label === undefined) return null;
 // The collapsed sidebar is 56 px wide: a short pill (the first four letters, the whole label for a screen reader and on hover) keeps the environment in view there too.
 if (compact) return (
  <Badge color="yellow" variant="light" size="xs" tt="none" px={4} data-testid="environment-pill-compact" aria-label={`${label} environment`} title={`This is the ${label} environment`}>
   <VisibleText text={label.slice(0, 4)} />
  </Badge>
 );
 return (
  <Badge color="yellow" variant="light" size="sm" tt="none" data-testid="environment-pill" title={`This is the ${label} environment`}
   leftSection={<Box w={7} h={7} bg="yellow.6" style={{ borderRadius: "50%" }} aria-hidden="true" />}>
   <VisibleText text={label} />
  </Badge>
 );
}
