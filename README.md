# pi-module-tools

Turn a TypeScript file into a pi tool. Drop the file in a module-tools
directory, open a session, and the model can call it — no wrapper, no
registration, no build step.

```ts
// ~/.pi/agent/module-tools/echo_text.tool.ts
import type { ToolModule } from "pi-module-tools/types";

const tool: ToolModule = {
  name: "echo_text",
  description: "Echo the given text back unchanged.",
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
```

The type import is erased before the module runs, so the file still loads in a
project with no `node_modules`.

## Install

```sh
pi install git:github.com/mystery4f/pi-module-tools
```

Restart pi (or run `/reload`), and the next session picks the plugin up.

## Where modules live

| Directory | Scope |
|---|---|
| `~/.pi/agent/module-tools/` | every project on the machine |
| `<project>/.pi/module-tools/` | that project only |

Both are scanned recursively for `**/*.tool.ts`. Nothing else in them is read,
so shell helpers and notes can sit next to a module without becoming tools.

A project module wins when both directories declare the same tool name, and the
report names both files. A module never takes a name that pi or another plugin
already registered.

## The contract

The file default-exports one plain object:

- `name` — what the model calls; matches `^[a-z][a-z0-9_]*$`
- `description` — what it does and when to call it
- `parameters` — a JSON Schema object; omit it when the tool takes no arguments
- `execute(args, context)` — returns a string, an object, or a full tool result
- `label`, `promptSnippet` — optional display fields

`context` is `{ cwd, signal, toolCallId }`. A module gets no pi API.

A module imports nothing at runtime: it has to run in a project with no
`node_modules`, where a value import throws at load. Types are free — Node strips
them before resolving anything — so the contract ships as
`pi-module-tools/types` and an editor checks every field. `enum`, `namespace` and
decorators are errors: Node strips types, it does not transform them.

The bundled `tool-modules` skill carries the same contract for the model, with a
template and a worked example.

## Inspecting what loaded

```
/module-tools list      every candidate: loaded, replaced, or skipped with its reason
/module-tools check     re-scan without restarting
/module-tools reload    same as check
/module-tools types     write the editor tsconfig into each module-tools directory
```

The editor resolves `pi-module-tools/types` through a `tsconfig.json` the plugin
writes into each module-tools directory on the first session that finds one — a
directory with its own file keeps it untouched, and a directory that does not
exist is left alone.

A module that fails validation is skipped by file and field; the others still
load. A session with one broken module is a session with one tool fewer, not a
session with no tools.

## Development

```sh
npm install
npm run verify        # typecheck, lint, tests — one exit code per gate
npm run load-check    # load the entry through pi's own loader
```

Decisions live in `docs/adr/`, the vocabulary in `GLOSSARY.md`, and the release
scope with its acceptance lines in `docs/scope.md`.
