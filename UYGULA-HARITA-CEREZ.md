# Yedek harita, konumdan adres doldurma ve çerez onayı

## Ne yapar
1. **Harita yedeği.** Google Haritalar çalışıyorsa Google kullanılır. Çalışmıyorsa (anahtar yok, yetki/kota hatası, betik yüklenemedi ya da 8 saniyede açılmadı) müşteri aynı ekranda **OpenStreetMap** haritasını görür. Harita Google açıkken yetki hatası verirse işaretçi aynı konumda kalarak OpenStreetMap'e geçilir.
2. **Müşteri haritada konumunu görüp seçer.** İşaretçiyi sürükler ya da haritaya dokunur. "Bu konumu kullan" deyince **ilçe, mahalle, sokak ve bina no** otomatik dolar (Google yoksa OpenStreetMap adres verisiyle). Yazdığı ad ve telefon korunur. "Konumumu kullan" düğmesi de her durumda haritayı açar.
3. **Çerez onayı.** İlk girişte "Kabul et / Kabul etmiyorum" penceresi çıkar. Kabul etmeyen, ayar açıksa siteyi kullanamaz: tam ekran bir engel ekranı görür ("Kabul et ve devam et" ve "Siteden ayrıl" düğmeleriyle). Karar 1 yıl saklanır. **/admin adresinde hiç çıkmaz**, yönetici kilitlenmez.

Düzeltilen bir hata: Google betiği yüklenemediğinde konumdan adres doldurma tamamen duruyordu, OpenStreetMap yedeği hiç denenmiyordu.

## Uygulama (proje klasöründe PowerShell)
```
py yama\harita-cerez.py
npm test
git add .
git commit -m "Yedek harita ve cerez onayi"
git push
```
- Beklenen: `Tamam: 17 değişiklik uygulandı`, ardından `npm test` → `# pass 123`.
- Zip'teki `tests\` dosyalarını proje klasörünüzdeki `tests\` içine kopyalayın.
- Atomiktir: biri bile eşleşmezse hiçbir şey yazmaz. Yedek: `yedek\index.html.harita-oncesi`.
- **Sıra:** Önceki yamalar (`uygula`, `ozellik`, `admin-adres`) uygulandıysa bir şey yapmanız gerekmez. `ozellik.py` henüz uygulanmadıysa, zip'teki **güncel `yama\ozellik.py`** dosyasını kullanın (eskisiyle uyumludur, uygulanmışsa "zaten uygulanmış" der) ve istediğiniz sırada çalıştırın.

## Çerez ayarları (Yönetici → Dükkan → "Çerez onayı")
| Anahtar | Açık | Kapalı |
|---|---|---|
| Çerez onay penceresi göster | Pencere çıkar | Hiç çıkmaz |
| Kabul etmeyenlerin siteyi kullanmasını engelle | Kabul etmeyen engel ekranı görür (**istediğiniz davranış, varsayılan**) | Kabul etmeyen siteyi kullanır; yalnızca Google Haritalar kapatılır, OpenStreetMap yedeği çalışır |

## Hangi durumda ne olur
| Durum | Sonuç |
|---|---|
| Google anahtarı var ve çalışıyor | Google haritası |
| Anahtar yok / yetki-kota hatası / betik yüklenemedi / 8 sn içinde açılmadı | OpenStreetMap haritası, aynı akış |
| Google, harita açıkken yetki hatası verir | İşaretçi aynı konumda kalıp OpenStreetMap'e geçilir |
| Google ve OpenStreetMap ikisi de yüklenemez | Harita kapanır, cihaz konumuyla düz yol denenir |
| Çerezi kabul etmeyen (engel açık) | Engel ekranı |
| Çerezi kabul etmeyen (engel kapalı) | Site açık, Google kapalı |

## ⚠️ Çerez engeli hakkında uyarı
Kabul etmeyeni siteden atmak ("çerez duvarı") hukuken riskli olabilir. KVKK'nın çerez rehberi, hizmetin kullanımını kesinlikle gerekli olmayan çerezlere rıza vermeye bağlamayı serbest rıza saymayabilir; kesinlikle gerekli çerezler için ise onay gerekmez. Sitenizin sepet ve adres için kullandığı yerel depolama, müşterinin istediği bir işlev için gereklidir. Bu yüzden engeli açık tutmak gerekmeyebilir. Karar sizin, ama uygulamadan önce bir avukata danışmanızı öneririm. Tek tıkla kapatılabilir.

## Bilmeniz gerekenler
- Yedek harita **Leaflet** kütüphanesini cdnjs'ten, harita karolarını OpenStreetMap sunucusundan alır. Küçük bir işletme için uygundur; çok yoğun kullanımda OpenStreetMap kullanım politikasına bakın.
- OpenStreetMap'te Türkiye'de her binanın numarası bulunmayabilir. Bulunamazsa bina no boş kalır, müşteri elle yazar.
- Banner ve engel ekranının görünümü gerçek bir tarayıcıda denenmedi; telefonda bir kez gözden geçirin.
- Google'ın çalışması için anahtarda **Maps JavaScript API** ve **Geocoding API** etkin, faturalandırma açık olmalı. Anahtara HTTP referrer kısıtı eklemeyi unutmayın.
- Önceki konuşmadaki KVKK aydınlatma metni ve ödeme adımındaki onay kutusu hâlâ ayrıca gerekli.
