/**
 * Walking a directory. The suffix and the walk itself are the whole rule, so
 * the fixture covers the three ways a scan goes wrong: a file in the wrong
 * place, a directory that belongs to someone else, and no directory at all.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scanDirectory } from "../../src/scan.js";
import { createScratch, type Scratch } from "../support/scratch.js";

let scratch: Scratch | undefined;

afterEach(() => {
  scratch?.dispose();
  scratch = undefined;
});

describe("scanDirectory", () => {
  it("finds modules at any depth, sorted", () => {
    scratch = createScratch();
    scratch.module("zeta.tool.ts", "zeta");
    scratch.module("nested/alpha.tool.ts", "alpha");

    expect(scanDirectory(scratch.root)).toEqual([
      join(scratch.root, "nested", "alpha.tool.ts"),
      join(scratch.root, "zeta.tool.ts"),
    ]);
  });

  it("ignores everything that is not a .tool.ts file", () => {
    scratch = createScratch();
    scratch.module("echo.tool.ts", "echo");
    scratch.write("notes.md", "# notes");
    scratch.write("helper.ts", "export const helper = 1;");
    scratch.write("script.sh", "echo hi");

    expect(scanDirectory(scratch.root)).toEqual([join(scratch.root, "echo.tool.ts")]);
  });

  it("walks past node_modules and dot directories", () => {
    scratch = createScratch();
    scratch.module("node_modules/pkg/inner.tool.ts", "inner");
    scratch.module(".hidden/hidden.tool.ts", "hidden");

    expect(scanDirectory(scratch.root)).toEqual([]);
  });

  it("answers with no candidates when the directory does not exist", () => {
    expect(scanDirectory(join("does", "not", "exist"))).toEqual([]);
  });
});
