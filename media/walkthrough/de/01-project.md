# Ein IMDE-Projekt vorbereiten

IMDE wird nur in SDK-Projekten aktiviert, die `imde.json` oder `tools/imde/imde.py` enthalten.

1. Öffnen Sie in VS Code das SDK-Projektverzeichnis oder das übergeordnete Arbeitsbereichsverzeichnis, das das SDK-Projekt enthält.
2. IMDE erkennt das SDK-Projekt anhand seiner Marker (`imde.json` oder `tools/imde/imde.py`) und durchsucht übergeordnete Verzeichnisse sowie bis zu 3 Unterverzeichnisebenen. Wenn die automatische Erkennung nicht eindeutig ist, setzen Sie `imde.projectDir`.
3. Öffnen Sie in der linken Aktivitätsleiste die Ansicht **IMDE**. Sie sehen drei Ansichten: **Umgebung**, **Firmware kompilieren und grafische Konfiguration** sowie **Build-Artefakte**.

Nach erfolgreicher Projekterkennung finden Statusprüfungen und Build-Befehle automatisch das richtige SDK-Stammverzeichnis.

> Wenn IMDE „not an IMDE project“ anzeigt, prüfen Sie zuerst, ob das Projekt `imde.json` oder `tools/imde/imde.py` enthält, und überprüfen Sie danach `imde.projectDir`.
