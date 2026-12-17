# Grafik Yapılandırma ve Pin Yapılandırması

[Grafik Yapılandırmayı Aç](command:imde.guiConfig)

Grafik Yapılandırma, Kconfig menülerine göz atmanızı, seçenekleri düzenlemenizi, bağımlılıkları incelemenizi ve sonucu `.config` dosyasına kaydetmenizi sağlar.

[Pin Yapılandırmasını Aç](command:imde.pinmux)

Pin Yapılandırması, projedeki çip ve BSP dosyalarından kullanılabilir yapılandırmaları bulur ve şunları destekler:

- Çip pinlerini ve çoklama işlevlerini görüntüleme
- GPIO, pull-up/pull-down, sürücü gücü ve sahiplik bilgilerini yapılandırma
- Pin çakışmalarını denetleme
- `board_pinmux.c` ve `board_pins.h` dosyalarını oluşturma

Yapılandırmaları uygularken aynı anda terminalden `.config` veya BSP dosyalarını değiştiren komutlar çalıştırmayın.
