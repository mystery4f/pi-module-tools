/**
 * The whole path, without a mock in the middle: real `.tool.ts` files in a real
 * directory, loaded the way a session loads them, registered into a fake pi and
 * called. If this passes, `/module-tools check` works in a session too.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { handleCommand } from "../../src/command.js";
import { createController } from "../../src/extension.js";
import { createModuleImporter } from "../../src/import-file.js";
import extension from "../../src/index.js";
import type { Roots } from "../../src/roots.js";
import { asExtensionAPI, createFakePi, createToolContext } from "../support/fake-pi.js";
import { createScratch, type Scratch } from "../support/scratch.js";

const importer = createModuleImporter(import.meta.filename);

let scratch: Scratch | undefined;

afterEach(() => {
  scratch?.dispose();
  scratch = undefined;
});

/** One session: a scratch tree, its two roots, and the fake pi. */
function session() {
  const tree = createScratch();
  scratch = tree;
  const roots: Roots = {
    globalDir: join(tree.root, "global"),
    projectDir: join(tree.root, "project"),
  };
  const pi = createFakePi();
  const controller = createController(
    pi as unknown as Parameters<typeof createController>[0],
    roots,
    importer,
  );
  return { tree, roots, pi, controller };
}

describe("the extension in a session", () => {
  it("registers a module from the global directory and runs it", async () => {
    const { tree, pi, controller } = session();
    tree.module("global/echo.tool.ts", "echo_text", 'return "echo: " + args.text;');

    controller.rescan();

    const tool = pi.tools.get("echo_text");
    expect(tool).toBeDefined();
    const result = await tool?.execute(
      "call-1",
      { text: "hello" },
      undefined,
      undefined,
      createToolContext(tree.root),
    );
    expect(result?.content).toEqual([{ type: "text", text: "echo: hello" }]);
  });

  it("lets the project module win, and says which file was replaced", () => {
    const { tree, pi, controller } = session();
    const global = tree.module("global/greet.tool.ts", "greet", 'return "global";');
    const project = tree.module("project/greet.tool.ts", "greet", 'return "project";');

    const report = controller.rescan();

    expect(report.loaded.map((one) => one.file)).toEqual([project]);
    expect(report.replaced.map((one) => one.file)).toEqual([global]);
    expect(pi.tools.size).toBe(1);
  });

  it("picks up a module written after the first scan", async () => {
    const { tree, pi, controller } = session();
    controller.rescan();
    expect(pi.tools.size).toBe(0);

    tree.module("global/late.tool.ts", "late_tool", 'return "late";');
    const report = controller.rescan();

    expect(report.loaded.map((one) => one.module.name)).toEqual(["late_tool"]);
    expect(pi.tools.has("late_tool")).toBe(true);
  });

  it("never takes a name another plugin registered", () => {
    const { tree, pi, controller } = session();
    pi.foreignTools.push({ name: "bash" });
    tree.module("global/bash.tool.ts", "bash");

    const report = controller.rescan();

    expect(report.skipped[0]?.reason).toBe('"bash" is already a registered tool');
    expect(pi.tools.size).toBe(0);
  });
});

describe("/module-tools", () => {
  it("lists what the last scan decided", async () => {
    const { tree, controller } = session();
    tree.module("global/echo.tool.ts", "echo_text");
    tree.write("global/broken.tool.ts", 'export default { name: "Bad Name", description: "x" };\n');
    controller.rescan();

    const lines: string[] = [];
    const ctx = commandContext(lines);
    await handleCommand("list", ctx, controller);

    const output = lines.join("\n");
    expect(output).toContain("module-tools: 1 loaded, 0 replaced, 1 skipped");
    expect(output).toContain("echo.tool.ts (global)");
    expect(output).toContain("must match ^[a-z][a-z0-9_]*$");
  });

  it("reports an unknown subcommand with the usage line", async () => {
    const { controller } = session();
    const lines: string[] = [];
    await handleCommand("nonsense", commandContext(lines), controller);
    expect(lines.join("\n")).toContain("usage: /module-tools [list|check|reload|types]");
  });
});

/** A command context that records what the command told the user. */
function commandContext(lines: string[]) {
  return {
    ui: {
      notify(message: string) {
        lines.push(message);
      },
    },
  } as unknown as Parameters<typeof handleCommand>[1];
}

describe("the extension entry", () => {
  it("registers the command, and scans only once a session starts", () => {
    const pi = createFakePi();
    extension(asExtensionAPI(pi));

    expect(pi.commands.has("module-tools")).toBe(true);
    expect(pi.tools.size).toBe(0);
    expect(pi.handlers.get("session_start")).toHaveLength(1);
  });
});
