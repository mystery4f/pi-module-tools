# 0003 — Discovery, precedence, and skipping a bad module

Status: accepted, 2026-12-07

## Context

Three questions decide what the plugin loads and what wins when two modules want
the same tool name:

- which files are candidates
- what happens when project and global scope disagree
- what happens when one candidate is broken

The modules root holds nothing but tool modules, so the suffix is not load-bearing
for the default layout. It is the rule that survives hand editing: a file named
`*.tool.ts` states what it is, and a `.ts` helper dropped in for some other reason
stays out of the tool list. Separately, a scanner that throws on the first bad
file turns one typo into a session with no tools at all.

## Decision

Candidates are files matching `**/*.tool.ts` under each modules root, recursively.
Nothing else in those directories is read.

Precedence, in order:

- a name a foreign tool already uses (built-in, MCP, another plugin): the module
  is skipped. A plugin never shadows `bash`.
- two modules in the same scope declaring one name: both are skipped. Two files
  with one name is a mistake, and picking the alphabetically first hides it.
- a project module and a global module declaring one name: the project module
  wins, with one notice naming both files.

A module that fails validation is skipped with its reason; the scan continues and
every other module still registers. `/module-tools check` re-runs the scan and
reports per file: loaded, replaced, or skipped and why.

## Rejected alternatives

- **Scan every `.ts` under the root.** Cheaper to describe, wrong in practice:
  helper modules and `.tool.ts` files would share one namespace, and the first
  helper that happens to export a `description` string becomes a tool.
- **A manifest file per tool (`kf-junit.tool.json`).** Moves the definition into
  a second file; the two drift, and the plugin then owns a JSON dialect.
- **Fail the whole registration on the first invalid module.** One broken file
  disables every tool, including the ones that would have explained the mistake.
- **Last-loaded wins on a name collision.** Load order is filesystem order; the
  winner would change between machines.

## Consequences

- The suffix is the only thing separating tool modules from shell helpers in a
  shared directory. Renaming the suffix is a breaking change for every user.
- `/module-tools list` must distinguish three states per candidate — loaded,
  replaced, skipped — or the precedence rules are invisible until they bite.
- Deferred: a per-module enable/disable switch. Skipping is decided by the file,
  not by config, until someone needs to silence one module without deleting it.
