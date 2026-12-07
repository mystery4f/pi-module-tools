/**
 * Precedence and refusal. Every rule in ADR 0003 has a test here, because a
 * rule only shows itself when two modules disagree about a name.
 *
 * The directory walk is injected, so each test states its candidates instead of
 * building a tree; `test/integration` covers the real filesystem.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type LoadOptions, loadModules } from "../../src/loader.js";

const globalDir = join("home", "module-tools");
const projectDir = join("work", "project", ".pi", "module-tools");
const globalFile = join(globalDir, "echo.tool.ts");
const projectFile = join(projectDir, "echo.tool.ts");

const moduleOf = (name: string) => ({
  name,
  description: `The ${name} tool.`,
  execute: () => name,
});

/** One scan over the files the test names, keyed by absolute path. */
function scan(files: Record<string, unknown>, foreignNames: string[] = []) {
  const options: LoadOptions = {
    globalDir,
    projectDir,
    foreignNames,
    importFile: (file) => {
      if (!(file in files)) throw new Error(`ENOENT: ${file}`);
      return files[file];
    },
    scan: (directory) =>
      Object.keys(files)
        .filter((file) => file.startsWith(`${directory}\\`) || file.startsWith(`${directory}/`))
        .sort(),
  };
  return loadModules(options);
}

describe("loadModules", () => {
  it("loads a global module on its own", () => {
    const report = scan({ [globalFile]: moduleOf("echo") });
    expect(report.loaded.map((one) => one.module.name)).toEqual(["echo"]);
    expect(report.loaded[0]?.scope).toBe("global");
    expect(report.skipped).toEqual([]);
  });

  it("lets a project module take a name from a global one, naming both files", () => {
    const report = scan({ [globalFile]: moduleOf("echo"), [projectFile]: moduleOf("echo") });
    expect(report.loaded).toHaveLength(1);
    expect(report.loaded[0]?.scope).toBe("project");
    expect(report.replaced[0]?.file).toBe(globalFile);
    expect(report.replaced[0]?.reason).toContain(projectFile);
  });

  it("refuses both modules when one scope declares a name twice", () => {
    const second = join(globalDir, "other.tool.ts");
    const report = scan({ [globalFile]: moduleOf("echo"), [second]: moduleOf("echo") });
    expect(report.loaded).toEqual([]);
    expect(report.skipped.map((one) => one.file).sort()).toEqual([globalFile, second].sort());
    expect(report.skipped[0]?.reason).toContain('two global modules declare "echo"');
  });

  it("never shadows a tool pi or another plugin registered", () => {
    const report = scan({ [globalFile]: moduleOf("bash") }, ["bash"]);
    expect(report.loaded).toEqual([]);
    expect(report.skipped[0]?.reason).toBe('"bash" is already a registered tool');
  });

  it("skips a module that fails validation, and keeps the rest", () => {
    const broken = join(globalDir, "broken.tool.ts");
    const report = scan({ [globalFile]: moduleOf("echo"), [broken]: { name: "Bad Name" } });
    expect(report.loaded.map((one) => one.module.name)).toEqual(["echo"]);
    expect(report.skipped[0]?.file).toBe(broken);
    expect(report.skipped[0]?.reason).toContain("must match");
  });

  it("skips a module whose import throws, and keeps the rest", () => {
    const broken = join(globalDir, "broken.tool.ts");
    const failing = loadModules({
      globalDir,
      projectDir,
      foreignNames: [],
      importFile: (file) => {
        if (file === broken) throw new Error("SyntaxError: Unexpected token '}'");
        return moduleOf("echo");
      },
      scan: (directory) => (directory === globalDir ? [globalFile, broken] : []),
    });
    expect(failing.loaded.map((one) => one.module.name)).toEqual(["echo"]);
    expect(failing.skipped[0]?.reason).toBe(
      "could not be loaded: SyntaxError: Unexpected token '}'",
    );
  });
});
