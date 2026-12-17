import * as fs from "fs";
import * as path from "path";

export const IMDE_PROJECT_MANIFEST = "imde.json";
export const IMDE_CLI_RELATIVE_PATH = path.join("tools", "imde", "imde.py");
export const MAX_PROJECT_SEARCH_DEPTH = 3;

const SKIPPED_SEARCH_DIRECTORIES = new Set([
  ".git",
  ".hg",
  ".svn",
  ".repo",
  ".imde",
  ".kconfig-cache",
  "build",
  "dist",
  "node_modules",
  "out",
  "tools",
]);

export interface ProjectRootSearchOptions {
  maxDepth?: number;
  skipDirectories?: ReadonlySet<string>;
}

function isFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function isDirectory(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isDirectory();
  } catch {
    return false;
  }
}

/**
 * An IMDE project is identified by files rather than by the directory name.
 * `imde.json` is the authoritative marker. Older/minimal SDK trees without a
 * manifest are accepted when the IMDE CLI and a Kconfig/CMake root are present.
 */
export function isImdeProjectRoot(candidate: string): boolean {
  const root = path.resolve(candidate);
  if (!isDirectory(root)) {
    return false;
  }
  if (isFile(path.join(root, IMDE_PROJECT_MANIFEST))) {
    return true;
  }
  return isFile(path.join(root, IMDE_CLI_RELATIVE_PATH))
    && (isFile(path.join(root, "Kconfig")) || isFile(path.join(root, "CMakeLists.txt")));
}

/**
 * Search parents first (workspace opened inside a project), then descendants
 * (workspace opened at a parent of the SDK project). The search is deliberately
 * bounded and ignores common dependency/build directories. The maximum child
 * depth is 3.
 */
export function findImdeProjectRoot(
  startPath: string,
  options: ProjectRootSearchOptions = {},
): string | null {
  const start = path.resolve(startPath);
  if (!isDirectory(start)) {
    return null;
  }

  const maxDepth = Math.max(options.maxDepth ?? MAX_PROJECT_SEARCH_DEPTH, 0);
  const skipped = options.skipDirectories ?? SKIPPED_SEARCH_DIRECTORIES;

  let ancestor = start;
  for (let depth = 0; depth <= maxDepth; depth++) {
    if (isImdeProjectRoot(ancestor)) {
      return ancestor;
    }
    const parent = path.dirname(ancestor);
    if (parent === ancestor) {
      break;
    }
    ancestor = parent;
  }

  const queue: Array<{ directory: string; depth: number }> = [{ directory: start, depth: 0 }];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current.directory) || current.depth > maxDepth) {
      continue;
    }
    visited.add(current.directory);

    if (isImdeProjectRoot(current.directory)) {
      return current.directory;
    }
    if (current.depth === maxDepth) {
      continue;
    }

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current.directory, { withFileTypes: true });
    } catch {
      continue;
    }
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      if (!entry.isDirectory() || skipped.has(entry.name)) {
        continue;
      }
      const child = path.join(current.directory, entry.name);
      if (!visited.has(child)) {
        queue.push({ directory: child, depth: current.depth + 1 });
      }
    }
  }

  return null;
}

export interface DiscoverProjectRootOptions {
  configuredProjectDir?: string;
  workspaceFolders?: readonly string[];
}

/**
 * Resolve the active IMDE project root.
 *
 * Priority:
 * 1. Explicit `imde.projectDir` (or its parent/subtree).
 * 2. Each workspace folder, checking the folder and its ancestors first,
 *    then bounded descendants.
 */
export function discoverImdeProjectRoot(
  options: DiscoverProjectRootOptions,
): { root: string | null; searched: string[] } {
  const searched: string[] = [];
  const configured = options.configuredProjectDir?.trim();
  if (configured) {
    const workspaceRoots = (options.workspaceFolders ?? []).filter(Boolean);
    const candidates = path.isAbsolute(configured)
      ? [path.resolve(configured)]
      : [
          ...workspaceRoots.map(folder => path.resolve(folder, configured)),
          path.resolve(configured),
        ];
    for (const candidate of [...new Set(candidates)]) {
      searched.push(candidate);
      const root = findImdeProjectRoot(candidate);
      if (root) {
        return { root, searched };
      }
    }
  }

  for (const folder of options.workspaceFolders ?? []) {
    if (!folder) {
      continue;
    }
    searched.push(folder);
    const root = findImdeProjectRoot(folder);
    if (root) {
      return { root, searched };
    }
  }

  return { root: null, searched };
}
