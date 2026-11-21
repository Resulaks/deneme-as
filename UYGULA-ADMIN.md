# Yönetici ekranı /admin adresinden açılsın

Sonuç: `https://siteniz.com/admin` yönetici giriş ekranını açar. Müşterinin gördüğü sayfada "Yönetici girişi" düğmesi artık görünmez.

İki parça gerekir: (1) sayfa kodu (yama betiği), (2) Render'da `/admin` yolunun `index.html`'e yönlendirilmesi. İkincisi yapılmazsa `/admin` adresi "Not Found" verir.

## 1) Sayfa kodu
Proje klasöründe PowerShell:
```
py yama\admin-adres.py
npm test
```
- `Tamam: 3 değişiklik uygulandı` yazmalı. Yedek: `yedek\index.html.admin-oncesi`.
- `npm test` için zip'teki `tests\` klasörünü proje klasörünüzdeki `tests\` içine kopyalayın (`harness.js` üzerine yazılabilir). Beklenen: tüm testler geçer.
- Diğer yamalarla (`uygula.py`, `ozellik.py`) hangi sırayla uygulandığı fark etmez.

Yamanın yaptıkları:
- `/admin` (ve `/admin/`, büyük harf fark etmez) adresinde sayfa açılınca yönetici ekranı kendiliğinden açılır.
- Sayfadaki yönetici düğmesi gizlenir.
- Yönetici ekranında "Siteye dön" adresi `/` yapar; tarayıcının geri/ileri tuşları ekranla uyumlu çalışır.
- `/admin` sayfasına arama motorları için `noindex` eklenir.
- `firebase-config.js` mutlak yoldan (`/firebase-config.js`) yüklenir; böylece `/admin/` altında da bulunur.

## 2) Render'da yönlendirme (hangisi sizin kurulumunuzsa onu yapın)

### A) Siteyi Render panelinden elle kurduysanız (çoğunlukla bu)
Render → servisiniz → **Settings** → **Redirects/Rewrites** → **Add Rule** (iki kural):

| Source | Destination | Action |
|---|---|---|
| `/admin` | `/index.html` | **Rewrite** |
| `/admin/` | `/index.html` | **Rewrite** |

### B) Siteyi `render.yaml` (Blueprint) ile kurduysanız
Servis bloğuna (`headers:` ile aynı girinti seviyesine) şunu ekleyin:
```yaml
    routes:
      - type: rewrite
        source: /admin
        destination: /index.html
      - type: rewrite
        source: /admin/
        destination: /index.html
```
Sonra `git push`. Blueprint ile kurulmadıysa bu dosya etkisizdir, A yolunu kullanın.

## 3) Yayınlayın ve deneyin
```
git add .
git commit -m "Yonetici ekrani /admin adresinden acilsin"
git push
```
Deploy bitince:
1. `https://siteniz.com/admin` → giriş ekranı gelmeli.
2. Giriş yapın, "Siteye dön" → ana sayfaya (`/`) gitmeli.
3. Ana sayfada yönetici düğmesi görünmemeli. (Ctrl+F5 ile yenileyin.)

## Bilmeniz gerekenler
- **Düğmeyi gizlemek güvenlik değildir.** `/admin` tahmin edilebilir bir adres. Asıl koruma Firebase girişi ve kurallardır: hesap açmayı kapatın, kurallardaki `adminUids()` listesine UID'nizi yazın, güçlü şifre kullanın. Daha az tahmin edilebilir bir adres isterseniz (örn. `/yonetim-x7k`), `admPath()` içindeki `admin` kelimesini ve Render kurallarını değiştirmemi söyleyin.
- Artık yönetici ekranına ulaşmanın tek yolu bu adres. Tarayıcınıza ve telefonunuzun ana ekranına yer imi olarak ekleyin.
- Önceki "Yönetici girişi" düğmesine basan alışkanlığınız varsa onu kullanamazsınız; bu istenen davranış.
- Eski düzenle ilgili bir sorun yaşarsanız `yedek\index.html.admin-oncesi` dosyasını `public\index.html` üzerine kopyalayarak geri dönebilirsiniz.
