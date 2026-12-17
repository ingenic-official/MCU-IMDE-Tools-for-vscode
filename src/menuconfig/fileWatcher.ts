/*
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 * 
 *    http://www.apache.org/licenses/LICENSE-2.0
 * 
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import * as vscode from 'vscode';
import { KconfigSessionCache } from './KconfigSessionCache';
import { t } from '../i18n';

export class FileWatcher {
    private static instance: FileWatcher | undefined;
    private fileWatchers: vscode.FileSystemWatcher[] = [];
    private watcherSubscriptions: vscode.Disposable[] = [];
    private ignoreNextChangeTimestamp: number = 0;
    private projectRoot: string | undefined;

    constructor(_context: vscode.ExtensionContext) {
        FileWatcher.instance = this;
    }

    public static getInstance(): FileWatcher | undefined {
        return FileWatcher.instance;
    }

    /**
     * 忽略接下来一段时间内的文件变化通知（用于内部保存）
     * @param durationMs 忽略时长（毫秒），默认 1000ms
     */
    public ignoreNextChange(durationMs: number = 1000): void {
        this.ignoreNextChangeTimestamp = Date.now() + durationMs;
    }

    public initialize(projectRoot?: string) {
        this.disposeWatchers();
        this.projectRoot = projectRoot;
        const root = projectRoot;
        if (!root) {
            return;
        }
        const workspaceFolder = vscode.Uri.file(root);

        const configPattern = new vscode.RelativePattern(workspaceFolder, '**/{sdkconfig,defconfig,.config,*_defconfig}');
        const kconfigPattern = new vscode.RelativePattern(workspaceFolder, '**/{Kconfig,Kconfig.*}');

        this.registerWatcher(configPattern, (uri) => this.handleConfigFileChange(uri));
        this.registerWatcher(kconfigPattern, (uri) => this.handleKconfigFileChange(uri));
    }

    private registerWatcher(pattern: vscode.GlobPattern, onChange: (uri: vscode.Uri) => void): void {
        const watcher = vscode.workspace.createFileSystemWatcher(pattern);

        watcher.onDidCreate((uri) => {
            if (Date.now() < this.ignoreNextChangeTimestamp) {
                return;
            }
            onChange(uri);
        });

        watcher.onDidChange((uri) => {
            if (Date.now() < this.ignoreNextChangeTimestamp) {
                return;
            }
            onChange(uri);
        });

        watcher.onDidDelete((uri) => {
            if (Date.now() < this.ignoreNextChangeTimestamp) {
                return;
            }
            onChange(uri);
        });

        let disposed = false;
        const subscription: vscode.Disposable = {
            dispose: () => {
                if (disposed) return;
                disposed = true;
                watcher.dispose();
            },
        };
        this.fileWatchers.push(watcher);
        this.watcherSubscriptions.push(subscription);
    }

    private disposeWatchers(): void {
        this.watcherSubscriptions.forEach(subscription => subscription.dispose());
        this.watcherSubscriptions = [];
        this.fileWatchers = [];
    }

    private getFileName(uri: vscode.Uri): string {
        return uri.fsPath.split(/[\\/]/).pop() || 'Unknown';
    }

    private handleConfigFileChange(uri: vscode.Uri) {
        if (Date.now() < this.ignoreNextChangeTimestamp) {
            return;
        }

        const fileName = this.getFileName(uri);
        vscode.window.showInformationMessage(
            t('common.configFileChanged', fileName)
        );
    }

    private handleKconfigFileChange(uri: vscode.Uri): void {
        if (Date.now() < this.ignoreNextChangeTimestamp) {
            return;
        }

        KconfigSessionCache.clearHotCache();
        const cacheRoot = this.projectRoot || vscode.workspace.getWorkspaceFolder(uri)?.uri.fsPath;
        if (cacheRoot) {
            const cache = new KconfigSessionCache(cacheRoot);
            void cache.invalidate();
        }

        const fileName = this.getFileName(uri);
        vscode.window.showInformationMessage(
            t('common.kconfigFileChanged', fileName)
        );
    }

    public dispose() {
        this.disposeWatchers();
        if (FileWatcher.instance === this) {
            FileWatcher.instance = undefined;
        }
    }
}
