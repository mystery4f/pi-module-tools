import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { handleCommand } from "./command.js";
import { createController } from "./extension.js";
import { defaultRoots } from "./roots.js";

/**
 * Extension entry. It wires three things and decides nothing: the controller
 * (scan and registration), the command (inspection), and the roots (paths).
 *
 * The command is registered now; the scan waits for `session_start`, where pi
 * can answer what tools already exist and the session's own directory is known.
 * The same hook gives each module-tools directory its editor tsconfig, so the
 * `pi-module-tools/types` import in a module resolves in an editor.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

export { decodeModule } from "./decode.js";
export type { LoadedModule, LoadReport, RefusedModule, Scope } from "./loader.js";
export type { ToolModule, ToolModuleContext } from "./tool-module.js";

export default function extension(pi: ExtensionAPI): void {
  const controller = createController(pi, defaultRoots(process.cwd()));

  pi.registerCommand("module-tools", {
    description: "List, check or reload the tool modules in the module-tools directories.",
    handler: (args, ctx) => handleCommand(args, ctx, controller),
  });

  pi.on("session_start", (_event, ctx) => {
    controller.rescan(defaultRoots(ctx.cwd));
    controller.ensureTypes();
  });
}
