/**
 * Copy this file into a module-tools directory and rename both the file and the
 * tool. Everything below is the part pi needs; delete what the tool does not.
 *
 * The rules, in one line each: type imports only, `name` matches
 * `^[a-z][a-z0-9_]*$`, `description` says when to call it, `parameters` is a
 * JSON Schema. The type import is erased before the module runs, so the module
 * still loads in a project with no `node_modules`.
 */

import type { ToolModule } from "pi-module-tools/types";

const tool: ToolModule = {
  name: "example_tool",
  label: "Example",
  description: "One sentence on what this does and when a model should call it.",
  promptSnippet: "Example: does the one thing.",
  parameters: {
    type: "object",
    properties: {
      input: { type: "string", description: "What the tool works on." },
    },
    required: ["input"],
  },

  // `args` is validated against `parameters`; `context` is the ambient session.
  execute(args, context) {
    if (context.signal?.aborted) return "cancelled";
    return `example_tool saw ${String(args.input)} in ${context.cwd}`;
  },
};

export default tool;
