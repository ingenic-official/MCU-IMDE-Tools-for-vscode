# Préparer un projet IMDE

IMDE n’est activé que dans les projets SDK qui contiennent `imde.json` ou `tools/imde/imde.py`.

1. Ouvrez avec VS Code le répertoire du projet SDK ou le répertoire parent de l’espace de travail qui le contient.
2. IMDE détecte le projet SDK grâce à ses marqueurs (`imde.json` ou `tools/imde/imde.py`) et recherche dans les répertoires parents ainsi que jusqu’à 3 niveaux de sous-dossiers. Si la détection automatique est ambiguë, définissez `imde.projectDir`.
3. Ouvrez la vue **IMDE** dans la barre d'activité gauche. Trois vues sont disponibles : **Environnement**, **Compiler le firmware et configuration graphique** et **Artefacts de compilation**.

Une fois le projet reconnu, les vérifications d’état et les commandes de compilation localisent automatiquement la racine SDK correcte.

> Si IMDE affiche « not an IMDE project », vérifiez d’abord que le projet contient `imde.json` ou `tools/imde/imde.py`, puis contrôlez `imde.projectDir`.
