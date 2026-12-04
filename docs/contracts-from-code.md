# Cloud's contracts from Rovara Code

Rovara Code and Cloud read the same schemas, words and constants. Code writes them (its `packages/contracts`, with `packages/code-api` which it imports). Cloud does not keep a second copy of the ones that are the same: it imports them from ONE VENDORED, UNPACKED TREE of Code's package `@preplabsai/rovara-contracts`, the same way it holds the gateway client (`docs/gateway-client.md`). The package is not published to npm (owner decision, 2026-12-03).

```
Code: scripts/contracts-pack.ts ──builds one reproducible tarball──▶ vendor/contracts/package/ (unpacked, plain files)
Cloud: packages/contracts/src/<name>.ts  =  export * from "@preplabsai/rovara-contracts/<name>";   (a shim)
```

## What is in it

- `vendor/contracts/` holds exactly three things, as for the gateway client: `package/` (the package's files, what the tarball holds), `contracts.json` (the record: the Code commit it was built from, the name, size and sha256 of the tarball, the Node and TypeScript versions) and `contracts.sha256` (the sha256 of EVERY file of `package/`, `<sha256>  package/<path>` lines, not JSON, so the secret scan does not read a hash as a key). **No archive is ever committed.** `dist/` is un-ignored for this folder only (`.gitignore`).
- The package has one module per file (`dist/<name>.js` and `.d.ts`; `exports` has `./*`, the entries of Code's workspace package, and `./code-api`), `sideEffects: false`, and **`zod` as a peer dependency**: Cloud's one zod builds every schema. `web-init.ts` sets zod to `jitless` for the CSP; a second zod would be built without it. `tests/contract/contracts-vendor.test.ts` pins that zod is installed once and resolves to the same file from the package and from Cloud's contracts.
- `packages/contracts/package.json` depends on the folder by `file:../../vendor/contracts/package`; `package-lock.json` records the link, and `npm ci` links the folder into `node_modules`, so the installed copy IS the committed tree and Cloud's release pipeline needs nothing from Code (#381).

## Shims

A shim is a Cloud contracts module whose whole body is two lines: a comment that says it is imported, not copied, and `export * from "@preplabsai/rovara-contracts/<name>";`. The comment is the mark the copy count reads (a shim is "imported", not "copied"); `tests/contract/contracts-vendor.test.ts` pins the exact form, that the name matches the file and that the vendored package holds the module. Nothing else in Cloud's contracts imports the package by name, and a shim is never edited here: change the module in Code.

A module can become a shim only when it is byte for byte Code's and everything it imports (inside contracts) is too, so the package's module and Cloud's other files see ONE instance of it. The first slice switched 38 such modules (the "closed true copies"). Two more qualify but stay copies for now, `audit-record-v1` and `task-money`: byte pins of their SOURCE (`contracts/shared/audit-v1.sha256.json`, `tests/unit/task-money-contract.test.ts`) read the file in `packages/contracts/src`; they are retargeted at the vendored tree in a later slice. The next ones need decisions; see "Next slices" below.

## Commands

- `npm run contracts:check` (offline; a test runs it): the files of `package/` are exactly the ones `contracts.sha256` lists, no other file or archive sits in `vendor/contracts/`, and the dependency line, the lockfile link and the installed copy agree.
- `npm run contracts:verify` (CI's `contracts` job, needs the network): clones PUBLIC Code at the record's commit (which must be on mainline), rebuilds the tarball with Code's `scripts/contracts-pack.ts`, unpacks it and compares the tarball's sha256 and EVERY file, byte for byte, with `package/`.
- `npm run contracts:vendor -- --code-ref <40-hex sha> --code-repo <local Code clone>` (upgrade; a Cloud change, reviewed like any other): builds the tarball of that commit, unpacks it into `package/` (replacing the old tree), rewrites the record and the lockfile link. `--unmerged` takes a commit that is not on the clone's `origin/mainline` (an open Code pull request); `verify` then fails until that commit is merged and the tree is updated to the merged commit. Say in the pull request what changed in `packages/contracts` and `packages/code-api` between the two commits (`git diff --stat old..new -- packages/contracts packages/code-api` in Code).
- `npm run contracts:link -- <Code clone>` (dev only): installs the clone's package into `node_modules` without touching the lockfile; `check` then fails, so a linked build cannot be committed.

**Order rule:** as for the gateway client, Cloud may pin a Code commit only after a Code release containing it is live in every environment Cloud serves, unless the change is only an addition both sides already tolerate (Cloud's forward readers).

## Next slices

1. The 27 true copies that import a module that has drifted: reconcile the drifted import first, then shim them.
2. The 86 drifted files, one area per pull request, smallest diff first: Code wins (take the shim), Cloud's change is generic (land it in Code first), or Cloud's change is Cloud-only (keep a Cloud wrapper that imports Code's module and adds the Cloud part).
3. Retire the contract-drift snapshot (`tests/fixtures/code-contract-snapshot`): drift then checks only Cloud's own strict readers against the installed package. Drop Code's `copied-contracts-baseline.json` entries for the shimmed files; add the rule that no Cloud contracts file repeats 20 lines of the package.
4. Optional: point imports straight at the package's subpaths and rename Cloud's `@agentx/contracts` to `@agentx/cloud-contracts` (Code's package has the same name).
