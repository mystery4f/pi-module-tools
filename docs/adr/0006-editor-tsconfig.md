# 0006 — the editor is given a tsconfig, not an install

A module file sits in a directory with no `node_modules`, so an editor cannot
resolve `pi-module-tools/types` by name: `TS2307` on the import line, and
`implicitly has an 'any' type` on `args` behind it.

## Decision

On `session_start` the plugin writes one `tsconfig.json` into each module-tools
directory that exists and has none:

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "strict": true,
    "noEmit": true,
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "skipLibCheck": true,
    "paths": { "pi-module-tools/types": ["../git/github.com/<owner>/<repo>/src/tool-module.ts"] }
  },
  "include": ["**/*.tool.ts"]
}
```

`/module-tools types` writes the same file on demand and reports what it found.

## Why a generated file rather than an install

- The editor resolves a name from the module's own directory upward. Nothing on
  that path holds this package, and installing it into `~/.pi/agent/` would put a
  `node_modules` in pi's own config directory, shared by every other plugin.
- `paths` is the only mechanism that names a target outside the directory, and it
  needs an absolute path — which only the plugin knows, because the install
  location differs between a git install and an npm one.
- Measured before choosing: a bare tsconfig with that mapping in a directory
  holding one module makes `tsc -p .` exit 0, and the same file without it fails
  with `TS2307` and two `TS7006`s — the exact pair the user saw.

## The path is relative, not absolute

`~/.pi/agent` is synced between machines. An absolute Windows path written into
that tree would be wrong the moment the Linux machine opened the same file, and
the plugin's own location — `<home>/.pi/agent/git/<host>/<owner>/<repo>` or
`<home>/.pi/agent/npm/node_modules/<pkg>` — is the same relative distance from
`<home>/.pi/agent/module-tools` on every machine. So the value is
`path.relative(dir, contract)` with forward slashes, and an absolute path only
when the two sit on different drives, where no relative path exists.

A network share (UNC or NFS) would also resolve, but only while it is mounted and
reachable: a tsconfig that breaks when the network is down is worse than one that
needs no network at all.

## Never overwrite, never create

- An existing `tsconfig.json` — a real file — is reported `present` and left byte
  for byte. The user's edit wins; the plugin has no opinion about their
  `strict` or their `target`.
- A directory that does not exist is reported `absent` and not created: a user
  with only global modules should not find an empty project directory in their
  repo.
- A path that cannot be written is reported `failed`, not thrown: a missing editor
  hint is not a reason to break a session.

## The repo's own arrangement

Inside this repository the two sample files are checked by
`tsconfig.dev.json` plus their own nested `tsconfig.json`. `package.json` also
carries `devDependencies: { "pi-module-tools": "file:." }`, which makes `npm
install` link the package into its own `node_modules`; that gives a per-file
checker — and any tool that resolves from the file's directory rather than from
the project — the same resolution a consumer gets. pi-lens reported `TS2307` for
these files until that link existed, and reports nothing now.
