# 圖形化配置與腳位配置

[開啟圖形化配置](command:imde.guiConfig)

圖形化配置可以瀏覽 Kconfig 選單、修改選項、檢視相依關係，並將結果儲存到 `.config`。

[開啟腳位配置](command:imde.pinmux)

腳位配置會從專案中的晶片和 BSP 檔案探索可用配置，支援：

- 檢視晶片腳位與多工功能
- 配置 GPIO、上下拉、驅動能力和歸屬模組
- 檢查腳位衝突
- 產生 `board_pinmux.c` 和 `board_pins.h`

套用配置時，請勿同時在終端機執行修改 `.config` 或 BSP 的命令。
