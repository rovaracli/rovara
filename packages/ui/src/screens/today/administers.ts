import type { useNav } from "../account/use-nav.js";

/**
 * Who may be asked for admin-only reads on Today: a company owner or admin, or a maintainer of any project (`projects[].myRole`, the project's administrator), from Code's own nav.
 * It only decides whether the read is made; what Code answers is drawn as sent, and Code answers nothing to a person who may not act.
 */
export const administersAnything = (nav: ReturnType<typeof useNav>): boolean => nav !== undefined && (nav.me.orgRole === "owner" || nav.me.orgRole === "admin" || nav.projects.some(project => project.myRole === "maintainer"));
