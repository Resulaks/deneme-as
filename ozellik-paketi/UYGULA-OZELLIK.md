# Özellik paketi: ücretsiz teslimat, sepette öneri, gel-al, ileri tarihli ve toplu sipariş

Bu paket `public/index.html` dosyasına 53 küçük değişiklik ekler. Güvenlik yamasından önce ya da sonra uygulanabilir (ikisi de aynı sonucu verir).

## Uygulama (proje klasöründe, PowerShell)
```
py yama\ozellik.py
npm test
git add .
git commit -m "Gel-al, planli siparis, ucretsiz teslimat, oneriler"
git push
```
- `ozellik.py` atomiktir: biri bile eşleşmezse hiçbir şey yazmaz ve neyin eşleşmediğini söyler. Yedek: `yedek\index.html.ozellik-oncesi`.
- Zip'teki `tests\` klasörünü proje klasöründeki `tests\` içine kopyalayın (yeni `ozellik.test.js` + `harness.js`). Beklenen: `# pass 91`.
- `ozellik.diff`: yapılan tüm değişikliklerin okunabilir listesi.
- Firestore kurallarında değişiklik **gerekmez**.

## Özellikler hazır ama kapalı gelir. Açmak için: Yönetici → Dükkan sekmesi
| Bölüm | Ne yapar |
|---|---|
| **Ücretsiz teslimat** | Sepet bu tutarı geçince teslimat ücreti alınmaz. Müşteri sepette "Ücretsiz teslimata ₺X kaldı" çubuğunu görür. 0 = kapalı. Eşik, kupon/puan indirimi öncesi ara toplama bakar. Mesafe kademeli ücretle birlikte çalışır. |
| **Gel-al** | Ödeme adımında "Adrese teslim / Gel-al" seçimi çıkar. Gel-alda teslimat ücreti ve adres yoktur (yalnız ad ve telefon), isteğe bağlı % indirim ve ayrı minimum sepet uygulanır. Yönetici kartında 🏪 GEL-AL rozeti, kurye seçimi yerine "🏪 Hazır" düğmesi çıkar. |
| **İleri tarihli ve toplu sipariş** | Müşteri "Hemen / İleri tarihli" seçer, gün ve saat seçer (çalışma saatleri, adım, en erken süre ve kapanıştan önce son saat ayarlarına göre). İşletme kapalıyken de bir sonraki açılış için sipariş alınabilir. Sepette belirlediğiniz adet kadar ürün varsa "Hemen" kapanır ve daha uzun bir süre öncesinden saat seçilir. |

Ürün düzenleme ekranında iki yeni alan: **Eski fiyat** (menüde üstü çizili fiyat ve "% avantaj" rozeti, kombo/menü ürünleri için) ve **Sepette "yanına ekle" olarak öner**. Hiçbir ürün işaretli değilse içecek/yan ürün kategorilerinden otomatik öneri yapılır.

## Planlı siparişlerin yönetici tarafı
- Planlı sipariş gelince alarm çalar. **"Onayla · Yarın 12:30"** düğmesi alarmı susturur (durum "Yeni" kalır, mutfağa "hazırlan" demek anlamına gelmez) ve müşteriye onay mesajı hazırlar.
- Teslim saatine 1 saat kala alarm yeniden çalar; **"Hazırlamaya başla"** düğmesi görünür.
- Siparişte ⏰ teslim zamanı rozeti, fişte "TESLİM: …" satırı vardır.
- Gel-al siparişlerinde "Yolda" durumu müşteriye ve yöneticiye "Hazır" olarak görünür (rapor ve diğer akışlar aynı kalır).

## Bilmeniz gerekenler
- Zaman seçimi müşterinin cihaz saatine göre çalışır. Müşteriler Türkiye saat diliminde olduğu sürece sorun yoktur.
- Görünüm (CSS) gerçek bir ekranda denenmedi; yeni bileşenleri (ödeme adımındaki seçiciler, sepetteki çubuk ve öneriler, yönetici ayar kartları) telefonda bir kez gözden geçirin.
- Yeni özellikler Firebase'e gerçek bağlantıyla denenmedi; testler sahte Firestore ile yapıldı.
