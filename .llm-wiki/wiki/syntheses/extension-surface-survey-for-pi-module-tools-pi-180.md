---
type: synthesis
title: Extension surface survey for pi-module-tools (pi 1.8.0)
created: 2026-12-07
updated: 2026-12-07
---

# Extension surface survey

Facts measured on this machine on 2026-12-07, before any code was written. Every
row is a file and line that exists, not a doc sentence recalled.

## The API the plugin stands on

| Fact | Source |
|---|---|
| Installed agent package is **1.8.0** | `…/node_modules/@earendil-works/pi-coding-agent/package.json` |
| `ToolDefinition` carries `name`, `label`, `description`, `promptSnippet`, `promptGuidelines`, `parameters: TParams extends TSchema`, `outputSchema`, `exposure`, `namespace`, `reachesTools`, `annotations`, `defaultActive`, `prepareLoadout`, `executionMode`, `execute`, `renderCall`, `renderResult` | `dist/core/extensions/types.d.ts:478-540` |
| `execute(toolCallId, params, signal, onUpdate, ctx)` — five parameters, fixed by the framework | `dist/core/extensions/types.d.ts:537` |
| `defineTool()` exists and is exported by the package index | `dist/core/extensions/types.d.ts:559`, `dist/index.d.ts:9` |
| `registerTool()` may be called after startup, and a new tool is visible without `/reload` | `docs/extensions.md:1582-1590` |
| Tool arguments are validated as JSON Schema "whatever built the schema" — a literal needs no TypeBox wrapper | `docs/extensions.md:172-186` |
| `resources_discover` returns `skillPaths`, `promptPaths`, `themePaths`; fires at startup and at reloud | `docs/extensions.md:465-468` |
| `project_trust` fires only for user/global and CLI extensions, before project resources load | `docs/extensions.md:429-446` |
| `ProjectTrustStore` exists but is **not** re-exported from the package index | `dist/core/trust-manager.d.ts`, `dist/index.d.ts` |
| `withFileMutationQueue()` is the shared queue for a mutating tool | `docs/extensions.md:2208-2232` |

## The scaffold reference

| Fact | Source |
|---|---|
| Skeleton that actually ships: biome + tsc + vitest, `tsconfig.dev.json` typechecking `src/`, `test/`, `vitest.config.ts` | `~/.pi/agent/git/github.com/mystery4f/pi-pretty-task/` |
| Package manifest shape: `pi.extensions`, `pi.skills`, `exports` → `dist`, `engines.node >= 22.19.0`, peer deps on the pi packages plus `typebox` | `pi-pretty-task/package.json` |
| Vitest splits `unit` and `integration` projects, excludes `node_modules`, `dist`, `.tmp`, `.pi`, caps workers at 3 | `pi-pretty-task/vitest.config.ts` |
| The global excludes file ignores `docs/` and `AGENTS.md`; a repo that tracks them re-includes both | `~/.gitignore_global`; `pi-extensions/.gitignore` |
| A plugin with no tests at all is a viable simpler baseline | `~/.pi/agent/git/github.com/mystery4f/pi-extensions/` |

## What this settled

- The loader can cast a plain JSON Schema literal to `TSchema` once, at its own
  boundary (`ADR 0001`).
- Registration after `session_start` is supported, so `session_start` plus a
  command can re-scan without a restart (`ADR 0003`).
- Shiping the skill inside `pi.skills` is enough; no manual copy to
  `~/.agents/skills` is needed.
- The project trust gate is real but its store is not a public export: the plugin
  must not deep-import `dist/core/trust-manager`. Project modules are instead
  gated by the fact that `session_start` runs after trust resolution, and by the
  documented rule that a project without trust never reaches it.
- The scaffold follows `pi-pretty-task`'s skeleton (biome, tsc, vitest), because
  the plugin's own claim — "a bad module is skipped and the good ones still
  load" — is a behaviour only a test can prove.
