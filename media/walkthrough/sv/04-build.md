# Konfigurera bygge och kompilera firmware

[Konfigurera bygge](command:imde.configure)
[Kompilera firmware](command:imde.build)
[Full rensning och kompilera firmware](command:imde.fullCleanBuild)

- **Konfigurera bygge**: Skapar eller uppdaterar CMake-byggkonfigurationen i katalogen `build/`.
- **Kompilera firmware**: Utför en inkrementell kompilering med aktuell `.config`.
- **Full rensning och kompilera firmware**: Tar bort hela byggkatalogen och konfigurerar och kompilerar sedan på nytt.

Kompileringen visas i den integrerade `IMDE`-terminalen. Kompilatorfel visas även i panelen **Problem**.

Förloppsaviseringarna längst ned till höger kan avbrytas. Om du vill stoppa en pågående kompilering klickar du på stängningsknappen i aviseringen.
