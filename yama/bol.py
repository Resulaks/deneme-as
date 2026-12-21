#!/usr/bin/env python3
"""public/index.html içindeki tek parça kodu (JS ve CSS) özelliklere göre ayrı dosyalara böler.

Kullanım (proje klasöründe):   py yama\\bol.py
Başka dosya için:              py yama\\bol.py yol\\index.html
Sürüm kontrolünü atlamak için: py yama\\bol.py --zorla      (önerilmez)

Ne yapar:
  * public/js/ altına 36 dosya yazar (ortak/, musteri/, admin/ + varsayilan.js, durum.js, baslat.js)
  * ana <script> bloğunu <script src="/js/...">  satırlarıyla değiştirir (aynı yerde, aynı sırayla)
  * <style> bloklarını public/css/ altına taşıyıp <link> ile bağlar (göreli url() içeriyorsa dokunmaz)
  * JS-HARITASI.md yazar (hangi kod hangi dosyada)
Güvenlik:
  * Betik, yalnızca beklenen sürümdeki index.html için çalışır (sha256 kontrolü); farklıysa dokunmaz.
  * Yedek: yedek/index.html.bolme-oncesi
  * İkinci kez çalıştırırsanız "zaten bölünmüş" der.
"""
import sys,os,re,json,hashlib,shutil
AD=os.path.dirname(os.path.abspath(__file__))
PARCA=os.path.join(AD,"parcalar")
args=[a for a in sys.argv[1:] if not a.startswith("--")]
ZORLA="--zorla" in sys.argv
YOL=args[0] if args else os.path.join("public","index.html")
PUBLIC=os.path.dirname(os.path.abspath(YOL))
KOK=os.path.dirname(PUBLIC)
def yaz(yol,metin):
    os.makedirs(os.path.dirname(yol),exist_ok=True)
    with open(yol,"w",encoding="utf-8",newline="\n") as f:f.write(metin)
s=open(YOL,encoding="utf-8").read()
if "/js/baslat.js" in s:
    print("Zaten bölünmüş: index.html /js/ dosyalarını kullanıyor.");sys.exit(0)
sira=json.load(open(os.path.join(PARCA,"SIRA.json"),encoding="utf-8"))
beklenen=open(os.path.join(PARCA,"beklenen.sha256"),encoding="utf-8").read().strip()
bloklar=re.findall(r"<script>(.*?)</script>",s,re.S)
ana=None
for b in bloklar:
    if hashlib.sha256(b.encode("utf-8")).hexdigest()==beklenen:ana=b;break
if ana is None:
    en_buyuk=max(bloklar,key=len) if bloklar else None
    print("BÖLÜNEMEDİ, dosyaya dokunulmadı.")
    print("Bu betik, şu yamaların HEPSİ uygulanmış index.html için hazırlandı: uygula, ozellik, admin-adres, harita-cerez, sokak (bu sırayla).")
    print("Dosyanızdaki satır içi betiklerin uzunlukları:",[len(b) for b in bloklar])
    if ZORLA and en_buyuk:
        print("--zorla verildi: en büyük betik bölünecek (kodunuz hazırlanan sürümden farklıysa DEĞİŞİKLİKLERİNİZ KAYBOLUR).");ana=en_buyuk
    else:
        print("Eksik yama varsa önce onları uygulayın. Hâlâ olmuyorsa index.html dosyasını bana gönderin, ona göre bölerim.");sys.exit(1)
yedek=os.path.join(KOK,"yedek","index.html.bolme-oncesi")
os.makedirs(os.path.dirname(yedek),exist_ok=True)
if not os.path.exists(yedek):shutil.copyfile(YOL,yedek);print("Yedek:",os.path.relpath(yedek))
for f in sira:
    yaz(os.path.join(PUBLIC,f.replace("/",os.sep)),open(os.path.join(PARCA,f.replace("/",os.sep)),encoding="utf-8").read())
etiketler="\n".join('<script src="/%s"></script>'%f for f in sira)
yeni=s.replace("<script>"+ana+"</script>",etiketler,1)
def css_tasi(m):
    css=m.group(1)
    if not css.strip():return m.group(0)
    if re.search(r"url\(\s*['\"]?(?!data:|https?:|//|/|#)",css):
        print("  ! Göreli url() içeren bir <style> bloğu satır içinde bırakıldı.");return m.group(0)
    css_tasi.n+=1;ad="style.css" if css_tasi.n==1 else "ek-%d.css"%(css_tasi.n-1)
    yaz(os.path.join(PUBLIC,"css",ad),css.strip("\n")+"\n")
    return '<link rel="stylesheet" href="/css/%s">'%ad
css_tasi.n=0
yeni=re.sub(r"<style>(.*?)</style>",css_tasi,yeni,flags=re.S)
with open(YOL,"w",encoding="utf-8",newline="\n") as f:f.write(yeni)
yaz(os.path.join(KOK,"JS-HARITASI.md"),open(os.path.join(PARCA,"JS-HARITASI.md"),encoding="utf-8").read())
print("Tamam: %d JS dosyası, %d CSS dosyası yazıldı; %s güncellendi."%(len(sira),css_tasi.n,os.path.relpath(YOL)))
print("Kod haritası: JS-HARITASI.md")
