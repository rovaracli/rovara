// The vendored gateway client (docs/gateway-client.md): Cloud holds NO source of the model gateway's client side. It holds one tarball of Rovara Code's
// packages/gateway-client, the one Code's CI uploads for a commit (`gateway-client` artifact), in vendor/gateway-client/, and installs it with `npm ci`
// (packages/cloud-server/package.json). Cloud's release pipeline reads nothing of Code's: the tag is self-contained (#381).
//
//   node scripts/gateway-client-vendor.ts check                              offline: the one tarball, its record, the lockfile and the installed copy agree
//   node scripts/gateway-client-vendor.ts verify                             needs the network (public CI): rebuild the tarball from a PUBLIC clone of Code at
//                                                                            the commit the record names and compare the bytes
//   node scripts/gateway-client-vendor.ts update --code-ref <sha> --code-repo <clone>
//                                                                            replace the tarball with the one built from <sha> of a local Code clone
//   node scripts/gateway-client-vendor.ts link <code clone>                  dev only: install the clone's package into node_modules (the lockfile is untouched);
//                                                                            `check` then fails, so a linked build can never be committed or released
//
// The bytes of a build depend only on the package's source, the Code commit it names, and the Node and TypeScript versions (Code's
// scripts/gateway-client-pack.ts); the record keeps the versions, and `verify` runs on the Node `.node-version` pins.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_NAME = "@preplabsai/rovara-gateway-client";
export const VENDOR_DIRECTORY = "vendor/gateway-client";
export const RECORD_FILE = "gateway-client.json";
/** Rovara Code is public: the verify job needs no token. */
export const CODE_REPOSITORY = "https://github.com/PrepLabsAI/Rovara-Code.git";
const SHA = /^[0-9a-f]{40}$/u;

export interface VendorRecord { name: string; version: string; rovaraCodeSha: string; file: string; sha256: string; bytes: number; files: string[]; node: string; typescript: string }
export class VendorError extends Error {}

const sha256 = (data: Buffer): string => createHash("sha256").update(data).digest("hex");
const sha512Integrity = (data: Buffer): string => `sha512-${createHash("sha512").update(data).digest("base64")}`;
const here = (): string => resolve(dirname(fileURLToPath(import.meta.url)), "..");
const run = (command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = process.env): string => execFileSync(command, args, { cwd, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });
const npm = (): string => (existsSync(join(dirname(process.execPath), "npm")) ? join(dirname(process.execPath), "npm") : "npm");

/** The one vendored tarball, its record and its bytes: refuses a missing record, more than one tarball, or bytes that are not the record's. */
export function readVendored(root = here()): { record: VendorRecord; tarball: Buffer; path: string } {
  const folder = join(root, VENDOR_DIRECTORY);
  const tarballs = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".tgz")) : [];
  if (tarballs.length !== 1) throw new VendorError(`${VENDOR_DIRECTORY} must hold exactly one .tgz (it holds ${String(tarballs.length)})`);
  const record = JSON.parse(readFileSync(join(folder, RECORD_FILE), "utf8")) as VendorRecord;
  if (record.name !== PACKAGE_NAME || record.file !== tarballs[0] || !SHA.test(record.rovaraCodeSha)) throw new VendorError(`${RECORD_FILE} does not describe ${tarballs[0]!}`);
  const path = join(folder, record.file);
  const tarball = readFileSync(path);
  if (sha256(tarball) !== record.sha256 || tarball.length !== record.bytes) throw new VendorError(`${record.file} is not the bytes ${RECORD_FILE} records`);
  return { record, tarball, path };
}

/** Every file of the tarball, by path under `package/` (a plain `tar` extract into a new folder). */
export function unpack(tarball: string, into: string): void {
  mkdirSync(into, { recursive: true });
  run("tar", ["-xzf", tarball, "-C", into], into);
}

function filesUnder(folder: string, prefix = ""): string[] {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? filesUnder(folder, join(prefix, entry.name)) : [join(prefix, entry.name)])).sort();
}

/** Problems with how the repository holds the package: the record, the manifest inside, the dependency line, the lockfile and the installed copy. Empty when all agree. */
export function checkVendored(root = here()): string[] {
  const problems: string[] = [];
  const { record, tarball, path } = readVendored(root);
  const work = mkdtempSync(join(tmpdir(), "gateway-client-check-"));
  try {
    unpack(path, work);
    const manifest = JSON.parse(readFileSync(join(work, "package", "package.json"), "utf8")) as { name?: string; version?: string; rovaraCodeSha?: string };
    if (manifest.name !== record.name || manifest.version !== record.version || manifest.rovaraCodeSha !== record.rovaraCodeSha) problems.push("the manifest inside the tarball is not the one the record names");
    const packed = filesUnder(join(work, "package")).map((file) => file.split("\\").join("/"));
    if (JSON.stringify(packed) !== JSON.stringify([...record.files].sort())) problems.push("the files in the tarball are not the files the record lists");
    const dependency = (JSON.parse(readFileSync(join(root, "packages/cloud-server/package.json"), "utf8")) as { dependencies?: Record<string, string> }).dependencies?.[PACKAGE_NAME];
    if (dependency !== `file:../../${VENDOR_DIRECTORY}/${record.file}`) problems.push(`packages/cloud-server/package.json must depend on file:../../${VENDOR_DIRECTORY}/${record.file}`);
    const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as { packages?: Record<string, { resolved?: string; integrity?: string }> };
    const entry = lock.packages?.[`node_modules/${PACKAGE_NAME}`];
    if (entry?.resolved !== `file:${VENDOR_DIRECTORY}/${record.file}` || entry.integrity !== sha512Integrity(tarball)) problems.push("package-lock.json does not pin the vendored tarball's bytes");
    const installed = join(root, "node_modules", PACKAGE_NAME);
    if (!existsSync(installed)) problems.push("the package is not installed (run npm ci)");
    else {
      const wanted = filesUnder(join(work, "package"));
      const have = filesUnder(installed);
      if (JSON.stringify(wanted) !== JSON.stringify(have)) problems.push("the installed copy has other files than the vendored tarball");
      else if (wanted.some((file) => !readFileSync(join(work, "package", file)).equals(readFileSync(join(installed, file))))) problems.push("the installed copy is not the vendored tarball (a linked or hand-edited build?)");
    }
  } finally { rmSync(work, { recursive: true, force: true }); }
  return problems;
}

/** Builds the tarball of `sha` from a Code checkout with Code's own pack script, into a new folder; returns the folder. */
function buildFrom(codeRoot: string, codeSha: string): string {
  const out = mkdtempSync(join(tmpdir(), "gateway-client-build-"));
  run(process.execPath, ["--experimental-strip-types", "node_modules/tsx/dist/cli.mjs", "scripts/gateway-client-pack.ts", "--out", out, "--code-sha", codeSha], codeRoot);
  return out;
}

/** The comparison `verify` makes: the record's tarball against one rebuilt from Code at the commit it names. Empty when the bytes are the same. */
export function compareRebuilt(vendored: VendorRecord, rebuilt: VendorRecord): string[] {
  const problems: string[] = [];
  if (rebuilt.rovaraCodeSha !== vendored.rovaraCodeSha) problems.push("the rebuilt tarball names another Code commit");
  if (rebuilt.sha256 !== vendored.sha256) problems.push(`the tarball built from Code at ${vendored.rovaraCodeSha} has sha256 ${rebuilt.sha256}, the vendored one ${vendored.sha256}`);
  if (rebuilt.node !== vendored.node || rebuilt.typescript !== vendored.typescript) problems.push(`built with Node ${rebuilt.node} and TypeScript ${rebuilt.typescript}, the vendored one with ${vendored.node} and ${vendored.typescript}: the bytes may differ for that reason alone`);
  return problems;
}

/**
 * Puts `sha` of a Code repository into `clone`, and only if Code's reviewed mainline holds it: the mainline's history is fetched (commits and trees, no file contents yet) and the
 * commit must be one of them. A commit that exists only on a fork or a side branch is never fetched by name, so the job cannot be satisfied by one (GitHub serves any commit of a
 * fork by its sha). Throws VendorError when the commit is not on the branch.
 */
export function fetchMainlineCommit(clone: string, repository: string, sha: string, branch = "mainline"): void {
  if (!SHA.test(sha)) throw new VendorError("the record's Code commit is not a full 40-character sha");
  run("git", ["init", "-q"], clone);
  run("git", ["fetch", "-q", "--no-tags", "--filter=blob:none", repository, `+refs/heads/${branch}:refs/remotes/origin/${branch}`], clone);
  try { run("git", ["merge-base", "--is-ancestor", sha, `refs/remotes/origin/${branch}`], clone); }
  catch { throw new VendorError(`Code commit ${sha} is not on ${branch}: the vendored package must be built from reviewed mainline code`); }
  run("git", ["checkout", "-q", "--detach", sha], clone);
}

function verify(root: string): string[] {
  const { record } = readVendored(root);
  const clone = mkdtempSync(join(tmpdir(), "gateway-client-code-"));
  try {
    fetchMainlineCommit(clone, CODE_REPOSITORY, record.rovaraCodeSha);
    run(npm(), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], clone);
    const out = buildFrom(clone, record.rovaraCodeSha);
    try { return compareRebuilt(record, JSON.parse(readFileSync(join(out, RECORD_FILE), "utf8")) as VendorRecord); } finally { rmSync(out, { recursive: true, force: true }); }
  } finally { rmSync(clone, { recursive: true, force: true }); }
}

/** Moves the package's lockfile entry from `packages/cloud-server/node_modules/...` to the root `node_modules/...` where npm first puts it. Returns whether it moved anything. */
export function hoistLockEntry(lockPath: string): boolean {
  const lock = JSON.parse(readFileSync(lockPath, "utf8")) as { packages: Record<string, unknown> };
  const nested = `packages/cloud-server/node_modules/${PACKAGE_NAME}`, root = `node_modules/${PACKAGE_NAME}`;
  if (!(nested in lock.packages)) return false;
  const moved: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(lock.packages)) {
    if (key === nested) continue;
    // Sorted among the root `node_modules/` keys, as npm writes them.
    if (!(root in moved) && !(root in lock.packages) && key.startsWith("node_modules/") && key > root) moved[root] = lock.packages[nested];
    moved[key] = value;
  }
  lock.packages = moved;
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
  return true;
}

function update(root: string, codeRef: string, codeRepo: string): void {
  if (!SHA.test(codeRef)) throw new VendorError("--code-ref is the full 40-character commit sha");
  const clone = resolve(codeRepo);
  if (run("git", ["-C", clone, "cat-file", "-t", codeRef], root).trim() !== "commit") throw new VendorError("that clone does not hold the commit");
  // Only reviewed mainline code is vendored (the same rule `verify` enforces in CI).
  try { run("git", ["-C", clone, "merge-base", "--is-ancestor", codeRef, "origin/mainline"], root); } catch { throw new VendorError(`commit ${codeRef} is not on origin/mainline of that clone (fetch it first, and vendor only reviewed mainline code)`); }
  // Build from a clean checkout of the commit (a worktree), so the clone's own state never changes the bytes.
  const tree = mkdtempSync(join(tmpdir(), "gateway-client-update-"));
  try {
    run("git", ["-C", clone, "worktree", "add", "--detach", tree, codeRef], root);
    run(npm(), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], tree);
    const out = buildFrom(tree, codeRef);
    try {
      const record = JSON.parse(readFileSync(join(out, RECORD_FILE), "utf8")) as VendorRecord;
      const folder = join(root, VENDOR_DIRECTORY);
      for (const old of readdirSync(folder).filter((name) => name.endsWith(".tgz"))) rmSync(join(folder, old));
      cpSync(join(out, record.file), join(folder, record.file));
      writeFileSync(join(folder, RECORD_FILE), `${JSON.stringify(record, null, 2)}\n`);
      const manifest = join(root, "packages/cloud-server/package.json");
      const text = JSON.parse(readFileSync(manifest, "utf8")) as { dependencies: Record<string, string> };
      text.dependencies[PACKAGE_NAME] = `file:../../${VENDOR_DIRECTORY}/${record.file}`;
      writeFileSync(manifest, `${JSON.stringify(text, null, 2)}\n`);
      run(npm(), ["install", "--ignore-scripts", "--no-audit", "--no-fund"], root);
      // npm may put a replaced workspace dependency under the workspace; the package is hoisted to the root like every other dependency (what `npm ci` and `check` expect).
      hoistLockEntry(join(root, "package-lock.json"));
      run(npm(), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], root);
    } finally { rmSync(out, { recursive: true, force: true }); }
  } finally {
    try { run("git", ["-C", clone, "worktree", "remove", "--force", tree], root); } catch { rmSync(tree, { recursive: true, force: true }); }
  }
}

function link(root: string, codeClone: string): void {
  const clone = resolve(codeClone);
  const sha = run("git", ["-C", clone, "rev-parse", "HEAD"], root).trim();
  const out = buildFrom(clone, sha);
  try {
    const record = JSON.parse(readFileSync(join(out, RECORD_FILE), "utf8")) as VendorRecord;
    run(npm(), ["install", "--no-save", "--ignore-scripts", "--no-audit", "--no-fund", join(out, record.file)], root);
  } finally { rmSync(out, { recursive: true, force: true }); }
}

if (process.argv[1]?.endsWith("gateway-client-vendor.ts")) {
  const [command, ...rest] = process.argv.slice(2);
  const flag = (name: string): string => { const at = rest.indexOf(name); const value = at < 0 ? undefined : rest[at + 1]; if (value === undefined) throw new VendorError(`${name} is needed`); return value; };
  try {
    const root = here();
    let problems: string[] = [];
    if (command === "check") problems = checkVendored(root);
    else if (command === "verify") problems = [...checkVendored(root), ...verify(root)];
    else if (command === "update") update(root, flag("--code-ref"), flag("--code-repo"));
    else if (command === "link") link(root, rest[0] ?? "");
    else throw new VendorError("usage: gateway-client-vendor.ts check | verify | update --code-ref <sha> --code-repo <clone> | link <code clone>");
    for (const problem of problems) console.error(`gateway client: ${problem}`);
    console.log(problems.length === 0 ? `gateway client: ${command} ok` : `gateway client: ${command} FAILED`);
    process.exitCode = problems.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(`gateway client: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
