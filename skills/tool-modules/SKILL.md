---
name: tool-modules
description: Write a pi tool as a TypeScript file — the contract, both module-tools directories, the naming rule, the editor tsconfig, and how to check that it loaded. Use when the user asks for a new tool, a reusable helper the model should call, when a `.tool.ts` module is skipped and needs fixing, or when an editor reports TS2307 on pi-module-tools/types.
---

# Tool modules

A tool module is one `.tool.ts` file in a module-tools directory. Drop the file,
the next session has the tool. No wrapper, no registration, no build step.

## Where the file goes

- Global, every project — `~/.pi/agent/module-tools/<name>.tool.ts`
- This project only — `<project>/.pi/module-tools/<name>.tool.ts`

A project module wins when both declare the same tool name. Nothing else is
shared: the two directories are read separately and the report names both files.

## The contract

The file default-exports one plain object:

```ts
export default {
  name: "read_changelog",        // ^[a-z][a-z0-9_]*$ — the name the model calls
  description: "",               // what it does and when to call it; required
  parameters: {                  // JSON Schema; omit it when the tool takes nothing
    type: "object",
    properties: { path: { type: "string", description: "Directory to read." } },
    required: ["path"],
  },
  execute(args, context) {},     // returns a string, an object, or a tool result
};
```

Optional fields: `label` (display name in the UI), `promptSnippet` (one line in
the system prompt's tool list).

`context` carries `cwd`, `signal` and `toolCallId`. Nothing else — a module gets
no pi API.

## Rules that make a module load

- **Type imports only.** A module runs in a project that may have no
  `node_modules`, so a value import fails at load. A type import costs nothing:
  Node erases it before resolving anything. Write the module against the shipped
  interface and the editor checks every field:

  ```ts
  import type { ToolModule } from "pi-module-tools/types";

  const tool: ToolModule = { /* ... */ };
  export default tool;
  ```

  The type resolves from an editor or `tsc` once the package is reachable — the
  plugin's own install tree for a global module, or `npm i -D pi-module-tools`
  (or a `paths` entry) for a project one. Resolving it is an authoring concern:
  the module loads with or without it.
- **Plain TypeScript only.** Node strips types away and nothing transforms them, so
  `enum`, `namespace`, decorators and parameter properties are all errors.
- **The file name is not the tool name.** The `name` field is what the model
  calls; the file name only orders the scan.
- **Never take a name that exists.** A module declaring `bash`, or a name another
  plugin registered, is skipped with a reason. The plugin does not shadow tools.
- **A bad module never breaks the session.** It is skipped by name and field, and
  the other modules still load.

## Check what loaded

`/module-tools list` — every candidate, with the file and the reason when it was
skipped, replaced, or refused. `/module-tools check` re-scans without restarting,
which is what to run after editing a module. `/module-tools types` writes the
`tsconfig.json` that lets an editor resolve `pi-module-tools/types`; the plugin
writes the same file on its own when a session starts.

## When the editor complains

`Cannot find module 'pi-module-tools/types'` plus `implicitly has an 'any' type`
means the module's directory has no `tsconfig.json` yet. Run
`/module-tools types`, then restart the editor's TypeScript server (in VS Code:
`TypeScript: Restart TS Server`). The file it writes is never an absolute path:
`~/.pi/agent` is synced between machines, so the mapping is relative to the
directory and holds on Linux too.

## Result shapes

| `execute` returns | The model sees |
|---|---|
| a string | that text |
| an object | the object as JSON |
| `{ content: [...], details: ... }` | that tool result, unchanged |
| throwing | an error result with the message |

See `template.tool.ts` next to this file for a copyable starting point.
