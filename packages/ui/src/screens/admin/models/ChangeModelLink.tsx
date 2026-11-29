/** Where a person goes when Code refuses a start because no model the company's AI sources offer can run it (`MODEL_NOT_ALLOWED`): the AI page's "Change a model" (company owners and admins). */
export const MODEL_NOT_ALLOWED = "MODEL_NOT_ALLOWED";
export function ChangeModelLink() {
 return <> <a href="/app/admin/ai-spending#ai-models" data-testid="change-model-link">Change a model</a> (company owners and admins)</>;
}
