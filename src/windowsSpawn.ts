import * as path from "path";

export interface SpawnCommand {
  exe: string;
  args: string[];
  windowsVerbatimArguments?: boolean;
}

function isWindowsBatchFile(filePath: string): boolean {
  const extension = path.win32.extname(filePath).toLowerCase();
  return extension === ".cmd" || extension === ".bat";
}

/**
 * Quote one argument for a cmd.exe command line.
 *
 * cmd.exe has no argv array; its /s /c parser receives one command string.
 * Quote arguments that contain whitespace or cmd metacharacters, escape
 * embedded quotes, and protect trailing backslashes before the closing quote.
 */
export function quoteCmdArgument(value: string): string {
  if (value.length === 0) {
    return '""';
  }
  return `"${value.replace(/"/g, '""')}"`;
}

/** Build the command line passed to cmd.exe after /d /s /c. */
export function buildCmdCommandLine(bin: string, args: readonly string[]): string {
  return [bin, ...args].map(quoteCmdArgument).join(" ");
}

/**
 * Resolve a child_process command for an IMDE launcher.
 *
 * On Windows, .cmd and .bat files require cmd.exe because current Node.js
 * releases reject directly spawning batch scripts with spawn EINVAL. Other
 * platforms and executable files keep the original direct-spawn behavior.
 */
export function resolveSpawnCommand(
  bin: string,
  args: readonly string[],
  platform: NodeJS.Platform = process.platform,
  comSpec = process.env.ComSpec || "cmd.exe",
): SpawnCommand {
  if (platform === "win32" && isWindowsBatchFile(bin)) {
    const commandLine = buildCmdCommandLine(bin, args);
    return {
      exe: comSpec,
      // Match Node's own Windows shell: true construction. With /s, cmd.exe
      // removes the outer quote pair and executes the inner command line.
      args: ["/d", "/s", "/c", `"${commandLine}"`],
      windowsVerbatimArguments: true,
    };
  }
  return { exe: bin, args: [...args] };
}
