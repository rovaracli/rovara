import { ActionIcon } from "@mantine/core";
import { SquarePen } from "lucide-react";
import { Link } from "react-router";
import { paths } from "../paths.js";

export function NewSessionLink({ project, agent, label = "New session" }: { project?: string | undefined; agent?: string; label?: string }) {
 return <ActionIcon component={Link} to={paths.newSession({ project, agent })} variant="light" size={32}
  aria-label={label} title={label}><SquarePen size={17} aria-hidden="true" /></ActionIcon>;
}
