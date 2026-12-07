/**
 * A fake `ExtensionAPI` that records what an extension registers.
 *
 * Tests drive the extension through the same calls pi makes — `registerTool`,
 * `registerCommand`, `on` — and then act on what was recorded. The real
 * `ExtensionAPI` carries far more surface than this plugin touches; the cast in
 * `createFakePi` is the one place that gap is admitted.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import type {
  ExtensionAPI,
  ExtensionCommandContext,
  ExtensionToolContext,
  ToolDefinition,
} from "@earendil-works/pi-coding-agent";

/** One command the extension registered. */
export interface RegisteredCommand {
  readonly description?: string;
  readonly handler: (args: string, ctx: ExtensionCommandContext) => Promise<void> | void;
}

/** One notification the extension pushed to the user. */
export interface Notice {
  readonly message: string;
  readonly level: string;
}

/**
 * The fake. Everything an extension can register has a place to land, so a test
 * asserts on the registration instead of on the extension's internals.
 */
export class FakePi {
  readonly tools = new Map<string, ToolDefinition>();
  readonly commands = new Map<string, RegisteredCommand>();
  readonly handlers = new Map<string, Array<(event: unknown, ctx: unknown) => unknown>>();
  readonly notices: Notice[] = [];

  registerTool(tool: ToolDefinition): void {
    this.tools.set(tool.name, tool);
  }

  /** Tools pi or another plugin registered before this extension loaded. */
  readonly foreignTools: Array<{ name: string }> = [];

  /** Everything registered, this extension's tools included — what pi reports. */
  getAllTools(): unknown[] {
    return [...this.foreignTools, ...[...this.tools.values()]];
  }

  registerCommand(name: string, options: RegisteredCommand): void {
    this.commands.set(name, options);
  }

  on(event: string, handler: (event: unknown, ctx: unknown) => unknown): void {
    const existing = this.handlers.get(event) ?? [];
    existing.push(handler);
    this.handlers.set(event, existing);
  }

  /** Fire every handler of one event, in registration order, and return their results. */
  async fire(event: string, payload: unknown, ctx: unknown): Promise<unknown[]> {
    const results: unknown[] = [];
    for (const handler of this.handlers.get(event) ?? []) {
      results.push(await handler(payload, ctx));
    }
    return results;
  }

  notify(message: string, level = "info"): void {
    this.notices.push({ message, level });
  }
}

/** The fake as pi's own type, for the one call site that needs it. */
export function createFakePi(): FakePi {
  return new FakePi();
}

export function asExtensionAPI(fake: FakePi): ExtensionAPI {
  return fake as unknown as ExtensionAPI;
}

/**
 * The tool context of one call. Only the fields a tool module may read are
 * present; the rest of the real context is UI surface this plugin never uses.
 */
export function createToolContext(
  cwd: string,
  signal = new AbortController().signal,
): ExtensionToolContext {
  return {
    cwd,
    signal,
  } as unknown as ExtensionToolContext;
}
