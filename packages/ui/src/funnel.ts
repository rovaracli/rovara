type Signal = "signup_started" | "github_connect_started" | "repo_selected" | "support_opened";
// The web host owns consent and transport. Shared screens only publish a fixed signal.
export function trackFunnel(event: Signal): void {
 if (typeof document !== "undefined") document.dispatchEvent(new CustomEvent("rovara:journey", { detail: event }));
}
