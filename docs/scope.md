# Scope

`pi-module-tools` turns `.tool.ts` files in a module-tools directory into tools the
model can call, and ships a skill that teaches the model to write them.

The problem it solves: a shell script needs a hand-written tool wrapper before
the model can use it, and the wrapper drifts from the script. Here the script is
the wrapper. Drop a file in a module-tools directory, the next session has the tool.

## The contract

A tool module default-exports one plain object:

```ts
export default {
  name: "echo_hello",          // ^[a-z][a-z0-9_]*$, unique per scope
  label: "Echo",               // optional, display only
  description: "Echo the given text.",   // what it does, when to call it
  promptSnippet: "Echo text",  // optional, one line in the tool list
  parameters: {                // JSON Schema; omit for a no-argument tool
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
  },
  async execute(args, context) {
    // context: { cwd, signal, toolCallId, onUpdate }
    return `hello ${args.text}`;   // string | object | ToolResult
  },
};
```

Return value: a string becomes the tool's text content, a plain object is
serialised as JSON, and an object carrying a `content` array is passed through as
the tool result unchanged.

## In scope

| Item | Why it earns the first release |
|---|---|
| Scan both module-tools directories for `**/*.tool.ts` | This is the whole product: file in, tool out |
| Validate and skip bad modules, reporting file and field | A scanner that dies on one typo is unusable |
| Project over global on a name collision, with a notice | Two roots only make sense with a stated rule |
| `/module-tools` command: `list`, `check`, `reload` | The only way to see what loaded without restarting |
| A skill with the contract, a template, and one worked example | The plugin's stated purpose is that the model writes the modules |
| README with the two paths and one complete module | Install instructions are part of the product |

## Out of scope

| Item | Reason |
|---|---|
| Wrapping `.sh` / `.ps1` helpers | A different contract (exit codes, argv, cwd) with its own design questions; folding it in makes the first release undeliverable |
| File watching / auto-reload on save | Windows watchers are unreliable; `reload` and `check` are deterministic and enough |
| Timeout or sandbox around `execute` | [ADR 0002](adr/0002-in-process-execution.md) accepts in-process execution; a watchdog is a fix for a reported hang |
| Per-module enable/disable config | Skipping is decided by the file until someone needs to silence one module |
| A marketplace or registry of ready-made modules | Not a plugin feature; a directory of examples in the repo is enough |

## Deferred

| Item | Unlock condition |
|---|---|
| Shell helper wrapping via a sidecar declaration | Three or more existing `.sh` files need wrapping, and the contract is written |
| A watchdog around `execute` | A real hang is reported |
| `outputSchema` / `structuredContent` for codemode interop | A module needs to be called from a `codemode` script |
| Watching the module-tools directories | Users report the reload cost as a problem in practice |

## Acceptance lines

Each line is behaviour plus the proof that proves it. Phase 6 verifies these and
nothing else.

- A valid module in the global module-tools directory appears as a callable tool in a new
  session — `test/integration/session.test.ts`
- A project module with a global module's name is the one that registers, and the
  notice names both files — `test/integration/scope.test.ts`
- A module with a bad `name` is skipped with the file and the field named, and
  the other modules in the same scan still register — `test/unit/loader.test.ts`
- Two modules in one scope with one name are both skipped — `test/unit/loader.test.ts`
- A module naming a built-in tool is skipped, never registered over it —
  `test/unit/loader.test.ts`
- `/module-tools list` shows every candidate as loaded, replaced, or skipped with
  its reason — `test/integration/command.test.ts`
- `/module-tools check` picks up a module added after session start without a
  restart — `test/integration/command.test.ts`
- `execute` returning a string, a plain object, and a `ToolResult` produce the
  three documented result shapes — `test/integration/execute.test.ts`
- The skill and its template are discovered from the installed package, and the
  template compiles under the repo's own typecheck — `test/integration/skill.test.ts`

## Tickets

Tracer bullets, in dependency order. Each one ends with something a person can
see.

- `#2` Scan the global root and register one echo module; calling it returns its
  text. First vertical slice, no project scope, no command.
- `#3` The decode boundary: validate, skip with a reason, refuse foreign names,
  refuse duplicates. Blocked by `#2`.
- `#4` Project scope: second root, project-over-global precedence, rescan when the
  session's directory changes. Blocked by `#3`.
- `#5` `/module-tools list` and `check`. Blocked by `#3`.
- `#6` The skill, its template, and the worked example, discovered from the
  package. Blocked by `#2`.
- `#7` Return-value contract: object serialisation and `ToolResult` pass-through.
  Blocked by `#2`.
- `#8` README and install notes. Blocked by `#4`, `#5`, `#6`, `#7`.
