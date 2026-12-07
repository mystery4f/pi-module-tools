/**
 * Vitest config. Two projects, because the cost of a change should be visible:
 * `test/unit` holds pure logic over a fake pi and temp directories, and
 * `test/integration` holds the cases that load real modules from a real scripts
 * root and drive the extension the way a session does.
 *
 * Nothing under `test/unit` may spawn a process or wait on a clock: a unit case
 * that needs one is measuring the operating system instead of the code.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { availableParallelism } from "node:os";
import { defineConfig } from "vitest/config";

const shared = {
  // `.tmp/` holds throwaway probes, and `.pi/` the local runtime state; neither
  // may contribute a test file.
  exclude: ["node_modules/**", "dist/**", ".tmp/**", ".pi/**"],
  passWithNoTests: true,
  testTimeout: 15000,
  hookTimeout: 15000,
  maxWorkers: Math.min(3, availableParallelism()),
};

export default defineConfig({
  test: {
    projects: [
      { test: { ...shared, name: "unit", include: ["test/unit/**/*.test.ts"] } },
      { test: { ...shared, name: "integration", include: ["test/integration/**/*.test.ts"] } },
    ],
  },
});
