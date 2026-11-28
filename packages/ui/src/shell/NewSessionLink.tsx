import { ActionIcon } from "@mantine/core";
import { Plus } from "lucide-react";
import { Link } from "react-router";
import { paths } from "../paths.js";

export function NewSessionLink({ project, agent, label = "New session", size = 32 }: { project?: string | undefined; agent?: string; label?: string; size?: number }) {
 return <ActionIcon component={Link} to={paths.newSession({ project, agent })} variant="subtle" color="gray" size={size}
  aria-label={label} title={label}><Plus size={16} aria-hidden="true" /></ActionIcon>;
}
