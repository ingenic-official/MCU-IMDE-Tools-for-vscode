# Grafisk konfiguration och pinnmultiplexning

[Öppna grafisk konfiguration](command:imde.guiConfig)

Grafisk konfiguration gör det möjligt att bläddra i Kconfig-menyer, ändra alternativ, granska beroenden och spara resultatet till `.config`.

[Öppna pinnmultiplexning](command:imde.pinmux)

Pinnmultiplexning hittar tillgängliga konfigurationer från chip- och BSP-filerna i projektet och stöder:

- Visa chippens pinnar och multiplexfunktioner
- Konfigurera GPIO, pull-up/pull-down, drivförmåga och ägare
- Kontrollera pinkonflikter
- Generera `board_pinmux.c` och `board_pins.h`

När du tillämpar konfigurationer ska du inte samtidigt köra kommandon i terminalen som ändrar `.config` eller BSP-filerna.
