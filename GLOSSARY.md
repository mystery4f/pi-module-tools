# Glossary

Words this repository uses in code, comments, issues and review. One term per
concept; when a word here disagrees with a word in a comment, the glossary wins
and the comment is the bug.

## Tool module

A TypeScript file whose name ends in `.tool.ts` and whose default export is a
[Tool definition](#tool-definition). It is the only kind of file the plugin
loads.

_Not_: "script", "tool script", "plugin script". The scan root also holds shell
helpers, and calling both "script" is how a review starts arguing about the
wrong file.

## Shell helper

A `.sh` / `.ps1` file that a person or a skill runs by hand. The plugin never
loads one. Wrapping shell helpers is a deferred feature, not a tool module.

## Script root

A directory scanned for tool modules. Two exist, one per
[scope](#global-scope--project-scope):

- global script root — `~/.pi/agent/scripts/`
- project script root — `<project>/.pi/agent/scripts/`

The plugin scans recursively; every file matching `**/*.tool.ts` under a root is
a candidate.

_Not_: "tools directory" (that suggests one exact folder) or "scripts dir" (the
same ambiguity as above).

## Global scope / Project scope

Which script root a tool module came from. Project scope is the current working
directory's root, so it changes when the session changes directory.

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

Re-scan every script root, validate each candidate, register the good ones, and
report per file what was loaded and what was skipped with its reason. The
`/script-tools check` command runs it without a restart.
