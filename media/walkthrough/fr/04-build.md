# Configurer la compilation et compiler le firmware

[Configurer la compilation](command:imde.configure)
[Compiler le firmware](command:imde.build)
[Nettoyage complet et compiler le firmware](command:imde.fullCleanBuild)

- **Configurer la compilation** : crée ou met à jour la configuration CMake de compilation dans le répertoire `build/`.
- **Compiler le firmware** : effectue une compilation incrémentielle avec le fichier `.config` actuel.
- **Nettoyage complet et compiler le firmware** : supprime tout le répertoire de compilation, puis reconfigure et recompile.

La compilation s’affiche dans le terminal intégré `IMDE`. Les erreurs du compilateur apparaissent également dans le panneau **Problèmes**.

Les notifications de progression en bas à droite peuvent être annulées. Pour interrompre une compilation en cours, cliquez sur le bouton de fermeture de la notification.
