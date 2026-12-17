# 准备 IMDE 工程

IMDE 只会在包含 `imde.json` 或 `tools/imde/imde.py` 的 SDK 工程中启用。

1. 使用 VS Code 打开 SDK 工程目录，或打开包含 SDK 工程的工作区上级目录。
2. IMDE 会根据工程标识（`imde.json` 或 `tools/imde/imde.py`）自动查找 SDK 工程，支持工作区上级目录以及最多 3 级子目录。如果自动查找不明确，请设置 `imde.projectDir`。
3. 在左侧活动栏打开 **IMDE** 视图，可以看到 **环境**、**编译固件与图形化配置** 和 **构建产物** 三个视图。

工程识别成功后，状态检查与构建命令会自动定位到正确的 SDK 根目录。

> 如果 IMDE 显示 “not an IMDE project”，先确认工程中包含 `imde.json` 或 `tools/imde/imde.py`，再检查 `imde.projectDir`。
