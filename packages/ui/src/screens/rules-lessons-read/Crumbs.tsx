import { Anchor, Breadcrumbs, Text } from "@mantine/core";
import { Link } from "react-router";
import { VisibleText } from "../../design/VisibleText.js";

/** The breadcrumb of a project page: every earlier crumb is a link inside the app (no page reload), the last is the page. */
export function Crumbs({ items }: { items: readonly { label: string; to?: string }[] }) {
 return <Breadcrumbs role="navigation" separator="/" mb="xs" aria-label="Breadcrumb">{items.map((item, index) => item.to === undefined
  ? <Text key={index} size="sm" c="dimmed" aria-current="page"><VisibleText text={item.label} /></Text>
  : <Anchor key={index} component={Link} to={item.to} size="sm" c="dimmed" underline="always"><VisibleText text={item.label} /></Anchor>)}</Breadcrumbs>;
}
