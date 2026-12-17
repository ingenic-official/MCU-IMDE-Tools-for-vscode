# Välj konfiguration

Defconfig bestämmer chip, kortfunktioner och den inledande Kconfig-konfigurationen.

[Välj konfiguration](command:imde.selectDefconfig)

När du har valt konfiguration skriver IMDE den till `.config` i projektets rotkatalog och uppdaterar listan över senast använda konfigurationer.

Du kan också klicka direkt på **Välj konfiguration** i den nedre statusraden.

> Byte av Defconfig skapar `.config` på nytt. Om en kompilering pågår ska du vänta tills den aktuella uppgiften är klar.
