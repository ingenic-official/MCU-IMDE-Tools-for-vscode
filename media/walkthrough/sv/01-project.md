# Förbereda ett IMDE-projekt

IMDE aktiveras endast i SDK-projekt som innehåller `imde.json` eller `tools/imde/imde.py`.

1. Öppna SDK-projektets katalog eller den överordnade arbetsytans katalog som innehåller SDK-projektet i VS Code.
2. IMDE identifierar SDK-projektet via dess markörer (`imde.json` eller `tools/imde/imde.py`) och söker i överordnade kataloger samt upp till 3 nivåer av undermappar. Om den automatiska identifieringen är tvetydig ska du ange `imde.projectDir`.
3. Öppna vyn **IMDE** i vänstra aktivitetsfältet. Du ser tre vyer: **Miljö**, **Kompilera firmware och grafisk konfiguration** samt **Byggartefakter**.

När projektet har identifierats hittar statuskontroller och byggkommandon automatiskt rätt SDK-rotkatalog.

> Om IMDE visar ”not an IMDE project” ska du först kontrollera att projektet innehåller `imde.json` eller `tools/imde/imde.py` och därefter kontrollera `imde.projectDir`.
