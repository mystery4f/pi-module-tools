/**
 * The decode boundary: a module's default export becomes a tool definition, or
 * a reason it cannot. Every reason names the field and the value found, because
 * the person reading it is the person who wrote the module.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import type { ToolModule } from "./tool-module.js";

const NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

/** Either a usable module or the one sentence that says what is wrong. */
export type DecodeResult =
  | { readonly ok: true; readonly module: ToolModule }
  | { readonly ok: false; readonly reason: string };

/**
 * Validate one module's default export.
 *
 * @param value the default export, as the loader received it
 */
export function decodeModule(value: unknown): DecodeResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fail(`default export is ${describe(value)}, expected an object`);
  }

  const candidate = value as Record<string, unknown>;

  const name = candidate.name;
  if (typeof name !== "string" || name.length === 0) {
    return fail(`name is ${describe(name)}, expected a string`);
  }
  if (!NAME_PATTERN.test(name)) {
    return fail(`name "${name}" must match ^[a-z][a-z0-9_]*$`);
  }

  const description = candidate.description;
  if (typeof description !== "string" || description.trim().length === 0) {
    return fail("description is empty, expected a sentence");
  }

  const label = candidate.label;
  if (label !== undefined && typeof label !== "string") {
    return fail(`label is ${describe(label)}, expected a string`);
  }

  const promptSnippet = candidate.promptSnippet;
  if (promptSnippet !== undefined && typeof promptSnippet !== "string") {
    return fail(`promptSnippet is ${describe(promptSnippet)}, expected a string`);
  }

  const parameters = candidate.parameters;
  if (parameters !== undefined && !isPlainObject(parameters)) {
    return fail(`parameters is ${describe(parameters)}, expected a JSON Schema object`);
  }

  const execute = candidate.execute;
  if (typeof execute !== "function") {
    return fail(`execute is ${describe(execute)}, expected a function`);
  }

  return {
    ok: true,
    module: {
      name,
      description,
      ...(label === undefined ? {} : { label }),
      ...(promptSnippet === undefined ? {} : { promptSnippet }),
      ...(parameters === undefined ? {} : { parameters: parameters as Record<string, unknown> }),
      execute: execute as ToolModule["execute"],
    },
  };
}

function fail(reason: string): DecodeResult {
  return { ok: false, reason };
}

/** JSON Schema only means something when it is an object, not an array or a `null`. */
function isPlainObject(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Names the kind of value found, quoting the short ones so a typo is visible. */
function describe(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "an array";
  if (typeof value === "string") return `a string "${value}"`;
  return typeof value;
}
