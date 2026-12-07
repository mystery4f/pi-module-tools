# 0004 — The scan roots are called `modules/`, not `scripts/`

Status: accepted, 2026-12-07

## Context

The roots have to be named once and never renamed: every user types the path, and
every skill and README quotes it. Two directories touched this decision.

`~/.pi/agent/scripts/` already exists on machines that run a shell-script tool
plugin (`@isr4el-silv4/pi-script-tools` scans `~/.pi/agent/scripts/` and
`<project>/.pi/scripts/` for `.sh` files). It holds shell helpers: `kf-junit.sh`,
`apifox-export-oas.sh`, a `lib/` of `.mjs`.

Sharing that directory works — the file suffix separates the two kinds — but it
forces both plugins to be explained in terms of the other one: "the same folder,
only `.tool.ts`", "the sibling plugin reads the `.sh` files". Every explanation
starts with a disambiguation.

## Decision

- global modules root — `~/.pi/agent/modules/`
- project modules root — `<project>/.pi/modules/`

Both hold tool modules and nothing else. The plugin never reads
`~/.pi/agent/scripts/` or `<project>/.pi/scripts/`.

The layout follows pi's own split: machine-wide configuration lives under
`~/.pi/agent/`, project configuration lives under `<project>/.pi/`.

## Rejected alternatives

- **Reuse `~/.pi/agent/scripts/` and `<project>/.pi/scripts/`.** It matches the
  shell-script plugin and keeps one "things the model can call" story. Rejected
  because the name then describes shell scripts while the files are TypeScript
  modules, and because a second plugin owning part of the same directory makes
  every explanation a disambiguation.
- **`~/.pi/agent/tools/`.** Parallel to `skills/`, and shorter to type. Rejected
  because "tool" already names the registered thing the model calls; the files
  are modules that happen to declare a tool, and pi's own built-ins are tools
  too.
- **One root only, no project scope.** Simpler. Rejected in ADR 0003: a project
  should be able to ship its own tools without touching the user's home.

## Consequences

- A machine can hold both `scripts/` (shell helpers, other plugins) and
  `modules/` (this plugin). Nothing migrates, and no existing file has to move.
- An empty `modules/` directory is the expected state on a fresh install; the
  plugin must treat a missing root as "no candidates", not as an error.
- Renaming either root later is a breaking change for every user, which is why
  the names live in the glossary and not only in this file.
