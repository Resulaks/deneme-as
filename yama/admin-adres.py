#!/usr/bin/env python3
"""Yönetici ekranını /admin adresinden açılır hâle getirir ve sayfadaki yönetici düğmesini gizler.

Kullanım (proje klasöründe):   py yama\\admin-adres.py
Başka dosya için:              py yama\\admin-adres.py yol\\index.html

- Atomiktir: değişikliklerden biri bile eşleşmezse HİÇBİR şey yazılmaz.
- Yedek: yedek\\index.html.admin-oncesi (yoksa oluşturulur).
- İkinci kez çalıştırırsanız "zaten uygulanmış" der.
NOT: Bu yama yalnızca sayfa tarafıdır. Render'da /admin yolu için yönlendirme kuralı da gerekir (UYGULA-ADMIN.md).
"""
import sys,os,shutil,json
YOL=sys.argv[1] if len(sys.argv)>1 else os.path.join("public","index.html")
DEGISIKLIKLER=json.loads(r'''[
 [
  "firebase-config.js mutlak yoldan yüklensin (/admin/ altında da bulunsun)",
  "<script src=\"firebase-config.js\"></script>",
  "<script src=\"/firebase-config.js\"></script>"
 ],
 [
  "closeAdmin: /admin adresindeyken ana sayfaya dön",
  "function closeAdmin(){$(\"adm\").style.display=\"none\"}",
  "function closeAdmin(){$(\"adm\").style.display=\"none\";if(admPath()){try{history.pushState(null,\"\",\"/\")}catch(e){}}}"
 ],
 [
  "/admin adresi: yönetici ekranını aç, düğmeyi gizle",
  "render();upd();updateChip();\n</script>",
  "render();upd();updateChip();\n/* ===== Yönetici ekranı /admin adresinden açılır; sayfada yönetici düğmesi gösterilmez ===== */\nfunction admPath(){return /^\\/admin\\/?$/i.test(location.pathname)}\nfunction admHideBtns(){[].forEach.call(document.querySelectorAll('[onclick*=\"openAdmin(\"]'),function(b){if(!$(\"adm\").contains(b))b.style.display=\"none\"})}\nfunction admRoute(){if(admPath())openAdmin();else if($(\"adm\").style.display===\"block\")closeAdmin()}\nwindow.addEventListener(\"popstate\",admRoute);\nadmHideBtns();\nif(admPath()){\n  var rbm=document.createElement(\"meta\");rbm.name=\"robots\";rbm.content=\"noindex,nofollow\";document.head.appendChild(rbm);\n  openAdmin();\n}\n</script>"
 ]
]''')
s=open(YOL,encoding="utf-8").read()
yeni,uygulanmis,hata=s,0,[]
for ad,o,n in DEGISIKLIKLER:
    if n in yeni:
        uygulanmis+=1;continue
    c=yeni.count(o)
    if c!=1:hata.append("  - %s  (eşleşme: %d, beklenen: 1)" % (ad,c))
    else:yeni=yeni.replace(o,n)
if uygulanmis==len(DEGISIKLIKLER):
    print("Zaten uygulanmış: %d/%d değişiklik dosyada mevcut." % (uygulanmis,len(DEGISIKLIKLER)));sys.exit(0)
if hata:
    print("UYGULANAMADI, dosyaya dokunulmadı. Eşleşmeyen değişiklikler:");print("\n".join(hata))
    print("index.html bu yamanın hazırlandığı sürümden farklı olabilir.");sys.exit(1)
yedek=os.path.join("yedek","index.html.admin-oncesi")
os.makedirs("yedek",exist_ok=True)
if not os.path.exists(yedek):shutil.copyfile(YOL,yedek);print("Yedek:",yedek)
open(YOL,"w",encoding="utf-8").write(yeni)
print("Tamam: %d değişiklik uygulandı -> %s" % (len(DEGISIKLIKLER)-uygulanmis,YOL))
