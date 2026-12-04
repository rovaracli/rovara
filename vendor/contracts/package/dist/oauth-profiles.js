export const OAUTH_AUTHORIZATION_PROFILES = {
    asana: {
        authorizeUrl: "https://app.asana.com/-/oauth_authorize",
        tokenUrl: "https://app.asana.com/-/oauth_token",
        resource: "https://mcp.asana.com/v2/mcp",
        redirectUri: "http://localhost:8765/callback",
    },
};
/** The profile for a connector type, or undefined when that type has no browser sign-in. */
export function oauthProfile(name) {
    return Object.hasOwn(OAUTH_AUTHORIZATION_PROFILES, name) ? OAUTH_AUTHORIZATION_PROFILES[name] : undefined;
}
