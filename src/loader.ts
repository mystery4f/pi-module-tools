/**
 * Turning candidates into tool definitions, and deciding which module owns a
 * name when two do. No pi API here: the report is data, so a test can assert on
 * it and the command can print it without registering anything.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { decodeModule } from "./decode.js";
import { scanDirectory } from "./scan.js";
import type { ToolModule } from "./tool-module.js";

/** Which of the two directories a module came from. */
export type Scope = "global" | "project";

/** A module that will become a tool. */
export interface LoadedModule {
  readonly file: string;
  readonly scope: Scope;
  readonly module: ToolModule;
}

/** A module that was found and not used, with the one sentence saying why. */
export interface RefusedModule {
  readonly file: string;
  readonly scope: Scope;
  readonly reason: string;
}

/** What one scan found. */
export interface LoadReport {
  readonly loaded: readonly LoadedModule[];
  /** Global modules a project module took the name from. */
  readonly replaced: readonly RefusedModule[];
  readonly skipped: readonly RefusedModule[];
}

/** Everything the scan depends on, so a test can point it at a fixture tree. */
export interface LoadOptions {
  readonly globalDir: string;
  readonly projectDir: string;
  /** Names pi or another plugin already registered; never shadowed. */
  readonly foreignNames: Iterable<string>;
  /** Reads a module's default export. Throws when the file cannot be loaded. */
  readonly importFile: (file: string) => unknown;
  /** File discovery for one directory; defaults to reading it from disk. */
  readonly scan?: (directory: string) => string[];
}

type Decoded = LoadedModule;

/**
 * Scan both directories and resolve every name.
 *
 * @param options the roots, the names to leave alone, and the import seam
 */
export function loadModules(options: LoadOptions): LoadReport {
  const foreign = new Set(options.foreignNames);
  const decoded: Decoded[] = [];
  const skipped: RefusedModule[] = [];

  for (const candidate of candidatesOf(options)) {
    const module = readModule(candidate, options.importFile, foreign, skipped);
    if (module !== undefined) decoded.push({ ...candidate, module });
  }

  const loaded: LoadedModule[] = [];
  const replaced: RefusedModule[] = [];
  for (const [name, group] of groupByName(decoded)) {
    const project = soleOf(group, "project", name, skipped);
    const global = soleOf(group, "global", name, skipped);
    if (project !== undefined) {
      loaded.push(project);
      if (global !== undefined) {
        replaced.push({ ...global, reason: `replaced by the project module at ${project.file}` });
      }
    } else if (global !== undefined) {
      loaded.push(global);
    }
  }

  loaded.sort((left, right) => left.module.name.localeCompare(right.module.name));
  return { loaded, replaced, skipped };
}

function candidatesOf(options: LoadOptions): Array<{ file: string; scope: Scope }> {
  const scan = options.scan ?? scanDirectory;
  return [
    ...scan(options.globalDir).map((file) => ({ file, scope: "global" as const })),
    ...scan(options.projectDir).map((file) => ({ file, scope: "project" as const })),
  ];
}

function readModule(
  candidate: { file: string; scope: Scope },
  importFile: (file: string) => unknown,
  foreign: ReadonlySet<string>,
  skipped: RefusedModule[],
): ToolModule | undefined {
  let exported: unknown;
  try {
    exported = importFile(candidate.file);
  } catch (error) {
    skipped.push({ ...candidate, reason: `could not be loaded: ${messageOf(error)}` });
    return undefined;
  }

  const decoded = decodeModule(exported);
  if (!decoded.ok) {
    skipped.push({ ...candidate, reason: decoded.reason });
    return undefined;
  }
  if (foreign.has(decoded.module.name)) {
    skipped.push({ ...candidate, reason: `"${decoded.module.name}" is already a registered tool` });
    return undefined;
  }
  return decoded.module;
}

function groupByName(modules: readonly Decoded[]): Map<string, Decoded[]> {
  const groups = new Map<string, Decoded[]>();
  for (const module of modules) {
    const group = groups.get(module.module.name);
    if (group === undefined) groups.set(module.module.name, [module]);
    else group.push(module);
  }
  return groups;
}

/**
 * The one module of this scope declaring the name, or `undefined` — with both
 * files refused when the scope holds two, because neither is more right.
 */
function soleOf(
  group: readonly Decoded[],
  scope: Scope,
  name: string,
  skipped: RefusedModule[],
): Decoded | undefined {
  const same = group.filter((module) => module.scope === scope);
  if (same.length === 0) return undefined;
  if (same.length === 1) return same[0];
  for (const module of same) {
    skipped.push({
      ...module,
      reason: `two ${scope} modules declare "${name}": ${same.map((one) => one.file).join(" and ")}`,
    });
  }
  return undefined;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
