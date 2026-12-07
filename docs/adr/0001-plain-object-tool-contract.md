# 0001 — A tool module is a dependency-free plain object

Status: accepted, 2026-12-07

## Context

Tool modules live in `~/.pi/agent/module-tools/` and in a project's
`.pi/module-tools/`. A project may be any language, with no `node_modules` of
its own and no relation to this plugin's package. Whatever a module imports, the
loader has to resolve in that project's directory tree; anything that cannot be
resolved fails at import time, before a single field is validated.

The contract also has to survive being copied between machines and projects: a
module that works for its author must work for whoever pastes it into another
repo.

## Decision

A tool module default-exports a plain object. `parameters` is an inline JSON
Schema literal. The module imports nothing.

```ts
export default {
  name: "echo_hello",
  description: "Echo the given text back.",
  parameters: {
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
  },
  async execute(args) {
    return `hello ${args.text}`;
  },
};
```

Types for the editor come from this package's `dist/index.d.ts` through a JSDoc
`@type {import("pi-module-tools").ToolModule}` comment, or a type-only import. Both
are erased before the module runs, so neither is a runtime dependency.

## Rejected alternatives

- **Import TypeBox and export `Type.Object({...})`.** TypeBox is a real runtime
  import; without it installed next to the module, the import throws. It also
  makes every module depend on a version this plugin happens to accept.
- **Import a `defineTool()` helper from this package.** Same resolution problem,
  and a module that fails to import gives the loader nothing to validate: the
  error is a module-resolution stack trace instead of "line 4, `name` is not a
  string".
- **Export a factory that receives injected helpers.** Solves resolution but
  turns a data definition into a call convention: every tool is a closure, there
  is no serialisable description to inspect, and `/module-tools list` can no
  longer show what a module declares without running it.

## Consequences

- Validation is the loader's job, not the compiler's: name pattern, description,
  `parameters` shape and `execute` arity are checked at load, and a bad module is
  skipped with a message naming file and field.
- pi validates tool arguments as JSON Schema regardless of what built the schema,
  so a literal needs no TypeBox wrapper. `ToolDefinition.parameters` is typed
  `TSchema`; the loader casts once, at the boundary.
- A module cannot import a helper library it needs (a date library, an HTTP
  client). That is the price of portability; a module that truly needs one can
  spawn a process, which is a deferred feature.
