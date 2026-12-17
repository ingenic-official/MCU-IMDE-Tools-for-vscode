# Preparing the IMDE Project

IMDE will only enable in SDK projects that contain `imde.json` or `tools/imde/imde.py`.

1. Open the SDK project directory with VS Code, or open a parent workspace directory that contains the SDK project.
2. IMDE discovers the SDK project by its markers (`imde.json` or `tools/imde/imde.py`) and searches both parent directories and up to 3 levels of child directories. If automatic discovery is ambiguous, set `imde.projectDir`.
3. Open the **IMDE** view in the left activity bar. You will see three views: **Environment**, **Compile Firmware & Graphical Config**, and **Build Artifacts**.

After the project is recognized, status checks and build commands will automatically locate the correct SDK root directory.

> If IMDE displays "not an IMDE project," first ensure the project contains `imde.json` or `tools/imde/imde.py`, and then check `imde.projectDir`.
