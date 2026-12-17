# Select Configuration

Defconfig decides the chip, board-level features, and initial Kconfig configuration.

[Select Configuration](command:imde.selectDefconfig)

After selection, IMDE will write the configuration to the root directory of the project as `.config` and update the recently used configurations list.

You can also click **Select Configuration** directly in the bottom status bar.

> Switching Defconfig will regenerate `.config`. If a build is in progress, please wait for the current task to complete.
