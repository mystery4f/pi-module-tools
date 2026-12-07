/**
 * A scratch directory per test, removed afterwards.
 *
 * Tool modules are ordinary files, so the loader tests write real `.tool.ts`
 * files and load them with Node's own TypeScript support: the test drives the
 * same path a user does, not a mock of it.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** A directory that exists for the length of one test. */
export interface Scratch {
  readonly root: string;
  /** Write one file, creating its parent directories. Returns the absolute path. */
  write(relativePath: string, content: string): string;
  /** Write a module that validly declares the given tool name. */
  module(relativePath: string, name: string, body?: string): string;
  /** Remove the whole tree. */
  dispose(): void;
}

/** Create a scratch tree. Call `dispose()` when the test ends. */
export function createScratch(): Scratch {
  const root = mkdtempSync(join(tmpdir(), "pi-module-tools-"));
  return {
    root,
    write(relativePath, content) {
      const file = join(root, relativePath);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content, "utf8");
      return file;
    },
    module(relativePath, name, body = `return ${JSON.stringify(name)};`) {
      return this.write(
        relativePath,
        [
          "export default {",
          `  name: ${JSON.stringify(name)},`,
          `  description: "The ${name} tool.",`,
          `  execute(args) { ${body} },`,
          "};",
          "",
        ].join("\n"),
      );
    },
    dispose() {
      rmSync(root, { recursive: true, force: true });
    },
  };
}
