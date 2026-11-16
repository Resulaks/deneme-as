#!/usr/bin/env python3
"""public/index.html dosyasına güvenlik ve hata düzeltmelerini uygular.

Kullanım (proje klasöründe):   python yama/uygula.py
Başka dosya için:              python yama/uygula.py yol/index.html

- Her değişiklik dosyada TAM 1 kez eşleşmelidir; biri bile eşleşmezse HİÇBİR şey yazılmaz.
- Çalıştırmadan önce yedek/index.html.eski dosyasına yedek alınır (varsa dokunulmaz).
- Betiği ikinci kez çalıştırırsanız "zaten uygulanmış" der.
"""
import sys,os,shutil,json
YOL=sys.argv[1] if len(sys.argv)>1 else os.path.join("public","index.html")
DEGISIKLIKLER=json.loads(r'''[
 [
  "esc'in yanına ja() ve IMGOK ekle",
  "function esc(s){return String(s==null?\"\":s).replace(/[&<>\"']/g,function(c){return {\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[c]})}",
  "function esc(s){return String(s==null?\"\":s).replace(/[&<>\"']/g,function(c){return {\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[c]})}\n/* onclick=\"fn('…')\" gibi satır içi JS bağlamı için güvenli metin: harf/rakam dışındaki her karakter \\xNN / \\uNNNN olarak kaçırılır (esc burada yetmez) */\nfunction ja(s){return String(s==null?\"\":s).replace(/[^A-Za-z0-9 _.\\-@:\\/#+,]/g,function(c){var h=c.charCodeAt(0);return h<256?\"\\\\x\"+(\"0\"+h.toString(16)).slice(-2):\"\\\\u\"+(\"0000\"+h.toString(16)).slice(-4)})}\n/* görseller yalnızca güvenli base64 veri adresi olabilir (tırnak vb. karakter içeremez) */\nvar IMGOK=/^data:image\\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+\\/=]+$/i;"
 ],
 [
  "ürün görseli",
  "if(r.img&&String(r.img).indexOf(\"data:image/\")!==0)r.img=\"\";",
  "if(r.img&&!IMGOK.test(String(r.img)))r.img=\"\";"
 ],
 [
  "tema arka plan görseli",
  "if(c.himg&&String(c.himg).indexOf(\"data:image/\")===0)hb=",
  "if(c.himg&&IMGOK.test(String(c.himg)))hb="
 ],
 [
  "reklam görseli",
  "img:(s.img&&String(s.img).indexOf(\"data:image/\")===0)?s.img:\"\",",
  "img:(s.img&&IMGOK.test(String(s.img)))?s.img:\"\","
 ],
 [
  "logo",
  "function logoOk(x){return !!x&&String(x).indexOf(\"data:image/\")===0}",
  "function logoOk(x){return !!x&&IMGOK.test(String(x))}"
 ],
 [
  "tema formu görseli",
  "if(t===\"t\")THIMG=CFG.himg||\"\";",
  "if(t===\"t\")THIMG=IMGOK.test(String(CFG.himg||\"\"))?CFG.himg:\"\";"
 ],
 [
  "kategori sekmesi",
  "})\">'+g.c+'</button>';",
  "})\">'+esc(g.c)+'</button>';"
 ],
 [
  "menü: görsel ve emoji",
  "<img src=\"'+x.img+'\" alt=\"\" loading=\"lazy\" decoding=\"async\">':x.e)",
  "<img src=\"'+esc(x.img)+'\" alt=\"\" loading=\"lazy\" decoding=\"async\">':esc(x.e))"
 ],
 [
  "ürün sayfası: başlık",
  "<h3>'+x.e+' '+x.n+' <button",
  "<h3>'+esc(x.e)+' '+esc(x.n)+' <button"
 ],
 [
  "ürün sayfası: görsel",
  "<img src=\"'+x.img+'\" alt=\"\" style=\"width:100%;max-height:200px",
  "<img src=\"'+esc(x.img)+'\" alt=\"\" style=\"width:100%;max-height:200px"
 ],
 [
  "ürün sayfası: açıklama",
  "font-size:13px\">'+x.d+'<",
  "font-size:13px\">'+esc(x.d)+'<"
 ],
 [
  "çıkarılabilir malzeme adı",
  "<span>'+m+'</span></label>'})}",
  "<span>'+esc(m)+'</span></label>'})}"
 ],
 [
  "ekstra adı",
  "<span>'+m[0]+'</span><em>",
  "<span>'+esc(m[0])+'</span><em>"
 ],
 [
  "ürün listesi: kimlik",
  "its.forEach(function(r){var id=esc(r.id);",
  "its.forEach(function(r){var id=ja(r.id);"
 ],
 [
  "ürün listesi: görsel",
  "<img src=\"'+r.img+'\" alt=\"\">':esc(r.e)",
  "<img src=\"'+esc(r.img)+'\" alt=\"\">':esc(r.e)"
 ],
 [
  "kupon: kimlik",
  "var id=esc(c.code),exp=",
  "var id=esc(c.code),jd=ja(c.code),exp="
 ],
 [
  "kupon: cpEdit",
  "onclick=\"cpEdit(\\''+id+'\\')\"",
  "onclick=\"cpEdit(\\''+jd+'\\')\""
 ],
 [
  "kupon: cpToggle",
  "\"cpToggle(\\x27\"+id+\"\\x27,this.checked)\"",
  "\"cpToggle(\\x27\"+jd+\"\\x27,this.checked)\""
 ],
 [
  "kupon: cpDel",
  "onclick=\"cpDel(\\''+id+'\\')\"",
  "onclick=\"cpDel(\\''+jd+'\\')\""
 ],
 [
  "reklam listesi: kimlik",
  "var id=esc(s.id),exp=",
  "var id=ja(s.id),exp="
 ],
 [
  "reklam listesi: görsel",
  "<img src=\"'+s.img+'\" alt=\"\" style=\"width:100%;height:100%;ob",
  "<img src=\"'+esc(s.img)+'\" alt=\"\" style=\"width:100%;height:100%;ob"
 ],
 [
  "kurye listesi: kimlik",
  "var id=esc(c.id),done=",
  "var id=ja(c.id),done="
 ],
 [
  "sadakat: loyAdj",
  "onclick=\"loyAdj(\\''+k+'\\')\"",
  "onclick=\"loyAdj(\\''+ja(d.ph)+'\\')\""
 ],
 [
  "adres bulunamayınca en uzak kademe uygulanır",
  "var km=curKm(),z=zoneFor(km),min=z?z.min:MINORDER,fee=z?z.fee:FEE;",
  "var km=curKm(),z=zoneFor(km);if(!z&&ADDR.nf&&zonesOn()){var ZL=zonesList();z=ZL[ZL.length-1]}var min=z?z.min:MINORDER,fee=z?z.fee:FEE;"
 ],
 [
  "yedek sipariş numarası: zaman damgası yerine rastgele kısım",
  "return String(o&&o.id||\"\").split(\"x\")[0].replace(/\\D/g,\"\").slice(-4)||\"----\"",
  "return (String(o&&o.id||\"\").split(\"x\")[1]||\"\").replace(/[^a-z0-9]/gi,\"\").slice(-4).toUpperCase()||\"----\""
 ],
 [
  "yerel yönetici girişi: Firebase yapılandırılmışsa kapalı",
  "  if($(\"au\").value.trim()===ADMIN_USER&&$(\"ap\").value===ADMIN_PASS){ADMIN=true;",
  "  if(window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.apiKey){$(\"ae\").textContent=\"Firebase bağlantısı kurulamadı; yerel yönetici girişi kapalı. Sayfayı yenileyin ya da bağlantınızı kontrol edin.\";return}\n  if($(\"au\").value.trim()===ADMIN_USER&&$(\"ap\").value===ADMIN_PASS){ADMIN=true;"
 ],
 [
  "ordWarn tanımı",
  "function ordHtml(){",
  "function ordWarn(o){\n  var w=[],sum=0;\n  (o.items||[]).forEach(function(x){\n    var q=+x.q||0,u=+x.u||0;sum+=q*u;\n    if(!(q>0&&q<=99))w.push(\"adet geçersiz (\"+x.q+\")\");\n    var p=PRODS.filter(function(r){return r.n===x.n})[0];\n    if(p&&u+.005<(+p.p||0))w.push(x.n+\": birim fiyat \"+tl(u)+\" (katalog \"+tl(+p.p||0)+\")\");\n  });\n  if(+o.sub>0&&Math.abs(sum-(+o.sub))>.01)w.push(\"ara toplam \"+tl(+o.sub)+\" ≠ kalemler \"+tl(r2(sum)));\n  if(+o.total<0)w.push(\"toplam eksi\");\n  return w.length?'<div class=\"cov out\">⚠️ Fiyat uyuşmazlığı olabilir: '+esc(w.join(\"; \"))+'. Onaylamadan önce kontrol edin.</div>':'';\n}\nfunction ordHtml(){"
 ],
 [
  "ordWarn gösterimi",
  "+ordBtns(o,i)+'</div>'}).join(\"\");",
  "+ordWarn(o)+ordBtns(o,i)+'</div>'}).join(\"\");"
 ]
]''')
s=open(YOL,encoding="utf-8").read()
uygulanmis=sum(1 for _,o,n in DEGISIKLIKLER if n in s)
if uygulanmis==len(DEGISIKLIKLER):
    print("Zaten uygulanmış: %d/%d değişiklik dosyada mevcut." % (uygulanmis,len(DEGISIKLIKLER)));sys.exit(0)
hata=[]
for ad,o,n in DEGISIKLIKLER:
    c=s.count(o)
    if c!=1:hata.append("  - %s  (eşleşme: %d, beklenen: 1)" % (ad,c))
    else:s=s.replace(o,n)
if hata:
    print("UYGULANAMADI, dosyaya dokunulmadı. Eşleşmeyen değişiklikler:");print("\n".join(hata))
    print("Dosya, düzeltmelerin hazırlandığı sürümden farklı olabilir.");sys.exit(1)
yedek=os.path.join("yedek","index.html.eski")
os.makedirs("yedek",exist_ok=True)
if not os.path.exists(yedek):shutil.copyfile(YOL,yedek);print("Yedek:",yedek)
open(YOL,"w",encoding="utf-8").write(s)
print("Tamam: %d değişiklik uygulandı -> %s" % (len(DEGISIKLIKLER),YOL))
