# Preparar el proyecto IMDE

IMDE solo se habilitará en los proyectos SDK que contengan `imde.json` o `tools/imde/imde.py`.

1. Abra con VS Code el directorio del proyecto SDK o el directorio superior del espacio de trabajo que lo contiene.
2. IMDE descubre el proyecto SDK mediante sus marcadores (`imde.json` o `tools/imde/imde.py`), buscando en los directorios superiores y hasta 3 niveles de subdirectorios. Si la detección automática es ambigua, establezca `imde.projectDir`.
3. Abra la vista **IMDE** en la barra de actividades izquierda. Verá tres vistas: **Entorno**, **Compilar firmware y configuración gráfica** y **Artefactos de compilación**.

Una vez reconocido el proyecto, las comprobaciones de estado y los comandos de compilación localizarán automáticamente la raíz SDK correcta.

> Si IMDE muestra "not an IMDE project", confirme primero que el proyecto contiene `imde.json` o `tools/imde/imde.py` y luego revise `imde.projectDir`.
