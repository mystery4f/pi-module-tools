# Glossary

Words this repository uses in code, comments, issues and review. One term per
concept; when a word here disagrees with a word in a comment, the glossary wins
and the comment is the bug.

## Tool module

A TypeScript file whose name ends in `.tool.ts` and whose default export is a
[Tool definition](#tool-definition). It is the only kind of file the plugin
loads.

_Not_: "script", "tool script", "plugin script". Shell helpers live in their own
directory, so "script" here never has to mean two things.

## Shell helper

A `.sh` / `.ps1` file that a person or a skill runs by hand. The plugin never
loads one. Wrapping shell helpers is a deferred feature, not a tool module.

## Module-tools directory

A directory scanned for tool modules. Two exist, one per
[scope](#global-scope--project-scope):

- global directory — `~/.pi/agent/module-tools/`
- project directory — `<project>/.pi/module-tools/`

The plugin scans recursively; every file matching `**/*.tool.ts` under a root is
a candidate.

_Not_: "tools directory" (that names the output, not the files) or "scripts dir"
(shell helpers stay in `scripts/`, which this plugin never reads).

## Global scope / Project scope

Which module-tools directory a tool module came from. Project scope is the
current working directory's root, so it changes when the session changes directory.

## Tool definition

The object a tool module exports:

- `name` — the tool name the model calls; matches `^[a-z][a-z0-9_]*$`
- `description` — what the tool does and when to call it
- `parameters` — a JSON Schema object; optional, meaning "takes no arguments"
- `execute(args, context)` — the function that runs

Optional fields: `label` (display name), `promptSnippet` (one line in the
system prompt's tool list).

_Not_: "schema" alone for the whole object, "manifest" (there is no manifest
file).

## Call context

The second argument of `execute`: `{ cwd, signal, toolCallId, onUpdate }`. It
carries the ambient session facts a tool needs; it is not the pi `ExtensionAPI`.

## Managed tool

A tool the plugin registered from a tool module. Every other tool in the session
— built-in, MCP, another plugin's — is foreign.

## Skip

A tool module that was found but refused. A skip always names the file and the
field at fault, and never prevents the other modules from loading.

## Precedence

The rule deciding which module wins when two declare the same name:

- project beats global, with one notice naming both files
- two modules in the same scope with the same name: both are skipped, because
  neither is more right
- a name a foreign tool already uses: the module is skipped, never shadowed

## Check

Re-scan every module-tools directory, validate each candidate, register the good
ones, and report per file what was loaded and what was skipped with its reason.
The `/module-tools check` command runs it without a restart.
