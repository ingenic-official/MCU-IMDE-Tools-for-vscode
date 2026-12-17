# Configurar compilación y compilar firmware

[Configurar compilación](command:imde.configure)
[Compilar firmware](command:imde.build)
[Limpieza completa y compilar firmware](command:imde.fullCleanBuild)

- **Configurar compilación**: Crea o actualiza la configuración CMake en el directorio `build/`.
- **Compilar firmware**: Realiza una compilación incremental con el archivo `.config` actual.
- **Limpieza completa y compilar firmware**: Elimina todo el directorio de compilación y, a continuación, vuelve a configurar y compilar.

La compilación se muestra en la terminal integrada de `IMDE`. Los errores del compilador también aparecen en el panel **Problemas**.

Las notificaciones de progreso de la esquina inferior derecha permiten cancelar. Para interrumpir una compilación en curso, haga clic en el botón de cierre de la notificación.
