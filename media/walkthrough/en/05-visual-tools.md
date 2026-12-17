# Graphical Configuration and Pinmux

[Open Graphical Configuration](command:imde.guiConfig)

Graphical Configuration lets you browse Kconfig menus, edit options, inspect dependencies, and save the result to `.config`.

[Open Pinmux](command:imde.pinmux)

Pinmux discovers available configurations from the chip and BSP files in the project and supports:

- Viewing chip pins and multiplexing functions
- Configuring GPIO, pull-ups/downs, drive capabilities, and owners
- Checking pin conflicts
- Generating `board_pinmux.c` and `board_pins.h`

When applying configurations, avoid executing commands to modify `.config` or the BSP from the terminal at the same time.
