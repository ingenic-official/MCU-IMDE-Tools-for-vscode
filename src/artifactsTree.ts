import * as vscode from "vscode";
import { ImdeRunner } from "./imdeRunner";
import { t } from "./i18n";

export class ArtifactTreeItem extends vscode.TreeItem {
  constructor(label: string, public readonly artifactPath: string, exists: boolean, size: string) {
    super(label);
    this.description = exists ? size : t("common.artifactNotBuilt");
    this.iconPath = new vscode.ThemeIcon(exists ? "file" : "circle-slash");
    this.tooltip = artifactPath;
    if (exists) {
      this.command = { command: "vscode.open", title: t("common.open"), arguments: [vscode.Uri.file(artifactPath)] };
      this.contextValue = label.toLowerCase().endsWith(".map") ? "imdeMapArtifact" : "imdeArtifact";
    }
  }
}

export class ArtifactsTreeProvider implements vscode.TreeDataProvider<vscode.TreeItem> {
  private _onDidChange = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChange.event;
  private cached: vscode.TreeItem[] = [];
  private loading = false;
  private loaded = false;

  constructor(private runner: ImdeRunner) {}

  refresh(): void {
    if (this.loading) return;
    this.loading = true;
    this._fetch().then(items => {
      this.cached = items;
    }).catch(() => {
      this.cached = [];
    }).finally(() => {
      this.loaded = true;
      this.loading = false;
      this._onDidChange.fire();
    });
  }

  getTreeItem(element: vscode.TreeItem): vscode.TreeItem { return element; }

  getChildren(): vscode.TreeItem[] {
    if (!this.loaded && !this.loading) this.refresh();
    if (this.loading) {
      const item = new vscode.TreeItem(t("common.loadingArtifacts"));
      item.iconPath = new vscode.ThemeIcon("loading~spin");
      return [item];
    }
    return this.cached;
  }

  private async _fetch(): Promise<vscode.TreeItem[]> {
    const data = await this.runner.captureJson("artifacts");
    if (!data?.artifacts) {
      const ti = new vscode.TreeItem(t("common.noArtifacts"));
      ti.iconPath = new vscode.ThemeIcon("warning");
      ti.description = t("common.buildFirst");
      ti.tooltip = "Run IMDE Build to generate artifacts.";
      ti.command = { command: "imde.build", title: t("common.build") };
      return [ti];
    }

    const items = Object.entries(data.artifacts).map(([key, meta]: [string, any]) => {
      const exists = meta.exists;
      const size = meta.size ? `${(meta.size / 1024).toFixed(1)} KB` : "";
      return new ArtifactTreeItem(key, meta.path, exists, size);
    });
    const builtCount = items.filter((item) => item.contextValue === "imdeArtifact" || item.contextValue === "imdeMapArtifact").length;
    if (items.length > 0 && builtCount === 0) {
      const build = new vscode.TreeItem(t("common.artifactsNotBuilt"), vscode.TreeItemCollapsibleState.None);
      build.iconPath = new vscode.ThemeIcon("play");
      build.description = t("common.runBuild");
      build.command = { command: "imde.build", title: t("common.build") };
      return [build, ...items];
    }
    return items;
  }
}
