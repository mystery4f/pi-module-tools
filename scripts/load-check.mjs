#!/usr/bin/env node
/**
 * Loads the extension through pi's own loader and prints what pi reports.
 *
 * A failing extension disappears from the session with only a startup line that
 * scrolls away, and the session record keeps no trace of why. This script answers
 * "did my extension load" from the command line, with the loader pi uses, so the
 * error text is exact and no model call is spent.
 *
 * Usage:
 *   node scripts/load-check.mjs                # loads ./src/index.ts
 *   node scripts/load-check.mjs src/other.ts   # any entry
 *
 * Exit code 0 when pi reports no load errors, 1 otherwise.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createEventBus } from "@earendil-works/pi-coding-agent";

const piDist = dirname(fileURLToPath(import.meta.resolve("@earendil-works/pi-coding-agent")));

// `loadExtensions` is not part of the package's public exports. It is reached
// through the package root so a moved internal file fails this check loudly
// instead of turning it into a silent pass.
const loaderUrl = pathToFileURL(join(piDist, "core", "extensions", "loader.js")).href;
const { loadExtensions, createExtensionRuntime } = await import(loaderUrl);

const target = resolve(process.argv[2] ?? "src/index.ts");
const result = await loadExtensions(
  [target],
  process.cwd(),
  createEventBus(),
  createExtensionRuntime(),
);

if (result.errors.length > 0) {
  for (const { path, error } of result.errors) {
    console.error(`${path}\n  ${error}`);
  }
  process.exit(1);
}

const toolNames = result.extensions.flatMap((extension) => [...extension.tools.keys()]);
console.log(
  `${target} loads: ${result.extensions.length} extension(s), ${toolNames.length} tool(s)`,
);
if (toolNames.length > 0) console.log(toolNames.join(", "));

process.exit(0);
