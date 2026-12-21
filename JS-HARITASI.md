# JS dosya haritası

Sayfanın kodu `public/js/` altında özelliklerine göre ayrılmıştır. Hepsi sıradan (klasik) betik dosyalarıdır; sırayla yüklenir. İşlev dosyaları önce, ardından sıralı çalışan üç dosya gelir.

## Ortak (müşteri ve yönetici)

| Dosya | Ne içerir | İşlev sayısı |
|---|---|---|
| `js/ortak/yardimci.js` | Genel yardımcılar (kısayollar, biçimlendirme, kaçışlama, bildirim kutusu) | 10 |
| `js/ortak/saatler.js` | Çalışma saatleri, açık/kapalı durumu ve kapalı uyarıları | 16 |
| `js/ortak/tema.js` | Açık/koyu mod ve tema renkleri (müşteri tarafı) | 6 |
| `js/ortak/cerez.js` | Çerez onay penceresi ve engel ekranı | 9 |
| `js/ortak/ses-alarm.js` | Yeni sipariş sesli alarmı | 5 |
| `js/ortak/dukkan-ayar.js` | Dükkan ayarlarını uygulama, kaydetme ve Firebase başlatma | 8 |
| `js/ortak/fiyat.js` | Fiyatlandırma: mesafe kademeleri, minimum sepet, teslimat ücreti, toplam | 9 |

## Müşteri tarafı

| Dosya | Ne içerir | İşlev sayısı |
|---|---|---|
| `js/musteri/menu.js` | Ürün menüsü, kategori sekmeleri, ürün sayfası (seçenekler, ekstralar), ürün verisi ve önbellek | 24 |
| `js/musteri/sepet.js` | Sepet: satırlar, adetler, adımlar, özet, ücretsiz teslimat çubuğu ve öneriler | 22 |
| `js/musteri/siparis.js` | Sipariş numarası, gönderme ve kaydetme | 7 |
| `js/musteri/teslimat-secenekleri.js` | Adrese teslim / gel-al seçimi ve ileri tarihli, toplu sipariş | 12 |
| `js/musteri/adres.js` | Adres formu, kayıtlı adresler, konum doğrulama ve yakın sokak seçimi | 33 |
| `js/musteri/mesafe.js` | Dükkana uzaklık ve kapsama alanı | 11 |
| `js/musteri/harita-google.js` | Google Haritalar: yükleme, adres arama, ters geocode | 6 |
| `js/musteri/harita.js` | Harita penceresi (Google ve yedek OpenStreetMap), konum seçme | 16 |
| `js/musteri/adres-cozumleme.js` | Konumdan adres çıkarma: mahalle, sokak (çok kaynaklı) ve bina numarası | 12 |
| `js/musteri/takip.js` | Müşterinin sipariş takibi, geçmiş siparişler ve tekrar sipariş | 17 |
| `js/musteri/dukkan-bilgi.js` | Dükkan bilgileri penceresi (adres, saatler, sosyal medya) | 5 |
| `js/musteri/kupon.js` | İndirim kodları (müşteri tarafı) | 12 |
| `js/musteri/sadakat.js` | Sadakat puanları (müşteri tarafı) | 19 |
| `js/musteri/reklam.js` | Ana sayfa reklam/kampanya bandı | 8 |

## Yönetici paneli

| Dosya | Ne içerir | İşlev sayısı |
|---|---|---|
| `js/admin/panel.js` | Yönetici paneli iskeleti: giriş, çıkış, sekmeler, /admin adresi, sipariş açma/kapama çubuğu | 15 |
| `js/admin/siparisler.js` | Yönetici sipariş listesi, durum değiştirme, iptal, fiyat uyarısı | 15 |
| `js/admin/urunler.js` | Yönetici ürün yönetimi: liste, kategori, sıralama, ürün formu, seçenek grupları, görsel | 40 |
| `js/admin/ayarlar.js` | Yönetici dükkan ayarları formu (bilgiler, saatler, teslimat, gel-al, planlı sipariş, çerez) | 17 |
| `js/admin/tema.js` | Yönetici tema ve görünüm ayarları | 8 |
| `js/admin/kupon.js` | Yönetici indirim kodu yönetimi | 9 |
| `js/admin/sadakat.js` | Yönetici sadakat puanı yönetimi | 3 |
| `js/admin/reklam.js` | Yönetici reklam/kampanya yönetimi | 14 |
| `js/admin/rapor.js` | Yönetici raporları ve CSV çıktısı | 12 |
| `js/admin/bildirim.js` | Müşteriye durum bildirimi (WhatsApp mesajları) | 7 |
| `js/admin/yazdir.js` | Fiş yazdırma | 8 |
| `js/admin/kurye.js` | Kurye yönetimi ve sipariş atama | 12 |

## Sıralı çalışan dosyalar (sırası değişmemeli)

| Dosya | Ne içerir |
|---|---|
| `js/varsayilan.js` | Varsayılan ayarlar ve varsayılan menü verisi (WhatsApp numarası, dükkan bilgileri, örnek ürünler) |
| `js/durum.js` | Genel durum değişkenleri (sepet, adres, siparişler, kuponlar …) ve yerel depodan okunan başlangıç değerleri |
| `js/baslat.js` | Başlangıç: verileri yükler, Firebase'i başlatır, ekranı çizer, zamanlayıcıları kurar (en son yüklenir) |

## Kurallar

- Yeni bir **işlev** eklerken ilgili özelliğin dosyasına yazın. İşlevler hangi dosyada olursa olsun birbirini çağırabilir (hepsi aynı sayfada, genel kapsamda).
- Sayfa açılırken **çalışan** satırlar (değişken tanımları, başlangıç çağrıları) yalnızca `varsayilan.js`, `durum.js` ve `baslat.js` içindedir. İşlev dosyalarına çalışan satır eklemeyin.
- Yeni dosya eklerseniz `index.html` içindeki `<script>` listesine, `varsayilan.js` satırından **önce** ekleyin.
- Aynı adlı iki işlev tanımlamayın; sonuncusu öncekini sessizce ezer.
