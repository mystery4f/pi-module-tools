# 0002 — Tool modules run in the extension process

Status: accepted, 2026-12-07

## Context

`execute` has to run somewhere. The two real options are importing the module
into the pi process that hosts this extension, or spawning a fresh runtime per
call.

The module is TypeScript and pi already loads extensions through jiti, so the
in-process path costs no new machinery. The subprocess path costs a runtime
resolution problem (which `node`, which version, does it strip types), an argv
or stdin protocol, an exit-code contract, and a stdout decoder — on Windows,
also quoting.

## Decision

Load each tool module with jiti in the extension process and call its `execute`
directly. Pass the call's ambient facts through [the call
context](../scope.md#the-contract): `cwd`, `signal`, `toolCallId`, `onUpdate`.

## Rejected alternatives

- **Spawn a child per call.** Isolation is the only gain, and it buys a protocol
  this plugin would own forever, while losing `signal` (cancellation) and
  `onUpdate` (progress) — both are live objects in-process and unrepresentable
  across a process boundary without inventing messages for each.
- **A long-lived worker process.** Better startup cost than spawn-per-call, but
  it is a second lifecycle to supervise: restart on crash, queue requests, and
  decide what a hung request does to the queue. Phase 4 work, not a v1 shape.

## Consequences

- A module that blocks forever blocks the turn. The skill states the rule: a
  tool module answers a question, it does not run a long job; long work belongs
  to a background command that the module starts and reports on.
- No timeout watchdog in v1. If a real hang is reported, the fix is a watchdog
  around the call, which this decision keeps possible: the call is one `await`
  in one place.
- A module can reach the extension's own memory and any API the extension holds.
  Tool modules are trusted local code, like a skill script; the project scope
  requires the project to be trusted before its modules load.
