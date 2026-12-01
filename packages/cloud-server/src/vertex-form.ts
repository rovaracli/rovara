// The Vertex AI federation setup a form sends (Google Cloud project, location, workload identity provider, optional service account), as the project's page and
// the company's Coding AI page both check it, and what Rovara knows for the setup guide. The store parses it again (product-vertex-credential) and asks the model
// gateway to test it for this company before anything is sealed.
export const VERTEX_FORM = Object.freeze({
  projectId: /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/u,
  location: /^(?:global|[a-z]{2,15}-[a-z]{2,15}[0-9]{1,2})$/u,
  audience: /^\/\/iam\.googleapis\.com\/projects\/[0-9]{1,20}\/locations\/global\/workloadIdentityPools\/[a-z0-9-]{4,32}\/providers\/[a-z0-9-]{4,32}$/u,
  serviceAccount: /^(?:[a-z][a-z0-9-]{4,28}[a-z0-9]@[a-z][a-z0-9-]{4,28}[a-z0-9]\.iam\.gserviceaccount\.com|[0-9]{1,20}-compute@developer\.gserviceaccount\.com)$/u,
});

/** The form's fields when each is the shape, else undefined. */
export function vertexFormOf(body: Record<string, unknown>): { projectId: string; location: string; audience: string; serviceAccount: string | null } | undefined {
  const { projectId, location, audience, serviceAccount } = body;
  if (typeof projectId !== "string" || !VERTEX_FORM.projectId.test(projectId) || typeof location !== "string" || !VERTEX_FORM.location.test(location)
    || typeof audience !== "string" || !VERTEX_FORM.audience.test(audience) || (serviceAccount !== null && (typeof serviceAccount !== "string" || !VERTEX_FORM.serviceAccount.test(serviceAccount)))) return undefined;
  return { projectId, location, audience, serviceAccount: serviceAccount ?? null };
}
export const vertexKeyText = (f: { projectId: string; location: string; audience: string; serviceAccount: string | null }): string =>
  JSON.stringify({ scheme: "federation", projectId: f.projectId, location: f.location, audience: f.audience, ...(f.serviceAccount === null ? {} : { serviceAccount: f.serviceAccount }) });

const FEDERATION_ROLE = /^arn:aws:iam::([0-9]{12}):role\/(?:[\w+=,.@-]{1,64}\/)*([\w+=,.@-]{1,64})$/u;
/** What the Vertex guide needs: Rovara's AWS account and role name, and this company's id (the session name the gateway assumes the role with). Null: not known on this install. */
export function vertexSetupOf(roleArn: string | undefined, companyId: string): { awsAccountId: string; roleName: string; companyId: string } | null {
  const m = roleArn === undefined ? null : FEDERATION_ROLE.exec(roleArn);
  return m === null ? null : { awsAccountId: m[1]!, roleName: m[2]!, companyId };
}
