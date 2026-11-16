# Düzeltme paketini uygulama

Bu paket, `sıparısuygd` proje klasörünüzün **içine** açılır (yedek zaten `yedek/index.html.eski` olarak alındı).

## 1) Dosyaları yerleştirin
Zip'i proje klasörüne açın. Şu dosyalar eklenir/değişir:

| Dosya | Ne yapar |
|---|---|
| `yama/uygula.py` | `public/index.html` içindeki 28 düzeltmeyi uygular |
| `firestore.rules` | **Yeni güvenlik kuralları** (üzerine yazar; eskisi `yedek/firestore.rules.eski` olarak saklayın) |
| `tests/`, `package.json` | 53 otomatik test (`npm test`) |
| `.gitignore` | `node_modules` ve `.env` dosyalarını GitHub'a göndermez |

Önce eski kuralı yedekleyin: `firestore.rules` dosyasını `yedek/firestore.rules.eski` adıyla kopyalayın.

## 2) Yamayı uygulayın (Python 3 gerekir)
Proje klasöründe komut satırı (PowerShell) açın:

```
py yama\uygula.py
```

- Başarılıysa "28 değişiklik uygulandı" yazar.
- Eşleşmeyen bir değişiklik varsa **hiçbir şey yazmaz** ve hangisinin eşleşmediğini söyler.
- İkinci kez çalıştırırsanız "zaten uygulanmış" der.

## 3) Testleri çalıştırın (Node.js 18+)
```
npm install
npm test
```
Beklenen sonuç: `# pass 53`, `# fail 0`.

## 4) Firebase Console (kod değil, ayar — en önemli adım)
1. **Authentication → Settings → User actions** → **"Enable create (sign-up)" kutusunun işaretini kaldırın.**
2. **Authentication → Users** tablosundan yönetici hesabınızın **User UID** değerini kopyalayın.
3. `firestore.rules` içinde `adminUids()` fonksiyonunu şöyle doldurun:
   ```
   function adminUids() {
     return ['BURAYA_UID'];
   }
   ```
   (Boş bırakırsanız şifreyle giriş yapan herkes yönetici sayılır; site yine çalışır ama açık kalır.)
4. **Firestore → Rules** sekmesine dosyanın tamamını yapıştırıp **Publish** edin.
5. **Rules Playground** ile (veya test siparişi vererek) sipariş oluşturmanın çalıştığını doğrulayın. Sıra numarası kuralı bir sorun çıkarırsa sipariş yine kaydedilir, yalnızca numarasız (rastgele kodlu) olur.

## 5) Yayınlayın
```
git add .
git commit -m "Güvenlik ve hata düzeltmeleri"
git push
```

## Neler düzeltildi
- Müşteri ekranında ürün alanları (kategori, ad, açıklama, emoji, malzeme, ekstra, görsel) artık kaçışlanıyor.
- Yönetici panelinde kupon/kurye/sadakat/ürün/reklam kimlikleri `onclick` içinde artık kod çalıştıramıyor.
- Görseller yalnızca güvenli base64 (`png/jpg/webp/gif`) olabilir.
- Adres haritada bulunamazsa en uzak kademenin minimum tutarı ve ücreti uygulanıyor.
- Firebase yapılandırılmışken `admin/admin123` ile yerel giriş kapalı.
- Yedek sipariş numarası artık zaman damgasından değil rastgele koddan türetiliyor (çakışma yok).
- Yönetici sipariş listesinde fiyatı katalogdan düşük / ara toplamı kalemlerle uyuşmayan siparişler uyarı alıyor.
- Kurallar: yönetici UID listesi, `counters` kuralı, sipariş numarasının sayaca bağlanması, alan boyut sınırları.

## Hâlâ açık olanlar (kodla çözülmez / sizin kararınız)
- Fiyat ve mesafe istemcide hesaplanıyor; sunucuda doğrulama için Cloud Function gerekir (uyarı satırı bunu yönetici gözüne sokar).
- Giriş yapmadan sipariş oluşturma için hız sınırı yok; Firebase **App Check** önerilir.
- `loyalty` ve `coupons` belgeleri tek tek herkese açık okunabilir (özellik bunu gerektiriyor).
- Google Haritalar anahtarına HTTP referrer kısıtı eklemeyi unutmayın.
