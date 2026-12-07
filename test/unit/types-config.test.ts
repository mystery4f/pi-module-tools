import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ensureTypeConfig, TYPE_CONFIG_FILE, typeConfigFor } from "../../src/types-config.js";
import { createScratch } from "../support/scratch.js";

const CONTRACT = "C:/plugins/pi-module-tools/src/tool-module.ts";

describe("typeConfigFor", () => {
  it("points the subpath at the contract and covers module files only", () => {
    const config = typeConfigFor("C:/modules", CONTRACT) as {
      compilerOptions: { paths: Record<string, string[]> };
      include: string[];
    };
    expect(config.compilerOptions.paths["pi-module-tools/types"]).toEqual([
      "../plugins/pi-module-tools/src/tool-module.ts",
    ]);
    expect(config.include).toEqual(["**/*.tool.ts"]);
  });
});

describe("ensureTypeConfig", () => {
  it("writes a path relative to the module-tools directory, not an absolute one", () => {
    const dir = createScratch();
    try {
      const result = ensureTypeConfig(dir.root, join(dir.root, "plugin/src/tool-module.ts"));
      const written = JSON.parse(readFileSync(result.path, "utf8")) as {
        compilerOptions: { paths: Record<string, string[]> };
      };
      expect(written.compilerOptions.paths["pi-module-tools/types"]).toEqual([
        "plugin/src/tool-module.ts",
      ]);
    } finally {
      dir.dispose();
    }
  });

  it("writes the file into an existing directory", () => {
    const dir = createScratch();
    try {
      const result = ensureTypeConfig(dir.root, CONTRACT);
      expect(result.state).toBe("written");
      const written = JSON.parse(readFileSync(result.path, "utf8")) as Record<string, unknown>;
      expect(written).toEqual(typeConfigFor(dir.root, CONTRACT));
    } finally {
      dir.dispose();
    }
  });

  it("never overwrites a file the user already has", () => {
    const dir = createScratch();
    try {
      writeFileSync(join(dir.root, TYPE_CONFIG_FILE), "// mine\n", "utf8");
      const result = ensureTypeConfig(dir.root, CONTRACT);
      expect(result.state).toBe("present");
      expect(readFileSync(result.path, "utf8")).toBe("// mine\n");
    } finally {
      dir.dispose();
    }
  });

  it("leaves a directory that does not exist alone", () => {
    const dir = createScratch();
    try {
      const missing = join(dir.root, "not-here");
      const result = ensureTypeConfig(missing, CONTRACT);
      expect(result.state).toBe("absent");
      expect(existsSync(missing)).toBe(false);
    } finally {
      dir.dispose();
    }
  });

  it("reports a failure instead of throwing when the path cannot be written", () => {
    const dir = createScratch();
    try {
      // A directory named tsconfig.json makes the write fail on every platform.
      mkdirSync(join(dir.root, TYPE_CONFIG_FILE));
      const result = ensureTypeConfig(dir.root, CONTRACT);
      expect(result.state).toBe("failed");
    } finally {
      dir.dispose();
    }
  });
});
