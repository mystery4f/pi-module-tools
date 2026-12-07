/**
 * Importing a module file. The importer is its own seam so the loader stays a
 * pure function and a test never needs a real filesystem to prove precedence.
 *
 * Node strips the types itself (the `.ts` loader has been on by default since
 * 22.18), so there is no transpiler, no cache directory and no dependency. The
 * cache is cleared per file so `/module-tools check` reads the file as it is
 * now rather than as it was at session start.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import { createRequire } from "node:module";

/**
 * A loader for `.tool.ts` files.
 *
 * @param anchor absolute path of the importing module, which bare imports resolve from
 */
export function createModuleImporter(anchor: string): (file: string) => unknown {
  const load = createRequire(anchor);
  return (file) => {
    delete load.cache[file];
    const exported = load(file) as { default?: unknown };
    return exported?.default ?? exported;
  };
}
