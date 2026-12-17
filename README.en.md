<div align="center">
  <img src="media/ingenic_logo.png" width="96" alt="Ingenic logo">

  <h1>IMDE</h1>

  <p><strong>A VS Code development environment extension for Ingenic MCU SDK projects</strong></p>

  <p>
    <a href="README.md">简体中文</a> | English
  </p>

  <p>
    <a href="https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/actions/workflows/ci.yml"><img src="https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
    <a href="https://code.visualstudio.com/"><img src="https://img.shields.io/badge/VS%20Code-%3E%3D1.85-007ACC?logo=visualstudiocode&logoColor=white" alt="VS Code 1.85+"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-ISC-0B6BCB" alt="ISC License"></a>
  </p>

  <p>
    <a href="https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/releases/latest">Latest release</a>
    &nbsp;|&nbsp;
    <a href="#quick-start">Quick start</a>
    &nbsp;|&nbsp;
    <a href="docs/development.md">Development guide</a>
    &nbsp;|&nbsp;
    <a href="docs/architecture.md">Architecture</a>
  </p>
</div>

---

IMDE integrates the SDK's `tools/imde/imde.py` command-line interface into
VS Code. For Ingenic MCU SDK workspaces containing `imde.json`, it brings
environment checks, configuration, firmware builds, Pinmux, graphical Kconfig
configuration, artifact browsing, and memory-map analysis into one workspace.

The extension follows the active VS Code language. It currently supports
Simplified Chinese, Traditional Chinese, English, German, Spanish, French,
Japanese, Korean, Swedish, and Turkish.

## Why IMDE

| Development area | What IMDE provides |
| --- | --- |
| Environment setup | `IMDE: Run Environment Check` checks Python, CMake, Ninja, and toolchain status. |
| Build configuration | Select a configuration, then configure the build, compile firmware, clean, or full-clean. |
| Visual configuration | Edit Kconfig through Graphical Configuration while preserving dependency and visibility rules. |
| Board development | Discover chips and BSPs, configure Pinmux, and generate board source files. |
| Result analysis | Browse build artifacts and inspect ROM, RAM, modules, and source links in Memory Map. |
| Code completion | Update C/C++ IntelliSense from `compile_commands.json`. |
| Localization | Manifest, commands, prompts, views, and the getting-started walkthrough follow the VS Code language. |

## Quick Start

### 1. Install the extension

1. Open the [latest release](https://github.com/ingenic-official/MCU-IMDE-Tools-for-vscode/releases/latest).
2. Download `imde-<version>.vsix`.
3. Run `Extensions: Install from VSIX...` from the VS Code Command Palette.
4. Select the VSIX and reload VS Code.

### 2. Open an SDK project

Open the SDK project folder containing `imde.json`. You can also open a parent
folder: IMDE discovers the project by markers such as `imde.json` or
`tools/imde/imde.py` in the workspace folder, its ancestors, and up to three
levels of child directories. The folder does not need to be named `proj`. Set
`imde.projectDir` when you want to specify the project explicitly.

Then run:

```text
IMDE: Run Environment Check
```

When the environment check succeeds, start with:

```text
IMDE: Select Configuration
IMDE: Configure Build
IMDE: Compile Firmware
```

## Workflow

```mermaid
flowchart LR
    A["SDK workspace imde.json"] --> B["IMDE VS Code extension"]
    B --> C["Environment check"]
    B --> D["Select Configuration / Configure Build / Compile Firmware"]
    B --> E["Graphical Configuration / Pinmux"]
    D --> F["Build artifacts"]
    F --> G["Artifacts / Memory Map"]
    D --> H["compile_commands.json"]
    H --> I["IntelliSense"]
```

## Common Commands

| Command | Purpose |
| --- | --- |
| `IMDE: Run Environment Check` | Check the SDK project and host development environment. |
| `IMDE: Select Configuration` | Select and write the project configuration. |
| `IMDE: Configure Build` | Create or update the build directory. |
| `IMDE: Compile Firmware` | Build the current SDK project. |
| `IMDE: Full Clean` | Remove build outputs and generated configuration outputs. |
| `IMDE: Graphical Configuration` | Open the Kconfig graphical configuration interface. |
| `IMDE: Pinmux` | Open the chip and BSP Pinmux configuration tool. |
| `IMDE: View Memory Map` | Open an interactive Memory Map for a build artifact. |
| `IMDE: Configure IntelliSense` | Generate C/C++ IntelliSense settings from the compilation database. |
| `IMDE: Open Getting Started` | Reopen the IMDE getting-started walkthrough at any time. |

<details>
<summary><strong>Common settings</strong></summary>

| Setting | Default | Description |
| --- | --- | --- |
| `imde.projectDir` | Empty | Override the SDK project path; when empty, IMDE discovers it by project markers. |
| `imde.terminalName` | `IMDE` | Name shown for the integrated terminal. |
| `imde.captureTimeoutMs` | `15000` | Timeout in milliseconds for short JSON commands used by views. |
| `imde.commandTimeoutMs` | `0` | Timeout for non-interactive commands; `0` disables the limit. |
| `imde.showOutputOnError` | `true` | Reveal the IMDE terminal when a managed command fails. |
| `imde.guiConfig.autoHeaderPath` | Empty | Optional path for a C header generated by Graphical Configuration. |
| `imde.statusBar.items` | See below | Controls which bottom status-bar buttons are shown and in what order. Values: `environment`, `configure`, `selectDefconfig`, `pinmux`, `guiConfig`, `build`, `clean`, `fullClean`, `viewMap`. |

</details>

The default status-bar order is `environment`, `selectDefconfig`, `pinmux`,
`guiConfig`, `build`, `fullClean`, `viewMap`. Changes take effect immediately
without reloading VS Code.

In the interface, `doctor` means environment check, `configure` means configure
the build, `build` means compile firmware, `full clean` means full clean,
`pinmux` means pin configuration, and `map` means memory map. Environment
check items use “Ready / Not Ready” states. These terms are localized with
their corresponding technical terms in each language rather than forced into
English.

## Development

```powershell
npm ci
npm run verify
```

`verify` runs strict type checks, localization checks, webpack builds,
automated tests, and VSIX content validation in sequence.

| Document | Contents |
| --- | --- |
| [Development guide](docs/development.md) | Debugging, builds, tests, packaging, and releases. |
| [Architecture](docs/architecture.md) | Extension host, webview, and feature-module boundaries. |
| [Release checklist](docs/releasing.md) | Version and GitHub Release steps. |
| [Changelog](CHANGELOG.md) | Version history and user-visible changes. |

## Repository Layout

```text
.
|- src/                 Extension TypeScript and webview source
|- test/                Automated tests and reusable fixtures
|- media/               Runtime icon assets for the extension
|- docs/                Development, architecture, and release documentation
|- .github/             CI and contributor-facing GitHub configuration
|- CHANGELOG.md         Version history
|- package.json         Extension manifest and npm scripts
`- webpack.config.js    Extension and webview bundling configuration
```

## Contributing and Security

Bug reports and feature requests are welcome through GitHub Issues. Read
[CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Do not report
security issues publicly; follow the private reporting process in
[SECURITY.md](SECURITY.md).

## License

This project is distributed under the [ISC License](LICENSE).

<p align="right"><a href="#imde">Back to top</a></p>
