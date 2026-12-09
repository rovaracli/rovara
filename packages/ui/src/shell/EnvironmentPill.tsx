import { Badge, Box } from "@mantine/core";
import { useEnvironment } from "../environment.js";
import { VisibleText } from "../design/VisibleText.js";

/** The environment's own label (for example "Beta"), shown only where this is not production. Nothing on production. */
export function EnvironmentPill() {
 const { label } = useEnvironment();
 if (label === undefined) return null;
 return (
  <Badge color="yellow" variant="light" size="sm" tt="none" data-testid="environment-pill" title={`This is the ${label} environment`}
   leftSection={<Box w={7} h={7} bg="yellow.6" style={{ borderRadius: "50%" }} aria-hidden="true" />}>
   <VisibleText text={label} />
  </Badge>
 );
}
