# Seleccionar configuración

Defconfig determina el chip, las funciones de la placa y la configuración inicial de Kconfig.

[Seleccionar configuración](command:imde.selectDefconfig)

Una vez seleccionada, IMDE escribirá la configuración en el archivo `.config` de la raíz del proyecto y actualizará la lista de configuraciones usadas recientemente.

También puede seleccionarla directamente haciendo clic en **Seleccionar configuración** en la barra de estado inferior.

> Cambiar la Defconfig regenerará `.config`. Si hay una compilación en curso, espere a que finalice la tarea actual.
