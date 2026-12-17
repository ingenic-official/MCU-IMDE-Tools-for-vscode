import * as vscode from "vscode";
import * as path from "path";
import * as fs from "fs";
import fastGlob from "fast-glob";
import { ImdeCommandResult, ImdeRunner } from "./imdeRunner";
import { DoctorTreeProvider } from "./doctorTree";
import { ArtifactsTreeProvider, ArtifactTreeItem } from "./artifactsTree";
import { BuildTreeProvider } from "./buildTree";
import { FileWatcher } from "./menuconfig/fileWatcher";
import { Logger } from "./logger/logger";
import { ImdeDiagnostics } from "./diagnostics";
import type { MapParseResult } from "./mapview/parser";
import { selectDefconfig, saveDefconfig } from "./defconfig";
import { syncIntelliSense } from "./intelliSense";
import { t } from "./i18n";
import {
  DEFAULT_STATUS_BAR_ITEMS,
  normalizeStatusBarItems,
  StatusBarItemId,
} from "./statusBarConfig";

function extensionKconfig(projectDir: string): string | undefined {
  try {
    const entries = fs.readdirSync(projectDir, { withFileTypes: true });
    const kconfigs: string[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const manifest = path.join(projectDir, entry.name, "imde-extension.json");
      if (fs.existsSync(manifest)) {
        const data = JSON.parse(fs.readFileSync(manifest, "utf8")) as { kconfig?: unknown };
        if (typeof data.kconfig !== "string" || !data.kconfig.trim()) continue;
        const kconfig = path.resolve(projectDir, data.kconfig);
        if (fs.existsSync(kconfig)) kconfigs.push(kconfig);
      }
    }
    if (kconfigs.length === 0) return undefined;
    const generated = path.join(projectDir, ".imde", "kconfig", "extensions.Kconfig");
    const kconfigPath = (value: string): string => value.replace(/\\/g, "/");
    const content = [
      'mainmenu "SDK Configuration"',
      `source "${kconfigPath(path.join(projectDir, "Kconfig"))}"`,
      ...kconfigs.map(kconfig => `source "${kconfigPath(kconfig)}"`),
      "",
    ].join("\n");
    fs.mkdirSync(path.dirname(generated), { recursive: true });
    if (!fs.existsSync(generated) || fs.readFileSync(generated, "utf8") !== content) {
      fs.writeFileSync(generated, content, "utf8");
    }
    return generated;
  } catch { /* fall back to the base Kconfig */ }
  return undefined;
}
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PACKAGE_JSON = require("../package.json") as { version?: string };
// Cache for parsed .map files: path -> { mtime, data }.  Bounded to prevent unbounded growth.
const mapCache = new Map<string, { mtime: number; data: MapParseResult }>();
const MAP_CACHE_MAX = 8;

async function getCachedMapData(filePath: string): Promise<MapParseResult> {
  const stat = await fs.promises.stat(filePath);
  const cached = mapCache.get(filePath);
  if (cached && cached.mtime === stat.mtimeMs) {
    return cached.data;
  }
  const { parseMapFile } = await import("./mapview/parser");
  const content = await vscode.workspace.fs.readFile(vscode.Uri.file(filePath));
  const text = Buffer.from(content).toString("utf-8");
  const data = parseMapFile(text);
  if (mapCache.size >= MAP_CACHE_MAX) {
    const first = mapCache.keys().next().value as string;
    mapCache.delete(first);
  }
  mapCache.set(filePath, { mtime: stat.mtimeMs, data });
  return data;
}

export function activate(context: vscode.ExtensionContext) {
  Logger.info("IMDE extension is now active");

  const openGettingStarted = () => vscode.commands.executeCommand(
    "workbench.action.openWalkthrough",
    "ingenic.imde#imde.gettingStarted",
  );
  context.subscriptions.push(
    vscode.commands.registerCommand("imde.showWalkthrough", openGettingStarted),
  );

  const runner = new ImdeRunner();
  context.subscriptions.push(runner);

  ImdeRunner.warmupEnv();

  const hasProject = () => runner.isValidImdeProject;
  const requireProject = () => {
    if (!hasProject()) {
      vscode.window.showWarningMessage(t("common.notImdeProject"));
      return false;
    }
    return true;
  };
  const walkthroughPromptKey = "imde.walkthroughPrompted.v1";
  if (hasProject() && !context.globalState.get<boolean>(walkthroughPromptKey)) {
    void context.globalState.update(walkthroughPromptKey, true);
    const walkthroughTimer = setTimeout(() => {
      void vscode.window.showInformationMessage(
        t("common.newToImde"),
        t("common.openGettingStarted"),
      ).then(action => {
        if (action === t("common.openGettingStarted")) {
          void openGettingStarted();
        }
      });
    }, 1500);
    context.subscriptions.push({ dispose: () => clearTimeout(walkthroughTimer) });
  }

  // ---- Workspace folder change handling ----
  let fileWatcher: FileWatcher | undefined;
  let refreshProjectContext: (() => void) | undefined;
  let refreshProjectConfig: (() => void) | undefined;
  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      runner.resetProjectCheck();
      refreshProjectContext?.();
      refreshProjectConfig?.();
    }),
  );
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration("imde.projectDir")) {
        runner.resetProjectCheck();
        refreshProjectContext?.();
        refreshProjectConfig?.();
      }
    }),
  );

  // ---- IntelliSense (auto-setup include paths / defines from CMake) ----
  const intelliSenseSync = (): string | null => {
    const proj = runner.getProjectDir();
    if (!proj) return null;
    const msg = syncIntelliSense(proj);
    if (msg) { Logger.info(msg); }
    return msg;
  };
  // Run once on activation if compile_commands.json already exists
  const intelliSenseTimer = setTimeout(() => {
    if (hasProject()) {
      intelliSenseSync();
    }
  }, 3000);
  context.subscriptions.push({ dispose: () => clearTimeout(intelliSenseTimer) });

  // ---- Diagnostics (Problems panel integration) ----
  const diagnostics = new ImdeDiagnostics(runner.getProjectDir());
  context.subscriptions.push(diagnostics);

  // ---- File watcher for config changes ----
  fileWatcher = new FileWatcher(context);
  fileWatcher.initialize(runner.getProjectDir());

  // ---- Tree views ----
  const doctorTree = new DoctorTreeProvider(runner);
  const buildTree = new BuildTreeProvider(runner);
  const artifactsTree = new ArtifactsTreeProvider(runner);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider("imde.doctorView", doctorTree),
    vscode.window.registerTreeDataProvider("imde.buildView", buildTree),
    vscode.window.registerTreeDataProvider("imde.artifactsView", artifactsTree),
  );

  let refreshMapStatus: (() => void) | undefined;

  const refreshAll = () => {
    if (!requireProject()) return;
    runner.invalidateJsonCache();
    doctorTree.refresh(true);
    buildTree.refresh();
    artifactsTree.refresh();
    refreshMapStatus?.();
  };

  const refreshProjectState = (options?: { doctor?: boolean; intelliSense?: boolean; map?: boolean }) => {
    if (!hasProject()) return;
    runner.invalidateJsonCache();
    if (options?.doctor) {
      doctorTree.refresh(true);
    }
    buildTree.refresh();
    artifactsTree.refresh();
    if (options?.intelliSense) {
      intelliSenseSync();
    }
    if (options?.map) {
      refreshMapStatus?.();
    }
  };

  const runAction = async (
    command: string,
    args: string[],
    title: string,
    after?: () => void,
  ) => {
    if (!requireProject()) return;
    diagnostics.clear();
    const result = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Window, title, cancellable: false },
      () => runner.runCommand(command, args, { streamOutput: true }),
    );
    if (result.code !== 0 || result.timedOut) {
      const count = diagnostics.report(result.stderr + "\n" + result.stdout);
      if (count > 0) {
        const action = await vscode.window.showErrorMessage(
          t("common.commandFailedWithIssues", command, count),
          t("common.showProblems"), t("common.showTerminal")
        );
        if (action === t("common.showProblems")) {
          vscode.commands.executeCommand("workbench.actions.view.problems");
        } else if (action === t("common.showTerminal")) {
          runner.showCommandTerminal();
        }
        return; // Don't call reportResult again
      }
    }
    await reportResult(runner, command, result);
    if (result.code === 0 && !result.timedOut) {
      after?.();
    }
  };

  const runManagedAction = async (
    command: string,
    args: string[],
    title: string,
    options?: {
      successMessage?: string;
      refreshDoctor?: boolean;
      syncIntelliSense?: boolean;
      refreshMap?: boolean;
      timeoutMs?: number;
    },
  ): Promise<boolean> => {
    if (!requireProject()) return false;
    diagnostics.clear();
    runner.invalidateJsonCache();
    const result = await runner.runCommand(command, args, {
      progressTitle: title,
      progressDetail: title,
      streamOutput: true,
      timeoutMs: options?.timeoutMs,
    });

    if (result.cancelled) {
      vscode.window.setStatusBarMessage(`$(circle-slash) ${t("common.commandCancelled", command)}`, 3000);
      refreshProjectState({
        doctor: options?.refreshDoctor,
        intelliSense: options?.syncIntelliSense,
        map: options?.refreshMap,
      });
      return false;
    }

    if (result.code !== 0 || result.timedOut) {
      const issueCount = diagnostics.report(result.stderr + "\n" + result.stdout);
      const reason = result.timedOut
        ? t("common.timedOut")
        : (result.code === null
          ? t("common.commandFailedUnknown")
          : t("common.commandFailed", result.code));
      vscode.window.setStatusBarMessage(`$(error) ${t("common.commandFailedStatus", command, reason)}`, 5000);
      if (vscode.workspace.getConfiguration("imde").get<boolean>("showOutputOnError") ?? true) {
        runner.showCommandTerminal();
      }
      const action = issueCount > 0
        ? await vscode.window.showErrorMessage(
          t("common.commandFailedWithIssuesAtRuntime", command, reason, issueCount),
          t("common.showProblems"),
          t("common.showTerminal"),
        )
        : await vscode.window.showErrorMessage(
          t("common.commandFailedAtRuntime", command, reason),
          t("common.showTerminal"),
        );
      if (action === t("common.showProblems")) {
        vscode.commands.executeCommand("workbench.actions.view.problems");
      } else if (action === t("common.showTerminal")) {
        runner.showCommandTerminal();
      }
      refreshProjectState({
        doctor: options?.refreshDoctor,
        intelliSense: options?.syncIntelliSense,
        map: options?.refreshMap,
      });
      return false;
    }

    refreshProjectState({
      doctor: options?.refreshDoctor,
      intelliSense: options?.syncIntelliSense,
      map: options?.refreshMap,
    });
    if (options?.successMessage) {
      vscode.window.setStatusBarMessage(`$(check) ${options.successMessage}`, 3000);
    }
    return true;
  };

  // ---- Commands ----
  context.subscriptions.push(
    vscode.commands.registerCommand("imde.openEnv", () => {
      if (!requireProject()) return;
      runner.openEnvOrRunDoctor(true);
      pollRefresh(() => doctorTree.refresh(true), 2000, 2);
    }),
    vscode.commands.registerCommand("imde.doctor", () => {
      if (!requireProject()) return;
      runner.runTerminal("doctor", [], { show: true });
      pollRefresh(() => doctorTree.refresh(true), 2000, 2);
    }),
    vscode.commands.registerCommand("imde.build", () =>
      runManagedAction("build", [], t("common.imdeBuild"), {
        successMessage: t("common.buildCompleted"),
        refreshMap: true,
        syncIntelliSense: true,
      })
    ),
    vscode.commands.registerCommand("imde.configure", () =>
      runManagedAction("configure", [], t("common.imdeConfigure"), {
        successMessage: t("common.configureCompleted"),
        syncIntelliSense: true,
        refreshMap: true,
      })
    ),
    vscode.commands.registerCommand("imde.menuconfig", async () => {
      if (!requireProject()) return;
      const projDir = runner.getProjectDir();
      const cmakeCache = path.join(projDir, "build", "CMakeCache.txt");
      if (!fs.existsSync(cmakeCache)) {
        const configured = await runManagedAction("configure", [], t("common.imdeConfigure"), {
          successMessage: t("common.configureCompleted"),
          syncIntelliSense: true,
          refreshMap: true,
        });
        if (!configured) {
          return;
        }
      }
      runner.runTerminal("menuconfig", ["--configure-if-needed"], { show: true });
      pollRefresh(() => { buildTree.refresh(); artifactsTree.refresh(); }, 3000, 3);
    }),
    vscode.commands.registerCommand("imde.fullCleanBuild", async () => {
      const cleaned = await runManagedAction("fullclean", [], t("common.imdeFullClean"), {
        successMessage: t("common.fullCleanCompleted"),
        refreshMap: true,
      });
      if (!cleaned) {
        return;
      }
      await runManagedAction("build", [], t("common.imdeBuild"), {
        successMessage: t("common.rebuildCompleted"),
        syncIntelliSense: true,
        refreshMap: true,
      });
    }),
    vscode.commands.registerCommand("imde.clean", () =>
      runManagedAction("clean", [], t("common.imdeClean"), {
        successMessage: t("common.cleanCompleted"),
        refreshMap: true,
      })
    ),
    vscode.commands.registerCommand("imde.fullclean", () =>
      runManagedAction("fullclean", [], t("common.imdeFullClean"), {
        successMessage: t("common.fullCleanCompleted"),
        refreshMap: true,
      })
    ),
    vscode.commands.registerCommand("imde.status", async () =>
      requireProject() && runAction("status", [], t("common.readingStatus"), buildTree.refresh.bind(buildTree))
    ),
    vscode.commands.registerCommand("imde.artifacts", async () =>
      requireProject() && runAction("artifacts", [], t("common.readingArtifacts"), artifactsTree.refresh.bind(artifactsTree))
    ),
    vscode.commands.registerCommand("imde.setupToolchain", async () =>
      requireProject() && runAction("setup-toolchain", [], t("common.settingUpToolchain"), refreshAll)
    ),
    vscode.commands.registerCommand("imde.selectDefconfig", () => {
      if (!requireProject()) return;
      return selectDefconfig(runner, context, () => {
        refreshProjectState({ intelliSense: true, map: true });
      });
    }),
    vscode.commands.registerCommand("imde.saveDefconfig", async () => {
      if (!requireProject()) return;
      await saveDefconfig(runner);
      refreshProjectState({ map: true });
    }),

    vscode.commands.registerCommand("imde.copyPath", async (itemOrPath: ArtifactTreeItem | string) => {
      const filePath = typeof itemOrPath === "string" ? itemOrPath : itemOrPath.artifactPath;
      await vscode.env.clipboard.writeText(filePath);
      vscode.window.showInformationMessage(t("common.pathCopied"));
    }),
    vscode.commands.registerCommand("imde.revealFile", async (itemOrPath: ArtifactTreeItem | string) => {
      const filePath = typeof itemOrPath === "string" ? itemOrPath : itemOrPath.artifactPath;
      await vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(filePath));
    }),
    vscode.commands.registerCommand("imde.refresh", refreshAll),

    // Used by Map View webview to open source files from tooltip links
    vscode.commands.registerCommand("imde.openFile", async (args: string | [string, string]) => {
      // Accept single path or [fullPath, relativePath] tuple
      const fullPath = Array.isArray(args) ? args[0] : args;
      const relPath = Array.isArray(args) ? args[1] : "";
      const uri = vscode.Uri.file(fullPath);
      if (fs.existsSync(fullPath)) {
        await vscode.commands.executeCommand("vscode.open", uri);
        return;
      }
      // Fallback: fuzzy search in workspace for the relative source file
      if (relPath) {
        const results = await vscode.window.withProgress(
          { location: vscode.ProgressLocation.Window, title: t("common.searchingSource") },
          () => vscode.workspace.findFiles("**/" + relPath.replace(/\\/g, "/"), null, 1)
        );
        if (results.length > 0) {
          await vscode.commands.executeCommand("vscode.open", results[0]);
          return;
        }
      }
      vscode.window.showWarningMessage(t("common.sourceNotFound", relPath || fullPath));
    }),

    // ---- Pinmux ----
    vscode.commands.registerCommand("imde.pinmux", async () => {
      if (!requireProject()) return;
      const projectDir = runner.getProjectDir();
      try {
        const [{ discoverPinmuxTargets }, { loadPinmuxFile }, { loadBoardPinmuxFile }, { generateBoardPinmuxSource, generateBoardPinsHeader }, { createPinmuxBoard, deletePinmuxBoard, validateBoardId }, { PinmuxPanel }] = await Promise.all([
          import("./pinmux/discovery"),
          import("./pinmux/parser"),
          import("./pinmux/boardParser"),
          import("./pinmux/boardGenerator"),
          import("./pinmux/boardWorkspace"),
          import("./pinmux/panel"),
        ]);
        const definitionCache = new Map<string, Awaited<ReturnType<typeof loadPinmuxFile>>>();
        const loadDefinition = async (filePath: string) => {
          const cached = definitionCache.get(filePath);
          if (cached) return cached;
          const loaded = await loadPinmuxFile(filePath);
          definitionCache.set(filePath, loaded);
          return loaded;
        };
        const chips = await discoverPinmuxTargets(projectDir);
        if (chips.length === 0) {
          vscode.window.showWarningMessage(t("common.noBspChips"));
          return;
        }
        const chipItems = await Promise.all(chips.map(async chip => {
          const packages = await Promise.all(chip.pinlistFiles.map(async file => {
            try {
              const { definition } = await loadDefinition(file);
              return `${definition.chip.name} · ${definition.package.name}`;
            } catch {
              return path.basename(file, ".impx");
            }
          }));
          return {
            label: chip.id,
            description: packages.length ? packages.join("  |  ") : (chip.boards.length === 1 ? t("common.boardCountSingle") : t("common.boardCount", chip.boards.length)),
            detail: chip.pinlistFiles.length === 1 ? t("common.definitionCountSingle") : t("common.definitionCount", chip.pinlistFiles.length),
            chip,
          };
        }));
        while (true) {
        const chipItem = await vscode.window.showQuickPick(
          chipItems,
          { placeHolder: t("common.selectChip") },
        );
        if (!chipItem) return;
        const sources = (["project", "test"] as const).filter(source =>
          chipItem.chip.boards.some(board => board.source === source) || chipItem.chip.sourceDirectories[source]);
        while (true) {
        const sourceItem = await vscode.window.showQuickPick(
          [{ label: `← ${t("common.back")}`, description: t("common.returnToChipSelection"), alwaysShow: true, isBack: true as const }, ...sources.map(source => ({
            label: source,
            description: chipItem.chip.boards.filter(board => board.source === source).length === 1
              ? t("common.boardCountSingle")
              : t("common.boardCount", chipItem.chip.boards.filter(board => board.source === source).length),
            source,
          }))],
          { placeHolder: t("common.selectSource", chipItem.chip.id) },
        );
        if (!sourceItem) return;
        if ("isBack" in sourceItem) break;
        const sourceBoards = chipItem.chip.boards.filter(board => board.source === sourceItem.source);
        const { parseBoardPinmuxIdentity } = await import("./pinmux/boardIdentity");
        const boardItems = await Promise.all(sourceBoards.map(async board => {
          let detail: string;
          try {
            const identity = parseBoardPinmuxIdentity(await fs.promises.readFile(board.pinmuxFile, "utf8"));
            detail = identity
              ? t("common.chipPackageLabel", identity.chipId, identity.packageId)
              : t("common.chipPackageNotSpecified");
          } catch (error) {
            detail = t("common.chipPackageError", error instanceof Error ? error.message : String(error));
          }
          return {
            label: board.id,
            description: path.relative(projectDir, board.pinmuxFile),
            detail,
            board,
            action: "open" as const,
          };
        }));
        const boardChoices = [
          { label: `← ${t("common.back")}`, description: t("common.returnToSourceSelection"), alwaysShow: true, isBack: true as const },
          ...boardItems,
          { label: `$(add) ${t("common.createBlankBsp")}`, description: t("common.createUnder", sourceItem.source), action: "create" as const },
          ...(sourceBoards.length > 0
            ? [{ label: `$(trash) ${t("common.deleteBsp")}`, description: t("common.deleteBspDescription"), action: "delete" as const }]
            : []),
        ];
        const boardItem = await vscode.window.showQuickPick(boardChoices, { placeHolder: t("common.selectBoard", chipItem.chip.id) });
        if (!boardItem) return;
        if ("isBack" in boardItem) continue;
        if (boardItem.action === "delete") {
          const deleteItem = await vscode.window.showQuickPick(
            sourceBoards.map(board => ({
              label: board.id,
              description: `${board.source} · ${path.relative(projectDir, board.directory)}`,
              board,
            })),
            { placeHolder: t("common.selectBspToDelete", chipItem.chip.id) },
          );
          if (!deleteItem) return;
          if (PinmuxPanel.isShowingBoard(chipItem.chip.id, deleteItem.board.id)) {
            vscode.window.showWarningMessage(t("common.closePinmuxBeforeDelete", chipItem.chip.id, deleteItem.board.id));
            return;
          }
          const boardDirectory = path.resolve(deleteItem.board.directory);
          const dirtyDocument = vscode.workspace.textDocuments.find(document => {
            if (!document.isDirty || document.uri.scheme !== "file") return false;
            const relative = path.relative(boardDirectory, path.resolve(document.uri.fsPath));
            return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
          });
          if (dirtyDocument) {
            vscode.window.showWarningMessage(t("common.saveOrCloseBeforeDelete", path.basename(dirtyDocument.uri.fsPath), deleteItem.board.id));
            return;
          }
          const confirmed = await vscode.window.showWarningMessage(
            t("common.deleteBspConfirm", chipItem.chip.id, deleteItem.board.id),
            {
              modal: true,
              detail: t("common.deleteBspDetail", path.relative(projectDir, boardDirectory)),
            },
            t("common.deleteBspButton"),
          );
          if (confirmed !== t("common.deleteBspButton")) return;
          const deleted = await deletePinmuxBoard({
            boardId: deleteItem.board.id,
            chipId: chipItem.chip.id,
            chipDirectory: deleteItem.board.chipDirectory,
          });
          vscode.window.showInformationMessage(t("common.bspDeleted", chipItem.chip.id, deleted.boardId));
          refreshProjectState({ map: true });
          return;
        }
        if (chipItem.chip.pinlistFiles.length === 0) {
          throw new Error(t("common.noPinlist", chipItem.chip.id));
        }
        let pinlistFile = chipItem.chip.pinlistFiles[0];
        const { resolveBoardPinlist } = await import("./pinmux/boardIdentity");
        const boardPinlist = boardItem.action === "open"
          ? await resolveBoardPinlist(boardItem.board.pinmuxFile, chipItem.chip.pinlistFiles)
          : undefined;
        if (boardPinlist) pinlistFile = boardPinlist;
        if (!boardPinlist && chipItem.chip.pinlistFiles.length > 1) {
          const packageItems = await Promise.all(chipItem.chip.pinlistFiles.map(async filePath => {
            try {
              const { definition } = await loadDefinition(filePath);
              return {
                label: definition.package.name,
                description: t("common.pinCountDescription", definition.chip.name, definition.package.id, definition.package.pinCount, path.relative(projectDir, filePath)),
                filePath,
              };
            } catch {
              return { label: path.basename(filePath), description: path.relative(projectDir, filePath), filePath };
            }
          }));
          const pinlistItem = await vscode.window.showQuickPick(
            packageItems,
            { placeHolder: t("common.selectPackage", chipItem.chip.id) },
          );
          if (!pinlistItem) return;
          pinlistFile = pinlistItem.filePath;
        }
        const { definition, filePath } = await loadDefinition(pinlistFile);
        if (boardItem.action === "create") {
          const boardId = await vscode.window.showInputBox({
            prompt: t("common.createBlankBspPrompt", chipItem.chip.id),
            placeHolder: "pd_lock",
            validateInput: value => validateBoardId(value.trim()),
          });
          if (!boardId) return;
          const normalizedBoardId = boardId.trim();
          const pinmuxSource = generateBoardPinmuxSource(definition, chipItem.chip.id, normalizedBoardId, [], {
            mode: "persisted",
            allowEmpty: true,
          });
          const boardPinsSource = generateBoardPinsHeader(chipItem.chip.id, normalizedBoardId, []);
          const confirmed = await vscode.window.showWarningMessage(
            t("common.createBlankBspConfirm", chipItem.chip.id, normalizedBoardId),
            {
              modal: true,
              detail: t("common.createBlankBspDetail"),
            },
            t("common.createBoardButton"),
          );
          if (confirmed !== t("common.createBoardButton")) return;
          const created = await createPinmuxBoard({
            boardId: normalizedBoardId,
            chipId: chipItem.chip.id,
            chipDirectory: chipItem.chip.sourceDirectories[sourceItem.source] || chipItem.chip.directory,
            pinmuxSource,
            boardPinsSource,
          });
          const boardPinmux = await loadBoardPinmuxFile(created.pinmuxFile, definition);
          PinmuxPanel.createOrShow(context, definition, filePath, chipItem.chip.id, created.boardId, boardPinmux);
          return;
        }
        const boardPinmux = await loadBoardPinmuxFile(boardItem.board.pinmuxFile, definition);
        PinmuxPanel.createOrShow(context, definition, filePath, chipItem.chip.id, boardItem.board.id, boardPinmux);
        return;
        }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        vscode.window.showErrorMessage(t("common.pinmuxOperationFailed", message));
      }
    }),

    // ---- Map View ----
    vscode.commands.registerCommand("imde.viewMap", async (item?: ArtifactTreeItem) => {
      if (!requireProject()) return;
      let filePath: string | undefined;
      if (typeof item === "string") {
        filePath = item;
      } else if (item?.artifactPath) {
        filePath = item.artifactPath;
      } else {
        // Find .map artifact automatically
        const data = await runner.captureJson<{ artifacts?: Record<string, { path: string; exists: boolean }> }>("artifacts");
        if (data?.artifacts) {
          const maps = Object.entries(data.artifacts)
            .filter(([k, v]) => k.toLowerCase().endsWith(".map") && v.exists)
            .map(([k, v]) => ({ label: k, path: v.path }));
          if (maps.length === 1) {
            filePath = maps[0].path;
          } else if (maps.length > 1) {
            const picked = await vscode.window.showQuickPick(maps, { placeHolder: t("common.selectMapFile") });
            filePath = picked?.path;
          }
        }
        if (!filePath) {
          vscode.window.showWarningMessage(t("common.noMapArtifact"));
          return;
        }
      }
      try {
        const mapData = await getCachedMapData(filePath);
        const { MapViewPanel } = await import("./mapview/panel");
        MapViewPanel.createOrShow(filePath, mapData, runner.getProjectDir());
      } catch (err: any) {
        vscode.window.showErrorMessage(t("common.failedParseMap", err.message));
      }
    }),

    // ---- GUI Config (Visual Kconfig Editor) ----
    vscode.commands.registerCommand("imde.guiConfig", async (uri?: vscode.Uri) => {
      if (!requireProject()) return;
      const workspaceFolder = uri
        ? vscode.workspace.getWorkspaceFolder(uri)
        : vscode.workspace.workspaceFolders?.find(folder => folder.uri.fsPath === runner.getProjectDir())
          ?? vscode.workspace.workspaceFolders?.[0];

      if (!workspaceFolder) {
        vscode.window.showErrorMessage(t("common.openWorkspaceFirst"));
        return;
      }

      // Check .config exists
      const projDir = runner.getProjectDir();
      const configPath = path.join(projDir, ".config");
      if (!fs.existsSync(configPath)) {
        const action = await vscode.window.showWarningMessage(
          t("common.noConfigFound"),
          t("common.selectDefconfig")
        );
        if (action === t("common.selectDefconfig")) {
          await selectDefconfig(runner, context);
        }
        return;
      }

      // .config exists but build directory may have been cleaned — auto-configure
      const cmakeCache = path.join(projDir, "build", "CMakeCache.txt");
      if (!fs.existsSync(cmakeCache)) {
        const configured = await runManagedAction("configure", [], t("common.imdeConfigure"), {
          successMessage: t("common.configureCompleted"),
          syncIntelliSense: true,
          refreshMap: true,
        });
        if (!configured) {
          return;
        }
      }

      try {
        const { MenuconfigPanel } = await import("./menuconfig/MenuconfigPanel");
        const target = extensionKconfig(projDir);
        MenuconfigPanel.createOrShow(
          context.extensionUri,
          workspaceFolder.uri,
          context,
          target ? vscode.Uri.file(target) : undefined,
          vscode.Uri.file(configPath),
        );
      } catch (error: any) {
        vscode.window.showErrorMessage(t("common.failedOpenGuiConfig", error.message));
      }
    }),

    // ---- IntelliSense ----
    vscode.commands.registerCommand("imde.setupIntelliSense", () => {
      if (!requireProject()) return;
      runner.invalidateJsonCache();
      const msg = intelliSenseSync();
      if (msg) {
        vscode.window.showInformationMessage(msg);
      } else {
        vscode.window.showWarningMessage(t("common.compileCommandsNotFound"));
      }
    }),

  );

  // ---- Status bar quick actions ----
  // Polling helper: refresh after terminal commands complete
  const pollRefresh = (fn: () => void, delay = 3000, retries = 3) => {
    let count = 0;
    const attempt = () => {
      fn();
      if (++count < retries) setTimeout(attempt, delay);
    };
    setTimeout(attempt, delay);
  };

  const mkBar = (text: string, cmd: string, tooltip: string, priority: number) => {
    const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, priority);
    item.command = cmd;
    item.text = text;
    item.tooltip = tooltip;
    item.show();
    return item;
  };

  let statusBarItems: vscode.StatusBarItem[] = [];
  let mapBar: vscode.StatusBarItem | undefined;
  let hasMapArtifact = false;
  let mapWatcher: vscode.FileSystemWatcher | undefined;
  let mapWatcherRoot = "";

  async function detectMapArtifact(): Promise<boolean> {
    if (!hasProject()) {
      return false;
    }
    try {
      const root = runner.getProjectDir();
      const matches = await fastGlob("build/artifacts/**/*.map", {
        cwd: root,
        onlyFiles: true,
        dot: true,
        followSymbolicLinks: false,
      });
      return matches.length > 0;
    } catch {
      return false;
    }
  }

  const statusBarDefinitions: Record<
    StatusBarItemId,
    { text: () => string; command: string; tooltip: () => string }
  > = {
    environment: {
      text: () => `$(terminal-bash) IMDE ${PACKAGE_JSON.version || ""}`.trim(),
      command: "imde.openEnv",
      tooltip: () => t("common.openTerminal"),
    },
    configure: {
      text: () => `$(settings-gear) ${t("common.configure")}`,
      command: "imde.configure",
      tooltip: () => t("common.configure"),
    },
    selectDefconfig: {
      text: () => `$(list-selection) ${t("common.select")}`,
      command: "imde.selectDefconfig",
      tooltip: () => t("common.selectDefconfig"),
    },
    pinmux: {
      text: () => `$(circuit-board) ${t("common.pinmux")}`,
      command: "imde.pinmux",
      tooltip: () => t("common.openPinmux"),
    },
    guiConfig: {
      text: () => `$(settings) ${t("common.config")}`,
      command: "imde.guiConfig",
      tooltip: () => t("common.guiConfig"),
    },
    build: {
      text: () => `$(play) ${t("common.build")}`,
      command: "imde.build",
      tooltip: () => t("common.build"),
    },
    clean: {
      text: () => `$(trash) ${t("common.clean")}`,
      command: "imde.clean",
      tooltip: () => t("common.clean"),
    },
    fullClean: {
      text: () => `$(trash) ${t("common.fullClean")}`,
      command: "imde.fullclean",
      tooltip: () => t("common.fullClean"),
    },
    viewMap: {
      text: () => `$(symbol-color) ${t("common.map")}`,
      command: "imde.viewMap",
      tooltip: () => t("common.viewMemoryMap"),
    },
  };

  function rebuildStatusBar(): void {
    statusBarItems.forEach(item => item.dispose());
    statusBarItems = [];
    mapBar = undefined;

    const configured = vscode.workspace.getConfiguration("imde").get<unknown>("statusBar.items");
    const ids = configured === undefined
      ? [...DEFAULT_STATUS_BAR_ITEMS]
      : normalizeStatusBarItems(configured);
    const total = ids.length;
    ids.forEach((id, index) => {
      const definition = statusBarDefinitions[id];
      if (!definition) return;
      const priority = 100 - ((index / Math.max(1, total)) * 10);
      const item = mkBar(definition.text(), definition.command, definition.tooltip(), priority);
      if (id === "viewMap") {
        mapBar = item;
        if (!hasMapArtifact) item.hide();
      }
      statusBarItems.push(item);
    });
  }

  async function updateMapBarVisibility() {
    if (!hasProject()) {
      hasMapArtifact = false;
      mapBar?.hide();
      return;
    }
    hasMapArtifact = await detectMapArtifact();
    if (mapBar) {
      if (hasMapArtifact) mapBar.show();
      else mapBar.hide();
    }
  }
  refreshMapStatus = () => { void updateMapBarVisibility(); };

  function rebuildMapWatcher(): void {
    mapWatcher?.dispose();
    mapWatcher = undefined;
    mapWatcherRoot = "";
    if (!hasProject()) {
      return;
    }
    const root = runner.getProjectDir();
    if (!root) {
      return;
    }
    mapWatcherRoot = root;
    mapWatcher = vscode.workspace.createFileSystemWatcher(
      new vscode.RelativePattern(vscode.Uri.file(root), "build/artifacts/**/*.map"),
    );
    mapWatcher.onDidCreate(() => { void updateMapBarVisibility(); });
    mapWatcher.onDidChange(() => { void updateMapBarVisibility(); });
    mapWatcher.onDidDelete(() => { void updateMapBarVisibility(); });
  }

  refreshProjectContext = () => {
    const root = runner.getProjectDir();
    diagnostics.setWorkspaceRoot(root);
    if (fileWatcher) {
      fileWatcher.initialize(root || undefined);
    }
    if (root !== mapWatcherRoot) {
      rebuildMapWatcher();
    }
    if (root) {
      buildTree.refresh();
      artifactsTree.refresh();
      doctorTree.refresh(true);
      refreshMapStatus?.();
    } else {
      hasMapArtifact = false;
      mapBar?.hide();
    }
  };
  refreshProjectConfig = () => {
    rebuildStatusBar();
    void updateMapBarVisibility();
  };

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration("imde.statusBar.items")) {
        rebuildStatusBar();
        void updateMapBarVisibility();
      }
    }),
  );
  const initialMapTimer = setTimeout(updateMapBarVisibility, 2000);
  context.subscriptions.push({ dispose: () => clearTimeout(initialMapTimer) });

  rebuildStatusBar();
  rebuildMapWatcher();
  void updateMapBarVisibility();
}

async function reportResult(runner: ImdeRunner, command: string, result: ImdeCommandResult): Promise<void> {
  if (result.code === 0 && !result.timedOut) {
    return;
  }

  const reason = result.timedOut
    ? t("common.timedOut")
    : (result.code === null ? t("common.commandFailedUnknown") : t("common.commandFailed", result.code));
  const action = vscode.workspace.getConfiguration("imde").get<boolean>("showOutputOnError") ?? true
    ? await vscode.window.showErrorMessage(t("common.commandFailedAtRuntime", command, reason), t("common.showTerminal"))
    : await vscode.window.showErrorMessage(t("common.commandFailedAtRuntime", command, reason));
  if (action === t("common.showTerminal")) {
    runner.showCommandTerminal();
  }
}

export function deactivate() {
  Logger.info("IMDE extension is now deactivated");
}
