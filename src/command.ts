/**
 * The `/module-tools` command: one report per subcommand, formatted once so the
 * three of them cannot drift into three vocabularies.
 *
 * @author mystery4f <40482524+mystery4f@users.noreply.github.com>
 */

import type { ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import type { Controller } from "./extension.js";
import type { LoadReport, RefusedModule, Scope } from "./loader.js";
import type { TypeConfigResult } from "./types-config.js";

const USAGE = "usage: /module-tools [list|check|reload|types]";

/** Run one subcommand and show its report. */
export async function handleCommand(
  args: string,
  ctx: ExtensionCommandContext,
  controller: Controller,
): Promise<void> {
  const subcommand = args.trim().split(/\s+/)[0] ?? "list";
  switch (subcommand) {
    case "":
    case "list":
      ctx.ui.notify(formatReport(controller.report(), controller.roots()), "info");
      return;
    case "check":
    case "reload":
      ctx.ui.notify(formatReport(controller.rescan(), controller.roots()), "info");
      return;
    case "types":
      ctx.ui.notify(formatTypeConfigs(controller.ensureTypes()), "info");
      return;
    default:
      ctx.ui.notify(`Unknown subcommand "${subcommand}". ${USAGE}`, "warning");
  }
}

/**
 * One line per directory: what the tsconfig for the editor looks like now.
 *
 * @param results what `ensureTypes` found in each module-tools directory
 */
export function formatTypeConfigs(results: readonly TypeConfigResult[]): string {
  const lines = ["module-tools: editor types"];
  for (const result of results) {
    lines.push(`  ${result.state.padEnd(7)} ${result.path}`);
  }
  lines.push(`  a directory that does not exist is left alone`);
  return lines.join(String.fromCharCode(10));
}

/**
 * One text block: the counts, then every module the scan decided on.
 *
 * @param report what the last scan found
 * @param roots the two directories, printed so a wrong working directory is visible
 */
export function formatReport(
  report: LoadReport,
  roots: { readonly globalDir: string; readonly projectDir: string },
): string {
  const lines = [
    `module-tools: ${count(report.loaded.length, "loaded")}, ` +
      `${count(report.replaced.length, "replaced")}, ` +
      `${count(report.skipped.length, "skipped")}`,
    `  global  ${roots.globalDir}`,
    `  project ${roots.projectDir}`,
  ];

  for (const loaded of report.loaded) {
    lines.push(`  loaded   ${loaded.file} (${loaded.scope})`);
  }
  for (const refused of report.replaced) {
    lines.push(`  replaced ${describeRefused(refused)}`);
  }
  for (const refused of report.skipped) {
    lines.push(`  skipped  ${describeRefused(refused)}`);
  }
  return lines.join("\n");
}

function describeRefused(refused: RefusedModule): string {
  return `${refused.file} (${scopeOf(refused.scope)}) — ${refused.reason}`;
}

function scopeOf(scope: Scope): string {
  return scope === "global" ? "global" : "project";
}

function count(value: number, noun: string): string {
  return `${value} ${noun}`;
}
