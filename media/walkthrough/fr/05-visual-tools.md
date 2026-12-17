# Configuration graphique et multiplexage des broches

[Ouvrir la configuration graphique](command:imde.guiConfig)

La configuration graphique permet de parcourir les menus Kconfig, modifier les options, consulter les dépendances et enregistrer le résultat dans `.config`.

[Ouvrir le multiplexage des broches](command:imde.pinmux)

Le multiplexage des broches découvre les configurations disponibles à partir des fichiers de puce et BSP du projet et permet de :

- afficher les broches de la puce et leurs fonctions de multiplexage ;
- configurer GPIO, pull-up/pull-down, capacité de pilotage et propriétaire ;
- vérifier les conflits de broches ;
- générer `board_pinmux.c` et `board_pins.h`.

Lors de l’application des configurations, n’exécutez pas simultanément dans le terminal de commandes modifiant `.config` ou le BSP.
