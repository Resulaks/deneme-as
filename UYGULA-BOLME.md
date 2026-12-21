# Kodu dosyalara bölme

`public/index.html` içindeki tek parça JavaScript (2200+ satır) ve CSS, özelliğine göre ayrı dosyalara bölünür. Kodda **hiçbir satır değişmez**, yalnızca yeri değişir.

## Sonuç
```
public/
  index.html              (yalnızca sayfa iskeleti + <script>/<link> satırları)
  css/style.css, ek-1.css (CSS)
  js/ortak/               yardımcılar, çalışma saatleri, fiyat, tema, çerez, ses, ayar uygulama (7 dosya)
  js/musteri/             menü, sepet, sipariş, adres, harita, takip, kupon, sadakat, reklam … (14 dosya)
  js/admin/               panel, siparişler, ürünler, ayarlar, kupon, sadakat, reklam, rapor, kurye … (12 dosya)
  js/varsayilan.js        varsayılan ayarlar ve varsayılan menü verisi
  js/durum.js             genel değişkenler
  js/baslat.js            başlangıç (en son yüklenir)
JS-HARITASI.md            hangi kod hangi dosyada
```
Örnek: ürün menüsü ve ürün sayfası `js/musteri/menu.js`, yönetici ürün yönetimi `js/admin/urunler.js`, dükkan ayar formu `js/admin/ayarlar.js`.

## Önce
Bekleyen yamaları uygulayın. Bölme betiği yalnızca şu yamaların **hepsi uygulanmış** `index.html` için çalışır: `uygula`, `ozellik`, `admin-adres`, `harita-cerez`, `sokak` (bu sırayla). Dosya farklıysa hiçbir şey yazmaz ve nedenini söyler.

## Uygulama (proje klasöründe PowerShell)
```
py yama\bol.py
npm test
git add .
git commit -m "Kodu dosyalara bol"
git push
```
- `Tamam: 36 JS dosyası, N CSS dosyası yazıldı` yazmalı. `npm test` → `# pass 151`.
- Zip'ten `yama\bol.py` ve `yama\parcalar\` klasörünü proje klasörünüzdeki `yama\` içine, `tests\` içindekileri `tests\` içine, `JS-HARITASI.md` dosyasını proje klasörüne kopyalayın.
- Yedek: `yedek\index.html.bolme-oncesi`. Geri dönmek için bu dosyayı `public\index.html` üzerine kopyalayıp `public\js` ve `public\css` klasörlerini silin.
- Render'da deploy bittikten sonra siteyi **Ctrl+F5** ile yenileyin (tarayıcı eski JS dosyalarını tutabilir).

## Önemli
- **Bundan sonra yazacağım yamalar ayrı dosyaları hedefler.** Eski yama betikleri (`uygula.py`, `ozellik.py` …) artık eşleşmez; zaten uygulandıkları için gerek de yok. Bekleyen bir yamanız varsa bölmeden önce uygulayın.
- İşlevler hangi dosyada olursa olsun birbirini çağırabilir (hepsi aynı sayfada, genel kapsamda). Yeni bir işlevi ilgili özelliğin dosyasına yazın.
- **Yükleme sırası önemlidir.** `index.html` içindeki `<script>` sırasını değiştirmeyin; `varsayilan.js`, `durum.js`, `baslat.js` her zaman en sonda, bu sırayla kalmalı. Ayrıntı `JS-HARITASI.md` içinde.
- Sayfa artık yaklaşık 36 küçük JS dosyası yükler (aynı sunucudan, paralel indirilir). Yavaşlık görürseniz dosyaları bir araçla tek pakete birleştirebiliriz.
- HTML iskeleti `index.html` içinde kalır; derleme adımı olmadan HTML parçalara bölünemez.
- Müşteri tarafı da yönetici kodunu indirir. İstenirse yönetici kodu yalnızca `/admin` adresinde yüklenecek şekilde ayrıca ayrılabilir.

## Nasıl doğruladım
- 427 işlev ve 91 çalışan ifade, belirteç (token) düzeyinde orijinalle karşılaştırıldı: hiçbiri kaybolmadı, değişmedi, çift yazılmadı; çalışan ifadelerin sırası aynı.
- Aynı 151 test hem tek dosyalı hem bölünmüş sürümde geçiyor.
- İki sürümde sayfanın genel adları ve işlevlerin gövdeleri birebir aynı.
- Bir JS dosyasını silince testlerin patladığı doğrulandı (testler gerçekten bölünmüş dosyaları kullanıyor).

## Denenmeyenler
- Gerçek bir tarayıcıda ve Render'da denenmedi; deploy sonrası siteyi, sepeti, adres/harita akışını ve `/admin` ekranını gözle kontrol edin.
- Orijinal CSS dosyanızı göremediğim için CSS bloklarını metni olduğu gibi taşıyan basit bir yöntemle ayırıyorum. Sayfanın görünümü değişmemeli; değişirse yedekten dönün ve bana yazın.
