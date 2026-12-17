# Configuración gráfica y multiplexación de pines

[Abrir configuración gráfica](command:imde.guiConfig)

La configuración gráfica permite navegar por el menú de Kconfig, modificar opciones, ver dependencias y guardar los resultados en `.config`.

[Abrir multiplexación de pines](command:imde.pinmux)

La multiplexación de pines descubre las configuraciones disponibles en los archivos del chip y del BSP del proyecto y permite:

- Ver los pines del chip y sus funciones de multiplexación
- Configurar GPIO, resistencias pull-up/pull-down, capacidad de excitación y propietario
- Verificar conflictos de pinos
- Generar `board_pinmux.c` y `board_pins.h`

Al aplicar configuraciones, evite ejecutar al mismo tiempo comandos en la terminal que modifiquen `.config` o el BSP.
