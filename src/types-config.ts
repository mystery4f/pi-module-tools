/**
 * The tsconfig a module-tools directory needs for an editor to resolve
 * `pi-module-tools/types`.
 *
 * A module file sits in a directory with no `node_modules`, so TypeScript cannot
 * find the package by name: `paths` is the whole point of this file, and it
 * points at the contract inside the plugin's own install tree. The file is
 * written once and never overwritten — a user who edits it keeps their edit.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { existsSync, statSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";

/** What happened to one directory's tsconfig. */
export interface TypeConfigResult {
  readonly dir: string;
  readonly path: string;
  readonly state: "written" | "present" | "absent" | "failed";
}

/** The file name an editor looks for in the module's own directory. */
export const TYPE_CONFIG_FILE = "tsconfig.json";

/**
 * The tsconfig body.
 *
 * `paths` names the contract relative to the directory holding the tsconfig:
 * `~/.pi/agent` is synced between machines, so an absolute path written on
 * Windows would be wrong on the next machine that opens the same file. When the
 * two live on different drives (Windows), no relative path exists and the
 * absolute one is the only option.
 *
 * @param dir the module-tools directory the tsconfig will sit in
 * @param contractPath absolute path of the plugin's `tool-module.ts`
 */
export function typeConfigFor(dir: string, contractPath: string): Record<string, unknown> {
  return {
    $schema: "https://json.schemastore.org/tsconfig",
    compilerOptions: {
      strict: true,
      noEmit: true,
      module: "nodenext",
      moduleResolution: "nodenext",
      skipLibCheck: true,
      paths: { "pi-module-tools/types": [portablePath(dir, contractPath)] },
    },
    include: ["**/*.tool.ts"],
  };
}

/** A real file counts as the user's own config; a directory of that name does not. */
function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** Forward slashes and no absolute prefix when both paths share a root. */
function portablePath(dir: string, target: string): string {
  const rel = relative(dir, target);
  return isAbsolute(rel) ? target : rel.split("\\").join("/");
}

/**
 * Write the tsconfig into a module-tools directory when it has none.
 *
 * A directory that does not exist is left alone: creating it would mean writing
 * files into a place the user never asked for. An existing tsconfig is reported,
 * not touched.
 */
export function ensureTypeConfig(dir: string, contractPath: string): TypeConfigResult {
  const path = join(dir, TYPE_CONFIG_FILE);
  if (!existsSync(dir)) return { dir, path, state: "absent" };
  if (isFile(path)) return { dir, path, state: "present" };
  try {
    writeFileSync(path, `${JSON.stringify(typeConfigFor(dir, contractPath), null, 2)}\n`, "utf8");
    return { dir, path, state: "written" };
  } catch {
    return { dir, path, state: "failed" };
  }
}
