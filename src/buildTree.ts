import * as vscode from "vscode";
import { ImdeRunner } from "./imdeRunner";
import { t } from "./i18n";

export class BuildTreeProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
  private _onDidChange = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChange.event;

  constructor(private runner: ImdeRunner) {}

  refresh(): void { this._onDidChange.fire(); }

  getTreeItem(element: vscode.TreeItem): vscode.TreeItem { return element; }

  async getChildren(): Promise<vscode.TreeItem[]> {
    const items: vscode.TreeItem[] = [];

    const data = await this.runner.captureJson("status");
    if (data) {
      const state = data.state || "unknown";
      const ok = state.startsWith("matched") && data.buildConfigured;
      const statusItem = new vscode.TreeItem(
        t("common.statusLabel", state), vscode.TreeItemCollapsibleState.None
      );
      statusItem.iconPath = new vscode.ThemeIcon(ok ? "pass" : "warning");
      statusItem.description = data.buildConfigured ? t("common.configuredState") : t("common.notConfiguredState");
      statusItem.tooltip = data.buildConfigured
        ? t("common.buildConfigured")
        : t("common.buildNotConfigured");
      items.push(statusItem);
      if (data.defconfig) {
        const defconfig = new vscode.TreeItem(t("common.defconfigLabel", data.defconfig), vscode.TreeItemCollapsibleState.None);
        defconfig.iconPath = new vscode.ThemeIcon("symbol-file");
        items.push(defconfig);
      } else {
        const defconfig = new vscode.TreeItem(t("common.noDefconfigSelected"), vscode.TreeItemCollapsibleState.None);
        defconfig.iconPath = new vscode.ThemeIcon("warning");
        defconfig.description = t("common.selectOne");
        defconfig.command = { command: "imde.selectDefconfig", title: t("common.selectDefconfig") };
        items.push(defconfig);
      }
    } else {
      const failed = new vscode.TreeItem(t("common.statusUnavailable"), vscode.TreeItemCollapsibleState.None);
      failed.iconPath = new vscode.ThemeIcon("warning");
      failed.description = t("common.runDoctor");
      failed.command = { command: "imde.doctor", title: t("common.runDoctor") };
      items.push(failed);
    }

    // ---- Action buttons (command-linked tree items) ----
    const mkBtn = (label: string, cmd: string, icon: string, desc?: string): vscode.TreeItem => {
      const ti = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);
      ti.command = { command: cmd, title: label };
      ti.iconPath = new vscode.ThemeIcon(icon);
      ti.description = desc;
      return ti;
    };

    items.push(mkBtn(t("common.build"), "imde.build", "play"));
    items.push(mkBtn(t("common.configure"), "imde.configure", "settings-gear"));
    items.push(mkBtn(t("common.selectDefconfig"), "imde.selectDefconfig", "list-selection"));
    items.push(mkBtn(t("common.guiConfig"), "imde.guiConfig", "settings"));
    items.push(mkBtn(t("common.pinmux"), "imde.pinmux", "circuit-board"));
    items.push(mkBtn(t("common.saveConfig"), "imde.saveDefconfig", "save"));
    items.push(mkBtn(t("common.clean"), "imde.clean", "trash"));
    items.push(mkBtn(t("common.fullClean"), "imde.fullclean", "warning"));
    return items;
  }
}
