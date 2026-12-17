# 准备 IMDE 工程

IMDE 只會在包含 `imde.json` 或 `tools/imde/imde.py` 的 SDK 專案中啟用。

1. 使用 VS Code 開啟 SDK 專案目錄，或開啟包含 SDK 專案的工作區上層目錄。
2. IMDE 會依據工程標識（`imde.json` 或 `tools/imde/imde.py`）自動尋找 SDK 專案，支援工作區上層目錄以及最多 3 層子目錄。若自動尋找不明確，請設定 `imde.projectDir`。
3. 在左側活動列開啟 **IMDE** 檢視，可以看到 **環境**、**編譯韌體與圖形化配置** 和 **建置產物** 三個檢視。

專案識別成功後，狀態檢查與建置命令會自動定位到正確的 SDK 根目錄。

> 如果 IMDE 顯示「not an IMDE project」，請先確認專案中包含 `imde.json` 或 `tools/imde/imde.py`，再檢查 `imde.projectDir`。
