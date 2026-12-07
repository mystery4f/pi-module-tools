import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

/**
 * Extension entry. It registers, it does not decide; the scan and the
 * registration policy live in the modules it calls.
 *
 * Phase 3 replaces the empty body with the controller that scans the script
 * roots and registers their tool modules.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */
export default function extension(_pi: ExtensionAPI): void {}
