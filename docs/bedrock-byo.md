# Your own Bedrock: how a company connects (DEC 238)

A company can run its agents, and its tests' product calls, on its own AWS Bedrock. Cloud's side is the set-up: its settings routes
(`packages/cloud-server/src/bedrock-byo-routes.ts`), the customer role template (`docs/bedrock/rovara-bedrock-role.json`) and the key
store's `bedrock` source (`packages/cloud-server/src/gateway-client/product-keys.ts`, `bedrock-byo.ts`). The gateway, Rovara Code's,
makes the external ids, tests the role, and makes the calls (`docs/gateway-client.md`).

## The steps

1. A company admin opens the set-up (`GET /org/bedrock/setup/<region>`). Cloud asks the gateway, in a call signed with the
   product key store's HMAC key, for the company's external id and the broker role's ARN. Only the gateway can make the external
   id: it is `rvb-` plus 160 bits of an HMAC of (install, company) under the gateway's own KMS key (`BedrockExternalIdKey`).
2. The admin picks a Region and models (presets follow the Region's geography: `eu.` from `eu-west-1`) and gets one command
   (`POST /org/bedrock/setup`) for **AWS CloudShell** in that Region. It downloads the template from the docs site, checks its
   SHA-256 against the hash pinned in the gateway (a changed file stops it before any role is made), and runs
   `aws cloudformation deploy` with every parameter filled in and single-quoted, then prints the role ARN.
   - Each agent model name must be the same model as the Bedrock id picked for it (dates, versions and the profile prefix aside),
     so a call is never sent to, or priced as, a different model.
   - Why not CloudFormation's one-click quick-create link: its `templateURL` must point at Amazon S3 (AWS docs, "Use quick-create
     links", checked 2026-11-15), and DEC 238 Q10 rules out a public bucket. If the owner later allows a public S3 object, the
     quick-create link is a small addition.
3. The admin pastes the role ARN (`PUT /org/bedrock`). The store refuses a role another company holds, then asks the gateway to
   test it, then seals it in the company document as source `src_bedrock`.
4. A removal keeps the connection for 7 days; the company admin can undo it then (`POST /org/bedrock/recover`).
5. Under "AI for your agents" the admin picks "your own Bedrock". It is refused until a connection is saved. There is one active
   source and never a fallback.
