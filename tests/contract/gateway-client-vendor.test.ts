// The vendored gateway client (scripts/gateway-client-vendor.ts, docs/gateway-client.md): Cloud holds the unpacked files of Rovara Code's package (no archive) and no source of it.
// The network check (`verify`: a rebuild from a public clone) runs in CI's own job; everything that needs no network is pinned here.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync, cpSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { gate } from "../../ops/pipeline/gates/gitleaks.gate.ts";
import type { GateInput } from "../../ops/pipeline/types.ts";
import { checkVendored, compareRebuilt, compareTrees, DEPENDENCY, fetchMainlineCommit, formatSums, hashTree, hoistLockEntry, PACKAGE_NAME, parseSums, readVendored, SUMS_FILE, TREE_DIRECTORY, TREE_NAME, VendorError, VENDOR_DIRECTORY, type BuiltRecord } from "../../scripts/gateway-client-vendor.js";
import { GITLEAKS_MISSING_IN_CI, gitleaksPlanNow } from "../support/gitleaks-required.ts";

const root = join(import.meta.dirname, "..", "..");
const SOURCE = join(root, "packages/cloud-server/src");
const plan = gitleaksPlanNow();

/** The lines of a module that say something: no blanks, no comments, no import or re-export lines. */
export function meaningfulLines(text: string): string[] {
  return text.replace(/\/\*[\s\S]*?\*\//gu, "").split("\n").map((line) => line.replace(/\/\/.*$/u, "").trim()).filter((line) => line !== "" && !/^(import|export \* from|export \{[^}]*\} from)\b/u.test(line));
}
/** Whether `a` and `b` share `run` lines in a row (the same rule as Code's arch check "twin": 20 lines). */
export function sharesRun(a: string[], b: string[], run = 20): boolean {
  const seen = new Set<string>();
  for (let i = 0; i + run <= a.length; i += 1) seen.add(a.slice(i, i + run).join("\n"));
  for (let i = 0; i + run <= b.length; i += 1) if (seen.has(b.slice(i, i + run).join("\n"))) return true;
  return false;
}
const js = (source: string): string => ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, removeComments: true } }).outputText;
const sourceFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sourceFiles(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []));
const packageModules = (): Map<string, string[]> => {
  const dist = join(root, "node_modules", PACKAGE_NAME, "dist");
  return new Map(readdirSync(dist).filter((n) => n.endsWith(".js")).map((n) => [n, meaningfulLines(readFileSync(join(dist, n), "utf8"))]));
};

describe("the vendored gateway client", () => {
  it("is exactly the record and the unpacked tree whose files and bytes are the record's, and no archive", () => {
    const { record, files, tree } = readVendored(root);
    expect(readdirSync(join(root, VENDOR_DIRECTORY)).sort()).toEqual(["gateway-client.json", SUMS_FILE, TREE_NAME]);
    expect(hashTree(tree)).toEqual(files);
    expect(readFileSync(join(root, VENDOR_DIRECTORY, SUMS_FILE), "utf8")).toBe(formatSums(files));
    expect(record.name).toBe(PACKAGE_NAME);
    expect(record.tarball).toBe("preplabsai-rovara-gateway-client-" + record.version + ".tgz");
    expect(record.tarballSha256).toMatch(/^[0-9a-f]{64}$/u);
    // The tarball the record names is compared by `verify`; it is never held: no archive of any name under vendor/.
    expect(readdirSync(join(root, VENDOR_DIRECTORY), { recursive: true }).filter((name) => /\.(tgz|tar|gz|zip)$/u.test(String(name)))).toEqual([]);
    expect(existsSync(join(root, VENDOR_DIRECTORY, record.tarball))).toBe(false);
  });

  it("agrees with the dependency line, the lockfile's link and the installed copy (a linked or edited build fails here)", () => {
    expect(checkVendored(root)).toEqual([]);
    const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")) as { packages: Record<string, { resolved?: string; link?: boolean }> };
    expect(lock.packages[`node_modules/${PACKAGE_NAME}`]).toEqual({ resolved: TREE_DIRECTORY, link: true });
    expect(DEPENDENCY).toBe("file:../../" + TREE_DIRECTORY);
  });

  it("refuses a tarball or any other file next to the tree, a file the sums do not list, a missing file, bytes that are not the listed ones, and a link", () => {
    const work = mkdtempSync(join(tmpdir(), "vendor-test-"));
    try {
      const folder = join(work, VENDOR_DIRECTORY);
      const fresh = (): void => { rmSync(folder, { recursive: true, force: true }); mkdirSync(folder, { recursive: true }); cpSync(join(root, VENDOR_DIRECTORY), folder, { recursive: true }); };
      fresh();
      const [first] = Object.keys(readVendored(work).files);
      expect(readVendored(work).tree).toBe(join(folder, TREE_NAME));
      writeFileSync(join(folder, "other-1.0.0.tgz"), "x");
      expect(() => readVendored(work)).toThrow(/no archive/u);
      fresh();
      writeFileSync(join(folder, TREE_NAME, "dist", "extra.js"), "export {};\n");
      expect(() => readVendored(work)).toThrow(/extra\.js/u);
      fresh();
      writeFileSync(join(folder, TREE_NAME, "dist", "bundle.tgz"), "x");
      expect(() => readVendored(work)).toThrow(/bundle\.tgz/u);
      fresh();
      rmSync(join(folder, TREE_NAME, first!));
      expect(() => readVendored(work)).toThrow(first!);
      fresh();
      writeFileSync(join(folder, TREE_NAME, first!), "changed");
      expect(() => readVendored(work)).toThrow(/not the files and bytes/u);
      fresh();
      rmSync(join(folder, TREE_NAME, first!));
      symlinkSync(join(root, "package.json"), join(folder, TREE_NAME, first!));
      expect(() => readVendored(work)).toThrow(/not a plain file/u);
      fresh();
      writeFileSync(join(folder, SUMS_FILE), readFileSync(join(folder, SUMS_FILE), "utf8").replace(/^[0-9a-f]/u, "0"));
      expect(() => readVendored(work)).toThrow(/not the files and bytes/u);
      fresh();
      writeFileSync(join(folder, SUMS_FILE), "");
      expect(() => readVendored(work)).toThrow(/lists no file/u);
    } finally { rmSync(work, { recursive: true, force: true }); }
  });

  it("reads and writes the sums file in sha256sum's format, and refuses a line that is not", () => {
    const files = { "dist/a.js": "a".repeat(64), "package.json": "b".repeat(64) };
    expect(formatSums(files)).toBe(`${"a".repeat(64)}  package/dist/a.js\n${"b".repeat(64)}  package/package.json\n`);
    expect(parseSums(formatSums(files))).toEqual(files);
    for (const bad of ["abc  package/x\n", `${"a".repeat(64)} package/x\n`, `${"a".repeat(64)}  x\n`, `${"a".repeat(64)}  package/x\n${"b".repeat(64)}  package/x\n`]) expect(() => parseSums(bad), bad).toThrow(VendorError);
  });

  // Cloud #429 failed this at the beta preflight: the gate reads every tracked file as plain text with gitleaks' default rules and no allowlist. A hash after a path with "key" or "token" in it
  // and a `":` reads as a leaked key (generic-api-key), so the record is not JSON; this runs the pipeline's own gate over exactly the vendored files.
  describe.runIf(plan === "fail")("gitleaks is required in CI", () => { it("is on PATH", () => { throw new Error(GITLEAKS_MISSING_IN_CI); }); });
  it.skipIf(plan !== "run")("passes the release pipeline's secret-scan gate (gitleaks, its own config, every file read as plain text)", async () => {
    const work = mkdtempSync(join(tmpdir(), "vendor-gate-"));
    try {
      const repo = join(work, "repo"), scratch = join(work, "scratch");
      mkdirSync(scratch);
      cpSync(join(root, VENDOR_DIRECTORY), join(repo, VENDOR_DIRECTORY), { recursive: true });
      const git = (...args: string[]): void => { execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "-C", repo, ...args]); };
      git("init", "-q"); git("add", "--", VENDOR_DIRECTORY); git("commit", "-q", "-m", "vendored files");
      const ports = {
        exec: (cmd: string, args: readonly string[]) => { const r = spawnSync(cmd, [...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); return Promise.resolve({ code: r.status ?? 127, stdout: r.stdout ?? "", stderr: r.stderr ?? "" }); },
        fs: { exists: (p: string) => existsSync(p), readText: (p: string) => readFileSync(p, "utf8") },
      };
      const out = await gate.run({ dirs: { pipeline: root, cloud: repo, out: scratch, work: scratch }, ports, log: () => undefined } as unknown as GateInput);
      expect(out).toEqual({ result: "pass" });
      // The control: the same hashes written as JSON `"path": "sha256"` lines (the first form of the record) are found, so the test would notice that form again.
      const sums = parseSums(readFileSync(join(repo, VENDOR_DIRECTORY, SUMS_FILE), "utf8"));
      writeFileSync(join(repo, VENDOR_DIRECTORY, "files.json"), JSON.stringify({ files: sums }, null, 2));
      git("add", "--", `${VENDOR_DIRECTORY}/files.json`); git("commit", "-q", "-m", "json form");
      expect((await gate.run({ dirs: { pipeline: root, cloud: repo, out: scratch, work: scratch }, ports, log: () => undefined } as unknown as GateInput)).result).toBe("fail");
    } finally { rmSync(work, { recursive: true, force: true }); }
  });

  it("compares a rebuild by the tarball's sha256, size and name, and by the Code commit it names", () => {
    const { record, files } = readVendored(root);
    const same: BuiltRecord = { name: record.name, version: record.version, rovaraCodeSha: record.rovaraCodeSha, file: record.tarball, sha256: record.tarballSha256, bytes: record.tarballBytes, files: Object.keys(files), node: record.node, typescript: record.typescript };
    expect(compareRebuilt(record, same)).toEqual([]);
    expect(compareRebuilt(record, { ...same, sha256: "0".repeat(64) }).join(" ")).toContain("sha256");
    expect(compareRebuilt(record, { ...same, bytes: same.bytes + 1 }).join(" ")).toContain("bytes");
    expect(compareRebuilt(record, { ...same, rovaraCodeSha: "1".repeat(40) }).join(" ")).toContain("another Code commit");
    expect(compareRebuilt(record, { ...same, node: "99.0.0" }).join(" ")).toContain("Node 99.0.0");
  });

  it("compares the tree with the rebuilt tarball's files byte for byte: a changed, an added and a missing file are each found", () => {
    const work = mkdtempSync(join(tmpdir(), "vendor-trees-"));
    try {
      const { tree } = readVendored(root);
      const rebuilt = join(work, "package");
      cpSync(tree, rebuilt, { recursive: true });
      expect(compareTrees(tree, rebuilt)).toEqual([]);
      const files = Object.keys(hashTree(tree));
      writeFileSync(join(rebuilt, files[0]!), Buffer.concat([readFileSync(join(rebuilt, files[0]!)), Buffer.from(" ")]));
      writeFileSync(join(rebuilt, "dist", "added.js"), "export {};\n");
      rmSync(join(rebuilt, files[1]!));
      const found = compareTrees(tree, rebuilt);
      expect(found).toHaveLength(3);
      expect(found.join("\n")).toContain(`${files[0]!} differs from the rebuilt tarball's file`);
      expect(found.join("\n")).toContain("dist/added.js is in the rebuilt tarball but not in the vendored tree");
      expect(found.join("\n")).toContain(`${files[1]!} is in the vendored tree but not in the rebuilt tarball`);
    } finally { rmSync(work, { recursive: true, force: true }); }
  });

  it("holds no copy of the package in Cloud's source: no gateway-client folder, and no 20 lines in a row shared with a module of it", () => {
    expect(existsSync(join(SOURCE, "gateway-client"))).toBe(false);
    const modules = packageModules();
    expect(modules.size).toBeGreaterThanOrEqual(20);
    for (const file of sourceFiles(SOURCE)) {
      const own = meaningfulLines(js(readFileSync(file, "utf8")));
      for (const [name, lines] of modules) expect(sharesRun(own, lines), `${file} repeats ${name}`).toBe(false);
    }
  });

  it("would notice a copy: a package module pasted into Cloud's source is found by the same rule", () => {
    const [name, lines] = [...packageModules()].find(([, l]) => l.length > 60)!;
    const pasted = js(readFileSync(join(root, "node_modules", PACKAGE_NAME, "dist", name), "utf8"));
    expect(sharesRun(meaningfulLines(pasted), lines)).toBe(true);
  });

  it("is imported by its package subpaths only, never by a path into Cloud's server", () => {
    const offenders: string[] = [];
    for (const dir of ["scripts", "tests", "packages"]) {
      for (const file of sourceFiles(join(root, dir))) {
        if (file.includes("node_modules") || file.includes("/dist/") || file.endsWith("gateway-client-vendor.test.ts")) continue;
        if (/cloud-server\/(src|dist)\/gateway-client\//u.test(readFileSync(file, "utf8"))) offenders.push(file);
      }
    }
    expect(offenders).toEqual([]);
  });

  // The "pass" contract the gateway and Cloud both read lives once, in the package (Code moved it there with 0.2.0): Cloud pins its bytes, so a changed contract is a deliberate upgrade.
  it("carries the model gateway token contract, byte for byte what Cloud pins", () => {
    const file = join(root, "node_modules", PACKAGE_NAME, "contracts", "model-gateway-token.v1.json");
    expect(createHash("sha256").update(readFileSync(file)).digest("hex")).toBe("3543671eb6c61e7a621b98320e43dd730e1ae5a58cceb4c3bc710e294cde3d97");
    expect(Object.keys(readVendored(root).files)).toContain("contracts/model-gateway-token.v1.json");
    expect(existsSync(join(root, "contracts", "shared", "model-gateway-token.v1.json"))).toBe(false);
  });

  it("holds a release-guard module and is Code 0.2.0 or newer (the live-gateway gate needs it)", () => {
    const { record, files } = readVendored(root);
    expect(Object.keys(files)).toContain("dist/release-guard.js");
    const [major, minor] = record.version.split(".").map(Number);
    expect(major! > 0 || minor! >= 2).toBe(true);
  });

  it("moves a lockfile entry npm nested under the workspace back to the root, in npm's order, and leaves a clean lock alone", () => {
    const work = mkdtempSync(join(tmpdir(), "vendor-lock-"));
    try {
      const nested = `packages/cloud-server/node_modules/${PACKAGE_NAME}`, entry = { version: "0.2.0", resolved: "file:vendor/x.tgz", integrity: "sha512-x" };
      const path = join(work, "package-lock.json");
      writeFileSync(path, JSON.stringify({ packages: { "": {}, "node_modules/@aws/a": {}, "node_modules/@radix-ui/number": {}, "node_modules/zod": {}, [nested]: entry } }));
      expect(hoistLockEntry(path)).toBe(true);
      const after = JSON.parse(readFileSync(path, "utf8")) as { packages: Record<string, unknown> };
      expect(Object.keys(after.packages)).toEqual(["", "node_modules/@aws/a", `node_modules/${PACKAGE_NAME}`, "node_modules/@radix-ui/number", "node_modules/zod"]);
      expect(after.packages[`node_modules/${PACKAGE_NAME}`]).toEqual(entry);
      expect(hoistLockEntry(path)).toBe(false);
    } finally { rmSync(work, { recursive: true, force: true }); }
  });

  it("verify takes a Code commit only from mainline's history: a commit that exists on a side branch (a fork's, say) is refused, a mainline one is checked out", () => {
    const work = mkdtempSync(join(tmpdir(), "vendor-mainline-"));
    const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t.invalid", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } }).trim();
    try {
      const code = join(work, "code");
      mkdirSync(code);
      git(code, "init", "-q", "-b", "mainline");
      writeFileSync(join(code, "a.txt"), "one");
      git(code, "add", "a.txt"); git(code, "commit", "-q", "-m", "one");
      const reviewed = git(code, "rev-parse", "HEAD");
      writeFileSync(join(code, "a.txt"), "two");
      git(code, "commit", "-q", "-am", "two");
      git(code, "checkout", "-q", "-b", "fork-only", reviewed);
      writeFileSync(join(code, "a.txt"), "planted");
      git(code, "commit", "-q", "-am", "planted");
      const planted = git(code, "rev-parse", "HEAD");
      git(code, "checkout", "-q", "mainline");
      // The planted commit exists in the repository (as a fork's would on GitHub) but is not on mainline.
      const clean = join(work, "clone-a"); mkdirSync(clean);
      fetchMainlineCommit(clean, code, reviewed);
      expect(git(clean, "rev-parse", "HEAD")).toBe(reviewed);
      expect(readFileSync(join(clean, "a.txt"), "utf8")).toBe("one");
      const refused = join(work, "clone-b"); mkdirSync(refused);
      expect(() => fetchMainlineCommit(refused, code, planted)).toThrow(/not on mainline/u);
      expect(existsSync(join(refused, "a.txt"))).toBe(false);
      const bad = join(work, "clone-c"); mkdirSync(bad);
      expect(() => fetchMainlineCommit(bad, code, "main")).toThrow(VendorError);
    } finally { rmSync(work, { recursive: true, force: true }); }
  });
});
