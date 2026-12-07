/**
 * Wiring the scan to pi. One controller owns the scan, the names already
 * registered, and the last report, so `list` and `check` answer from the same
 * state instead of re-deriving it.
 *
 * Registration happens on `session_start`, not while the extension loads: pi
 * only answers `getAllTools()` after the runtime binds, and a module that took
 * a built-in tool's name would overwrite it — the check has to run before the
 * registration, so the registration has to wait.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import type { ExtensionAPI, ToolDefinition } from "@earendil-works/pi-coding-agent";
import { createModuleImporter } from "./import-file.js";
import { type LoadReport, loadModules } from "./loader.js";
import type { Roots } from "./roots.js";
import type { ToolModule } from "./tool-module.js";
import { toToolResult } from "./tool-result.js";

/** Turns a module into the definition pi registers. */
export function toolDefinitionOf(module: ToolModule): ToolDefinition {
  return {
    name: module.name,
    label: module.label ?? module.name,
    description: module.description,
    ...(module.promptSnippet === undefined ? {} : { promptSnippet: module.promptSnippet }),
    parameters: (module.parameters ?? {
      type: "object",
      properties: {},
    }) as ToolDefinition["parameters"],
    async execute(toolCallId, args, signal, _onUpdate, ctx) {
      return toToolResult(
        await module.execute(args as Record<string, unknown>, {
          cwd: ctx.cwd,
          signal,
          toolCallId,
        }),
      );
    },
  };
}

/** The scan as the command sees it. */
export interface Controller {
  /** The two directories of the session in effect. */
  roots(): Roots;
  /** The report the last scan produced. */
  report(): LoadReport;
  /** Scan again, registering modules that were not registered yet. */
  rescan(roots?: Roots): LoadReport;
}

/**
 * Build the controller for one session.
 *
 * @param pi the extension API, used to register tools and to ask what exists
 * @param initialRoots the directories until a session says otherwise
 * @param importFile reads a module file; injectable for tests
 */
export function createController(
  pi: ExtensionAPI,
  initialRoots: Roots,
  importFile: (file: string) => unknown = createModuleImporter(import.meta.filename),
): Controller {
  const registered = new Set<string>();
  let roots = initialRoots;
  let report: LoadReport = { loaded: [], replaced: [], skipped: [] };

  const rescan = (nextRoots?: Roots): LoadReport => {
    if (nextRoots !== undefined) roots = nextRoots;
    const current = roots;
    const next = loadModules({
      globalDir: current.globalDir,
      projectDir: current.projectDir,
      foreignNames: foreignNames(pi, registered),
      importFile,
    });
    for (const loaded of next.loaded) {
      if (registered.has(loaded.module.name)) continue;
      pi.registerTool(toolDefinitionOf(loaded.module));
      registered.add(loaded.module.name);
    }
    report = next;
    return next;
  };

  return { roots: () => roots, report: () => report, rescan };
}

/**
 * Names a module may not take: everything pi or another plugin registered,
 * plus what this session already registered. A module never shadows a tool.
 */
function foreignNames(pi: ExtensionAPI, registered: ReadonlySet<string>): string[] {
  const names = new Set(registered);
  for (const tool of pi.getAllTools()) names.add(tool.name);
  return [...names];
}
