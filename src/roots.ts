/**
 * Where the two directories are. Both are fixed paths: the plugin has no
 * setting for them, so there is one place to look and nothing to document twice.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { homedir } from "node:os";
import { join } from "node:path";

/** The global and project directories of one session. */
export interface Roots {
  readonly globalDir: string;
  readonly projectDir: string;
}

/**
 * The defaults for a session started in `cwd`.
 *
 * @param cwd the directory the session works in
 * @param home the user's home, injectable so a test is not tied to this machine
 */
export function defaultRoots(cwd: string, home = homedir()): Roots {
  return {
    globalDir: join(home, ".pi", "agent", "module-tools"),
    projectDir: join(cwd, ".pi", "module-tools"),
  };
}
