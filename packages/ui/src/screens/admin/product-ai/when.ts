import { viewerTime } from "../../../design/viewer-time.js";
// The viewer's own locale and zone (VIEWER-LOCAL-TIMES); the product AI pages and G2's key editor print times the same way.
export const when = (ms: number) => viewerTime(new Date(ms), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
