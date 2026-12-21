# Sokak adı boş kalmasın: çok kaynaklı sokak çözümleme

## Sorunun sebebi (kodda bulduklarım)
1. **Google ilçe ve mahalleyi bulup sokağı bulamazsa** OpenStreetMap yedeği hiç denenmiyordu. Yedek yalnızca ilçe, mahalle ve sokağın **üçü birden** boşsa çalışıyordu.
2. Google "Adsız Yol" ya da "D010" gibi **anlamsız bir yol adı** döndürürse sokak alanına bu yazılıyordu.
3. OpenStreetMap tarafında **tek bir sorgu** vardı (bina düzeyi). Bina kaydında sokak yoksa sokak boş kalıyordu.
4. Hiçbir şey bulunamazsa **sessiz kalınıyordu**; müşteri ne yapacağını bilmiyordu.

## Yeni davranış
Sokak adı boşsa ya da anlamsızsa sırayla şunlar denenir:
1. **Google:** tüm sonuçlardaki "route" bileşenleri taranır; "Adsız Yol", "D010", "E80" gibi anlamsız olanlar atlanır.
2. **OpenStreetMap yol verisi (Overpass):** işaretlenen noktanın 150 m çevresindeki adlandırılmış yollar çekilir, noktaya **gerçek uzaklık** (yol geometrisine göre) hesaplanır. Çevredeki binaların kayıtlı sokak adı da kanıt olarak kullanılır. Birkaç metre fark varsa küçük sokak büyük caddeye tercih edilir. İlk sunucu yanıt vermezse ikinci sunucu denenir.
3. **Nominatim** sokak düzeyi (zoom 17, sonra 16).
4. **Photon** (OpenStreetMap tabanlı ayrı bir sunucu).
5. Hiçbiri bulamazsa müşteriye **açıkça söylenir** ve aşağıdaki seçenekler sunulur.

Müşteri tarafında:
- Sokak kutusunun altında **"Yakındaki sokaklar"** düğmeleri çıkar (adı ve uzaklığıyla: "Gül Sokak · 12 m"). Dokununca sokak alanı dolar.
- **"🔎 Yakındaki sokakları göster"** düğmesi her zaman vardır; müşteri istediği an listeyi getirir.
- Bulunan sokak işaretlenen yere 45 m'den uzaksa "en yakın kayıtlı sokaktır, lütfen kontrol edin" uyarısı çıkar. 120 m'den uzaksa otomatik yazılmaz, yalnızca seçenek olarak sunulur.
- Sokak bulunamazsa "Sokak adı bulunamadı: yakındaki sokaklardan seçin ya da elle yazın" mesajı çıkar. Hiç adres bilgisi alınamazsa da mesaj çıkar.
- Adres düzenleme ekranında (kayıtlı adresler) da aynı alan vardır.

## Uygulama (proje klasöründe PowerShell)
```
py yama\sokak.py
npm test
git add .
git commit -m "Sokak adi cozumleme"
git push
```
- Beklenen: `Tamam: 8 değişiklik uygulandı`, ardından `npm test` → `# pass 151`.
- Zip'teki `tests\` dosyalarını proje klasörünüzdeki `tests\` içine kopyalayın.
- Atomiktir: biri bile eşleşmezse hiçbir şey yazmaz. Yedek: `yedek\index.html.sokak-oncesi`. Önceki yamalarla sıra fark etmez.

## Bilmeniz gerekenler (dürüst sınırlar)
- **Veri olmazsa doldurulamaz.** OpenStreetMap'te Türkiye'de bazı mahallelerde, özellikle köy ve ilçelerde, sokakların adı hiç girilmemiş olabilir. O durumda hiçbir ücretsiz kaynak adı bulamaz; müşteri sokağı elle yazar. Bu paket o durumu "sessiz boşluk" olmaktan çıkarır, ama veri eksikliğini ortadan kaldırmaz.
- **Daha kaliteli harita görseli sokak adını getirmez.** Harita çizimi (karolar) ile adres verisi ayrı şeylerdir. Sokak adı, adres verisi kaynağından gelir.
- **Türkiye'de en iyi veri genellikle Google'dadır.** Google anahtarında **Geocoding API**'nin etkin ve faturalandırmanın açık olduğundan emin olun. Anahtarsız yedekler OpenStreetMap'e dayanır.
- Overpass, Nominatim ve Photon herkese açık ücretsiz sunuculardır; adil kullanım sınırları vardır. Bir müşteri konum seçtiğinde en fazla birkaç istek yapılır, küçük bir işletme için uygundur. Çok yoğun kullanımda ücretli bir adres hizmetine (örneğin Yandex ya da HERE) geçmek gerekebilir; anahtarınız olursa bunu ayrıca ekleyebilirim.
- Testler sahte ağ yanıtlarıyla yapıldı; **gerçek OpenStreetMap sunucularına bu ortamdan erişemediğim için canlı denemedim.** Yayınladıktan sonra kendi mahallenizden 5–6 gerçek adresle deneyip sonucu bana yazarsanız ayarlarım.
