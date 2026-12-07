/**
 * Finding candidates on disk. Only the suffix decides what is a tool module;
 * everything else in the directory belongs to someone else.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";

/** The one suffix a tool module carries. */
export const MODULE_SUFFIX = ".tool.ts";

/** Directories holding someone else's files, walked past rather than into. */
const SKIPPED_DIRECTORIES = new Set(["node_modules"]);

/**
 * Every tool module under one directory, sorted so two scans of the same tree
 * produce the same report.
 *
 * A directory that does not exist is no candidates, not an error: a fresh
 * install has no `module-tools/` directory at all.
 *
 * @param root absolute path of a module-tools directory
 * @param isFile the suffix test, overridable so a test can scan a fixture tree
 */
export function scanDirectory(root: string, isFile = isModuleFile): string[] {
  const found: string[] = [];
  walk(root, found, isFile);
  return found.sort();
}

function walk(directory: string, found: string[], isFile: (name: string) => boolean): void {
  const entries = readEntries(directory);
  if (entries === undefined) return;

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith(".") || SKIPPED_DIRECTORIES.has(entry.name)) continue;
      walk(path, found, isFile);
      continue;
    }
    if (entry.isFile() && isFile(entry.name)) found.push(path);
  }
}

function isModuleFile(name: string): boolean {
  return name.endsWith(MODULE_SUFFIX);
}

/** A missing or unreadable directory is the same answer: nothing to scan. */
function readEntries(directory: string) {
  try {
    return readdirSync(directory, { withFileTypes: true });
  } catch {
    return undefined;
  }
}
