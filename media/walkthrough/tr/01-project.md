# IMDE Projesi Hazırlama

IMDE yalnızca `imde.json` veya `tools/imde/imde.py` içeren SDK projelerinde etkinleşir.

1. SDK proje dizinini veya SDK projesini içeren üst çalışma alanı dizinini VS Code ile açın.
2. IMDE, SDK projesini proje işaretlerine göre (`imde.json` veya `tools/imde/imde.py`) bulur; çalışma alanının üst dizinlerini ve en fazla 3 seviye alt dizini tarar. Otomatik arama net değilse `imde.projectDir` ayarını belirtin.
3. Sol etkinlik çubuğunda **IMDE** görünümünü açın. Şu üç görünümü görürsünüz: **Ortam**, **Ürün Yazılımını Derle ve Grafik Yapılandırma** ve **Derleme Çıktıları**.

Proje tanıma başarılı olduktan sonra durum denetimi ve derleme komutları doğru SDK kök dizinini otomatik olarak bulur.

> IMDE "not an IMDE project" gösteriyorsa önce projede `imde.json` veya `tools/imde/imde.py` bulunduğundan emin olun, ardından `imde.projectDir` ayarını kontrol edin.
