# Hosted entry and opt-in measurement

Cloud serves `/`, `/pricing` and `/docs/quickstart` separately from the signed-in app. On Lambda, the one-time offer needs both public switches, the $50 default and a fresh available campaign status from the company table. Missing or exhausted capacity hides the amount. Configure `ROVARA_SUPPORT_EMAIL` only after testing delivery in both directions. No sample run or reviewed legal policy is supplied by this change.

## Before enabling measurement

Keep `ROVARA_FUNNEL` off pending privacy, access, deletion and retention review. When enabled, the public footer offers an explicit choice. A same-origin JSON request issues an HttpOnly, signed journey cookie and a separate on/off marker. Both expire after 30 days. Disabling measurement clears both cookies. GPC and DNT inhibit collection when forwarded by the edge. The journey digest is carried in the sealed OAuth pending record, never in return links.

The browser can submit a small set of navigation signals. Work outcomes come from the server. A Proof ticket requires a matching Code worker verification on a current candidate and the initiating reader or a rostered pilot reviewer. The app observes a named check in the active Proof panel for two continuous seconds or a deliberate details open. A CSRF-protected request rereads Code and matches the signed ticket, accepted task and recorded result before counting. This measures browser interaction. It cannot prove human attention or stop a person automating their own browser. Failed checks count as evidence separately from passes. A repeat requires a distinct subsequent task that reaches viewed evidence.

## Operator read

Cloud writes conditional event rows to `CLOUD_TABLE` with `pk=FUNNEL#<opaque-id>`, `sk=EVENT` and an epoch-seconds TTL. A restricted operator can query the existing `startedBy` index with `gsi1pk=FUNNEL#YYYY-MM-DD` and paginate in `gsi1sk` order. Grant access only to these leading keys. No browser endpoint reads metrics. Do not scan or export the whole session table.

Pass the decoded event rows for the reporting day and follow-up period to `funnelReport(rows, utcDate, asOf)` in `packages/cloud-server/src/funnel-report.ts`. Include prior landing days when measuring time from signup. The helper excludes expired records, returns sample sizes and censors recent sign-ins until 24 hours have elapsed. Stage counts are independent because users can skip optional steps. Repeated work is evaluated only after seven days of observation. A cohort with no mature sign-ins has a null rate.

Raw records expire after 30 days. DynamoDB removes expired data asynchronously. Client-secret rotation changes pseudonyms, invalidates existing measurement cookies and can split counts. Local server measurements use the synthetic cohort in memory. On hosted installs separate staff, test accounts, pilots and support assistance before interpreting unassisted conversion. An install admin is marked internal, but Code cannot infer every staff or pilot account. The report covers consenting users only. It does not reconcile the spend ledger or machine billing. No longer-lived aggregate store is provisioned.

## Pilot qualification

The optional masked CloudFormation parameter `RovaraFunnelPilots` sets `ROVARA_FUNNEL_PILOTS`. Supply up to ten exact, comma-separated pairs of company ID and Code developer ID separated by a colon. Each company ID is `org_` plus 20 lowercase letters or digits. A Code developer ID is 64 lowercase hexadecimal characters. Use only verified external humans, excluding staff, test and support accounts. Keep the parameter restricted to operators. Blank, repeated, wildcard or malformed entries disable pilot attribution for the entire list. This label grants no access. Events contain only keyed pseudonyms.

The rolling seven-day report counts a company only when three distinct real tasks reached viewed evidence across at least two UTC dates. Two separate rostered humans must have started work, answered a decision or inspected evidence during the window. Only the initiating person activates. Another authorized source reader can contribute a pilot inspection when both people are on the same roster. Exclude assisted runs during review. The operator must still verify the team is external and used real work.
