// The vendored gateway client (scripts/gateway-client-vendor.ts, docs/gateway-client.md): Cloud holds one tarball of Rovara Code's package and no source of it.
// The network check (`verify`: a rebuild from a public clone) runs in CI's own job; everything that needs no network is pinned here.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, cpSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { checkVendored, compareRebuilt, fetchMainlineCommit, hoistLockEntry, PACKAGE_NAME, readVendored, VendorError, VENDOR_DIRECTORY, type VendorRecord } from "../../scripts/gateway-client-vendor.js";

const root = join(import.meta.dirname, "..", "..");
const SOURCE = join(root, "packages/cloud-server/src");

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
  it("is exactly one tarball whose bytes are the record's", () => {
    const { record, tarball } = readVendored(root);
    expect(readdirSync(join(root, VENDOR_DIRECTORY)).sort()).toEqual(["gateway-client.json", record.file]);
    expect(createHash("sha256").update(tarball).digest("hex")).toBe(record.sha256);
    expect(record.name).toBe(PACKAGE_NAME);
    expect(record.file).toBe("preplabsai-rovara-gateway-client-" + record.version + ".tgz");
  });

  it("agrees with the dependency line, the lockfile's integrity and the installed copy (a linked or edited build fails here)", () => {
    expect(checkVendored(root)).toEqual([]);
  });

  it("refuses a second tarball, and bytes that are not the record's", () => {
    const work = mkdtempSync(join(tmpdir(), "vendor-test-"));
    try {
      const folder = join(work, VENDOR_DIRECTORY);
      mkdirSync(folder, { recursive: true });
      cpSync(join(root, VENDOR_DIRECTORY), folder, { recursive: true });
      writeFileSync(join(folder, "other-1.0.0.tgz"), "x");
      expect(() => readVendored(work)).toThrow(VendorError);
      rmSync(join(folder, "other-1.0.0.tgz"));
      const record = JSON.parse(readFileSync(join(folder, "gateway-client.json"), "utf8")) as VendorRecord;
      writeFileSync(join(folder, record.file), "not the tarball");
      expect(() => readVendored(work)).toThrow(/not the bytes/u);
    } finally { rmSync(work, { recursive: true, force: true }); }
  });

  it("compares a rebuild by bytes and by the Code commit it names", () => {
    const { record } = readVendored(root);
    expect(compareRebuilt(record, record)).toEqual([]);
    expect(compareRebuilt(record, { ...record, sha256: "0".repeat(64) }).join(" ")).toContain("sha256");
    expect(compareRebuilt(record, { ...record, rovaraCodeSha: "1".repeat(40) }).join(" ")).toContain("another Code commit");
    expect(compareRebuilt(record, { ...record, node: "99.0.0" }).join(" ")).toContain("Node 99.0.0");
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
    expect(readVendored(root).record.files).toContain("contracts/model-gateway-token.v1.json");
    expect(existsSync(join(root, "contracts", "shared", "model-gateway-token.v1.json"))).toBe(false);
  });

  it("holds a release-guard module and is Code 0.2.0 or newer (the live-gateway gate needs it)", () => {
    const { record } = readVendored(root);
    expect(record.files).toContain("dist/release-guard.js");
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
