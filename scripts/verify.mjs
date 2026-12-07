#!/usr/bin/env node

/**
 * Run the three gates separately and report each exit code.
 *
 * A chained `a && b` hides a failing first half: the report would say "failed"
 * with no step named, and the second gate never runs at all. CI runs the same
 * three steps as separate steps for the same reason.
 *
 * npm is invoked through its own `npm-cli.js` with this process's `node`, not
 * through the `npm` / `npm.cmd` shell script: Node cannot spawn a `.cmd` without
 * `shell: true`, and a shell in the middle of a gate runner is one more thing
 * between the exit code and the report.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const prefix = dirname(process.execPath);
const candidates = [
  join(prefix, "node_modules", "npm", "bin", "npm-cli.js"),
  join(prefix, "lib", "node_modules", "npm", "bin", "npm-cli.js"),
];
const npmCli = candidates.find((candidate) => existsSync(candidate));

if (npmCli === undefined) {
  console.error(`[verify] npm-cli.js not found under ${prefix}`);
  process.exit(1);
}

const steps = ["check", "lint", "test"];
let failed = false;

for (const step of steps) {
  const result = spawnSync(process.execPath, [npmCli, "run", step], { stdio: "inherit" });
  const code = result.status ?? 1;
  console.log(`\n[verify] npm run ${step} -> exit ${code}`);
  if (code !== 0) failed = true;
}

process.exit(failed ? 1 : 0);
