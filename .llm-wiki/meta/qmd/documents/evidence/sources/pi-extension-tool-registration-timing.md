---
type: source
title: pi tool registration must wait for session_start
status: insight
category: architecture
created: 2026-12-07
updated: 2026-12-07
slug: pi-extension-tool-registration-timing
---

# pi tool registration must wait for session_start

Measured on pi 1.8.0, while building [[pi-module-tools]].

- During extension load every action method on the extension context is a stub that throws `Extension runtime not initialized. Action methods cannot be called during extension loading.` (`dist/core/extensions/loader.js:113`), and `getAllTools()` is one of them.
- `pi.registerTool` **is** valid at load (`loader.js:240`); it only throws when `parameters` is not an object.
- `dist/core/agent-session.js` `_refreshToolRegistry` sets every extension tool over the built-in map, so an extension tool **overwrites** a built-in of the same name. `dist/core/extensions/runner.js:421` keeps only the first registration per name among extensions.
- Consequence for any plugin whose tool names are user-supplied: the duplicate check (`getAllTools()`) must run after the runtime binds, so registration itself moves to the `session_start` hook. Registering at load and checking later is the wrong order — the overwrite has already happened.
- `scripts/load-check.mjs`, which calls the factory through pi's own loader, therefore reports `0 tool(s)` for such a plugin and that is correct, not a bug.


*Category: architecture*

---
*Captured: 2026-12-07*

## Related

_Add links to related pages._
