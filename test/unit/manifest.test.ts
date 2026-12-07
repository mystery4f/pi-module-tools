import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import extension from "../../src/index.js";
import { asExtensionAPI, createFakePi } from "../support/fake-pi.js";

const root = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

describe("package manifest", () => {
  it("declares the source entry pi loads, and that file exists", async () => {
    const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as {
      pi?: { extensions?: string[]; skills?: string[] };
    };

    expect(manifest.pi?.extensions).toEqual(["./src/index.ts"]);
    expect(existsSync(join(root, "src/index.ts"))).toBe(true);
  });

  it("declares the skills directory it ships", async () => {
    const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8")) as {
      pi?: { skills?: string[] };
    };

    expect(manifest.pi?.skills).toEqual(["./skills"]);
  });
});

describe("extension entry", () => {
  it("is a factory that pi can call without a session", () => {
    const fake = createFakePi();
    expect(() => extension(asExtensionAPI(fake))).not.toThrow();
  });
});
