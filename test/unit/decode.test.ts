/**
 * The decode boundary. Every reason a module can be refused has a test, because
 * the reason is the only thing the person who wrote it sees.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { describe, expect, it } from "vitest";
import { decodeModule } from "../../src/decode.js";

const valid = () => ({
  name: "echo_text",
  description: "Echo the given text.",
  parameters: { type: "object", properties: { text: { type: "string" } } },
  execute: () => "echo",
});

describe("decodeModule", () => {
  it("accepts a plain object with the four required fields", () => {
    const result = decodeModule(valid());
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.module.name).toBe("echo_text");
  });

  it("keeps optional fields, and leaves them out when absent", () => {
    const withAll = decodeModule({ ...valid(), label: "Echo", promptSnippet: "Echo text." });
    expect(withAll.ok && withAll.module.label).toBe("Echo");

    const minimal = decodeModule(valid());
    expect(minimal.ok && "label" in minimal.module).toBe(false);
    expect(minimal.ok && "parameters" in minimal.module).toBe(true);
  });

  it("refuses a default export that is not an object", () => {
    const result = decodeModule("nope");
    expect(result).toEqual({
      ok: false,
      reason: 'default export is a string "nope", expected an object',
    });
  });

  it("refuses an array", () => {
    const result = decodeModule([]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("an array");
  });

  it("names the field and the value when the name is wrong", () => {
    const result = decodeModule({ ...valid(), name: "Echo Text" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('name "Echo Text" must match ^[a-z][a-z0-9_]*$');
  });

  it("refuses an empty description", () => {
    const result = decodeModule({ ...valid(), description: "   " });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("description is empty, expected a sentence");
  });

  it("refuses parameters that are not a schema object", () => {
    const result = decodeModule({ ...valid(), parameters: "text" });
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(result.reason).toBe('parameters is a string "text", expected a JSON Schema object');
  });

  it("refuses a module without execute", () => {
    const result = decodeModule({ ...valid(), execute: undefined });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("execute is undefined, expected a function");
  });
});
