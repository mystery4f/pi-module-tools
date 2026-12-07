/**
 * The contract a `.tool.ts` module implements.
 *
 * A module imports nothing at runtime, so it loads in a project that has no
 * `node_modules`. The types below are for the editor only — import them with
 * `import type { ToolModule } from "pi-module-tools/types"` and Node erases the
 * line before resolving anything. The loader validates the same fields again at
 * load time, where a type cannot help.
 *
 * @example
 * ```ts
 * export default {
 *   name: "echo_text",
 *   description: "Echo the given text back.",
 *   parameters: {
 *     type: "object",
 *     properties: { text: { type: "string" } },
 *     required: ["text"],
 *   },
 *   execute(args) {
 *     return String(args.text);
 *   },
 * };
 * ```
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

/** What a module may read while it runs. Ambient session facts, not the pi API. */
export interface ToolModuleContext {
  /** Working directory of the session at call time. */
  readonly cwd: string;
  /** Aborted when the user cancels the call. */
  readonly signal: AbortSignal | undefined;
  /** Identifier of this call, for logging. */
  readonly toolCallId: string;
}

/** The tool definition a module default-exports. */
export interface ToolModule {
  /** Tool name the model calls. Matches `^[a-z][a-z0-9_]*$`. */
  readonly name: string;
  /** Display name for the UI. Defaults to `name`. */
  readonly label?: string;
  /** What the tool does and when to call it. */
  readonly description: string;
  /** One line for the system prompt's tool list. */
  readonly promptSnippet?: string;
  /** JSON Schema of the arguments; absent means the tool takes none. */
  readonly parameters?: Record<string, unknown>;
  /** Runs the tool. A string, an object or a tool result is returned as-is. */
  readonly execute: (
    args: Record<string, unknown>,
    context: ToolModuleContext,
  ) => unknown | Promise<unknown>;
}
