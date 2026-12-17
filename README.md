<div align="center">
  <img src="media/ingenic_logo.png" width="96" alt="Ingenic logo">

  <h1>IMDE</h1>

  <p><strong>Ingenic MCU SDK 的 VS Code 开发环境扩展</strong></p>

  <p>
    简体中文 | <a href="README.en.md">English</a>
  </p>

  <p>
    <a href="https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/actions/workflows/ci.yml"><img src="https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
    <a href="https://code.visualstudio.com/"><img src="https://img.shields.io/badge/VS%20Code-%3E%3D1.85-007ACC?logo=visualstudiocode&logoColor=white" alt="VS Code 1.85+"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-ISC-0B6BCB" alt="ISC License"></a>
  </p>

  <p>
    <a href="https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/releases/latest">最新发布</a>
    &nbsp;|&nbsp;
    <a href="#快速开始">快速开始</a>
    &nbsp;|&nbsp;
    <a href="docs/development.md">开发文档</a>
    &nbsp;|&nbsp;
    <a href="docs/architecture.md">架构说明</a>
  </p>
</div>

---

IMDE 将 SDK 中的 `tools/imde/imde.py` 命令行工具集成到 VS Code。它面向
包含 `imde.json` 的 Ingenic MCU SDK 工程，把环境检查、配置、编译固件、
Pinmux、图形化配置、产物浏览和内存地图分析统一到一个工作区。

扩展界面会跟随 VS Code 的语言自动切换，目前支持简体中文、繁体中文、英语、
德语、西班牙语、法语、日语、韩语、瑞典语和土耳其语。

## 为什么使用 IMDE

| 开发环节 | IMDE 提供的能力 |
| --- | --- |
| 环境准备 | `IMDE: 运行环境检查` 检查 Python、CMake、Ninja 与工具链状态。 |
| 构建配置 | 选择配置，执行配置构建、编译固件、清理与全量清理。 |
| 图形配置 | 通过图形化配置编辑 Kconfig，并保留 Kconfig 依赖与可见性规则。 |
| 板级开发 | 发现芯片和 BSP，配置引脚并生成板级源文件。 |
| 结果分析 | 浏览构建产物，在内存地图中查看 ROM、RAM、模块和源文件关联。 |
| 代码补全 | 从 `compile_commands.json` 更新 C/C++ IntelliSense 配置。 |
| 多语言 | 扩展清单、命令、提示、视图和首次使用教学随 VS Code 语言切换。 |

## 快速开始

### 1. 安装扩展

1. 打开 [最新 Release](https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/releases/latest)。
2. 下载 `imde-<version>.vsix`。
3. 在 VS Code 命令面板执行 `Extensions: Install from VSIX...`。
4. 选择下载的 VSIX，然后重新加载 VS Code。

### 2. 打开 SDK 工程

在 VS Code 中打开包含 `imde.json` 的 SDK 工程目录。也可以打开 SDK 工程的上一级
目录，IMDE 会按 `imde.json` 或 `tools/imde/imde.py` 等工程标识，在工作区目录、
上级目录及最多 3 级子目录中自动查找工程，不依赖目录名 `proj`。如有需要，可通过
`imde.projectDir` 手动指定工程目录。

然后运行：

```text
IMDE: 运行环境检查
```

环境检查通过后，按以下顺序开始工作：

```text
IMDE: 选择配置
IMDE: 配置构建
IMDE: 编译固件
```

## 工作流

```mermaid
flowchart LR
    A["SDK 工程 imde.json"] --> B["IMDE VS Code 扩展"]
    B --> C["环境检查"]
    B --> D["选择配置 / 配置构建 / 编译固件"]
    B --> E["图形化配置 / 引脚配置"]
    D --> F["构建产物"]
    F --> G["构建产物 / 内存地图"]
    D --> H["compile_commands.json"]
    H --> I["IntelliSense"]
```

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `IMDE: 运行环境检查` | 检查 SDK 工程与主机开发环境。 |
| `IMDE: 选择配置` | 选择并写入工程配置。 |
| `IMDE: 配置构建` | 生成或更新构建目录。 |
| `IMDE: 编译固件` | 编译当前 SDK 工程。 |
| `IMDE: 全量清理` | 清理构建产物和配置生成结果。 |
| `IMDE: 图形化配置` | 打开 Kconfig 图形化配置界面。 |
| `IMDE: 引脚配置` | 打开芯片与 BSP 的引脚配置工具。 |
| `IMDE: 查看内存地图` | 打开构建产物的交互式内存地图。 |
| `IMDE: 配置 IntelliSense` | 根据编译数据库生成 C/C++ IntelliSense 配置。 |
| `IMDE: 打开快速入门` | 随时重新打开 IMDE 使用引导。 |

<details>
<summary><strong>常用设置</strong></summary>

| 设置 | 默认值 | 说明 |
| --- | --- | --- |
| `imde.projectDir` | 空 | 手动指定 SDK 工程路径；留空时按工程标识自动发现。 |
| `imde.terminalName` | `IMDE` | 集成终端显示的名称。 |
| `imde.captureTimeoutMs` | `15000` | 视图使用的短时 JSON 命令超时，单位为毫秒。 |
| `imde.commandTimeoutMs` | `0` | 非交互命令超时；`0` 表示不限制。 |
| `imde.showOutputOnError` | `true` | 受管命令失败时显示 IMDE 终端。 |
| `imde.guiConfig.autoHeaderPath` | 空 | GUI Config 生成 C 头文件的可选路径。 |
| `imde.statusBar.items` | 见说明 | 控制底部状态栏按钮的显示、隐藏和顺序。可选值：`environment`、`configure`、`selectDefconfig`、`pinmux`、`guiConfig`、`build`、`clean`、`fullClean`、`viewMap`。 |

</details>

状态栏默认顺序为：`environment`、`selectDefconfig`、`pinmux`、`guiConfig`、
`build`、`fullClean`、`viewMap`。修改配置后会立即刷新，无需重新加载 VS Code。

界面中的 `doctor` 表示“环境检查”，`configure` 表示“配置构建”，`build` 表示
“编译固件”，`full clean` 表示“全量清理”，`pinmux` 表示“引脚配置”，`map`
表示“内存地图”。环境检查项使用“准备就绪 / 未就绪”表示状态。以上术语会按
各语言保留对应的技术名词，而不是统一硬编码为英文。

## 开发

```powershell
npm ci
npm run verify
```

`verify` 会依次执行严格类型检查、多语言包校验、Webpack 构建、自动化测试和 VSIX 内容检查。

| 文档 | 内容 |
| --- | --- |
| [开发文档](docs/development.md) | 调试、构建、测试、打包与发布流程。 |
| [架构说明](docs/architecture.md) | 扩展 Host、Webview 和功能模块边界。 |
| [Release 清单](docs/releasing.md) | 版本发布与 GitHub Release 步骤。 |
| [更新日志](CHANGELOG.md) | 版本历史与用户可见变更。 |

## 仓库结构

```text
.
|- src/                 扩展 TypeScript 与 Webview 源码
|- test/                自动化测试与可复用 fixture
|- media/               扩展运行所需的图标资源
|- docs/                开发、架构与发布文档
|- .github/             CI 与 GitHub 协作配置
|- CHANGELOG.md         版本历史
|- package.json         扩展清单与 npm 脚本
`- webpack.config.js    扩展与 Webview 打包配置
```

## 贡献与安全

欢迎通过 GitHub Issues 报告问题或提出功能建议。提交 Pull Request 前请阅读
[CONTRIBUTING.md](CONTRIBUTING.md)。安全问题请不要公开提交，应遵循
[SECURITY.md](SECURITY.md) 中的私密报告流程。

## 许可证

本项目使用 [ISC License](LICENSE) 发布。

<p align="right"><a href="#imde">回到顶部</a></p>
