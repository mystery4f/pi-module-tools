# 0005 — the module contract is imported as a type

A module may write

```ts
import type { ToolModule } from "pi-module-tools/types";
```

and nothing else, and only as a type.

## Why

The rule the plugin actually needs is "no value imports": a module is loaded into
whatever pi process is running, and that process has no `node_modules` entry for
this package, so `import { something } from "pi-module-tools"` throws
`ERR_MODULE_NOT_FOUND` at load. A type import never reaches resolution — Node
strips it before reading the file's semantics — so the module still loads in a
bare project (measured: module loading with the package absent from
`node_modules`, then with a `paths` entry the editor resolves, then with the
package installed; all three load, the first two typecheck once the type is
reachable).

So the contract ships as a type, and the subpath exists to keep it that way:
`pi-module-tools` (the entry) pulls in pi's own types, which drags
`@earendil-works/pi-ai` declarations into an author's project and prints a wall of
unrelated errors. `pi-module-tools/types` resolves to `src/tool-module.ts` alone.

## Alternatives rejected

- **No import at all.** The author gets no completion, no check, and every field
  name is remembered rather than resolved. It also makes the contract look like a
  convention rather than a shipped interface.
- **A value import with the package installed.** Then a module only works in a
  project that installed it, which is the constraint the plugin exists to avoid.
- **Exporting the type from the entry only.** Measured: `tsc` against the entry
  fails the author's project on `TS1543` inside `@earendil-works/pi-ai` — noise
  about JSON import attributes, unrelated to the module being written.

## Consequences

- The type is documentation that compiles: `ToolModule` and `ToolModuleContext`
  change in one place, and a module written against them is checked by `tsc`
  wherever the package is reachable.
- A module can still be wrong at runtime — a JSON Schema is a `Record`, not a
  literal type — so the loader's own validation stays the authority, and its
  reasons are what `/module-tools list` prints.
- `package.json` `exports` carries the `./types` subpath; removing it silently
  breaks every module that imported the contract.

## A note on the editor check

The two sample files (`skills/tool-modules/template.tool.ts`,
`examples/echo_text.tool.ts`) are checked by `tsconfig.dev.json` and by their own
nested `tsconfig.json`, which resolve the subpath through package
self-reference: `tsc -p tsconfig.dev.json`, `tsc -p examples/tsconfig.json` and
`tsc -p skills/tool-modules/tsconfig.json` all exit 0.

pi-lens's per-file TypeScript probe reports `TS2307` for that import anyway: it
does not read the project's `paths` or the nested config, so a package
self-reference is invisible to it. The finding is a property of the probe, not of
the file — which is why `~/.pi-lens/config.json` carries both sample paths in its
`ignore` list.
