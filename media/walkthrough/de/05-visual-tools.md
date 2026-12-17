# Grafische Konfiguration und Pin-Multiplexing

[Grafische Konfiguration öffnen](command:imde.guiConfig)

In der grafischen Konfiguration können Sie Kconfig-Menüs durchsuchen, Optionen ändern, Abhängigkeiten prüfen und das Ergebnis in `.config` speichern.

[Pin-Multiplexing öffnen](command:imde.pinmux)

Pin-Multiplexing ermittelt verfügbare Konfigurationen aus den Chip- und BSP-Dateien des Projekts und unterstützt:

- Anzeigen von Chip-Pins und Multiplexfunktionen
- Konfigurieren von GPIO, Pull-up/Pull-down, Treiberstärke und Besitzer
- Prüfen von Pin-Konflikten
- Erzeugen von `board_pinmux.c` und `board_pins.h`

Führen Sie beim Anwenden der Konfiguration nicht gleichzeitig Befehle im Terminal aus, die `.config` oder die BSP-Dateien ändern.
