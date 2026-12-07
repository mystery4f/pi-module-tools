/**
 * What a module may return, and how it reaches the model.
 *
 * A string is the common case: it is the answer. An object is shown as JSON so
 * the model reads the same shape the module produced. A full tool result passes
 * through untouched, which is how a module reports an error or ships details.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import type { AgentToolResult } from "@earendil-works/pi-coding-agent";

/** Any value a module returned, in the shape pi expects back. */
export function toToolResult(value: unknown): AgentToolResult {
  if (isToolResult(value)) return value;
  if (typeof value === "string") {
    return { content: [{ type: "text", text: value }], details: undefined };
  }
  return {
    content: [{ type: "text", text: serialise(value) }],
    details: value as never,
  };
}

/**
 * A value that already is a tool result: content plus the required `details`.
 *
 * Only the shape is checked. A module that builds one by hand has already
 * decided what the model sees, and rewriting it would hide that decision.
 */
function isToolResult(value: unknown): value is AgentToolResult {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { content?: unknown; details?: unknown };
  if (!Array.isArray(candidate.content)) return false;
  return candidate.content.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as { type?: unknown }).type === "string",
  );
}

function serialise(value: unknown): string {
  if (value === undefined) return "";
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
}
