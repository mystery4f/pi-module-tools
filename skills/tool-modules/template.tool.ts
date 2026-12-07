/**
 * Copy this file into a module-tools directory and rename both the file and the
 * tool. Everything below is the part pi needs; delete what the tool does not.
 *
 * The rules, in one line each: no imports, `name` matches `^[a-z][a-z0-9_]*$`,
 * `description` says when to call it, `parameters` is a JSON Schema.
 */

export default {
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

  /**
   * @param args the arguments, already validated against `parameters`
   * @param context `{ cwd, signal, toolCallId }` — the ambient session facts
   */
  execute(
    args: Record<string, unknown>,
    context: { cwd: string; signal?: AbortSignal; toolCallId: string },
  ) {
    if (context.signal?.aborted) return "cancelled";
    return `example_tool saw ${String(args.input)} in ${context.cwd}`;
  },
};
