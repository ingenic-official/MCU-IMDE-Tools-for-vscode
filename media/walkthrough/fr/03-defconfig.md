# Sélectionner une configuration

La Defconfig détermine la puce, les fonctions de la carte et la configuration Kconfig initiale.

[Sélectionner une configuration](command:imde.selectDefconfig)

Une fois la sélection effectuée, IMDE écrit la configuration dans `.config` à la racine du projet et met à jour la liste des configurations récemment utilisées.

Vous pouvez aussi cliquer directement sur **Sélectionner une configuration** dans la barre d’état inférieure.

> Changer de Defconfig régénère `.config`. Si une compilation est en cours, attendez la fin de la tâche actuelle.
