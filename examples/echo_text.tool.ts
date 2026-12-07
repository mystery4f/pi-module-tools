/**
 * The worked example the skill points at: the smallest module that is still
 * useful, and the one to copy when starting a new tool.
 *
 * Copy it into `~/.pi/agent/module-tools/` (or `<project>/.pi/module-tools/`)
 * and it becomes a tool in the next session.
 */

import type { ToolModule } from "pi-module-tools/types";

const tool: ToolModule = {
  name: "echo_text",
  description: "Echo the given text back unchanged. Useful for checking that tool modules load.",
  parameters: {
    type: "object",
    properties: { text: { type: "string", description: "Text to echo." } },
    required: ["text"],
  },
  execute(args) {
    return String(args.text);
  },
};

export default tool;
