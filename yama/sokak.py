#!/usr/bin/env python3
"""Sokak adı çözümleme: Google bulamazsa OpenStreetMap yol verisiyle en yakın sokak, çok kaynaklı yedek ve "yakındaki sokaklar" seçimi.

Kullanım (proje klasöründe):   py yama\\sokak.py
Başka dosya için:              py yama\\sokak.py yol\\index.html

- Atomiktir: değişikliklerden biri bile eşleşmezse HİÇBİR şey yazılmaz.
- Yedek: yedek\\index.html.sokak-oncesi (yoksa oluşturulur).
- İkinci kez çalıştırırsanız "zaten uygulanmış" der.
"""
import sys,os,shutil,json
YOL=sys.argv[1] if len(sys.argv)>1 else os.path.join("public","index.html")
DEGISIKLIKLER=json.loads(r'''[
 [
  "Google sokak adı: anlamsız yol adları (Adsız Yol, D010…) atlanır",
  "o.sok=gcomp(rs,[\"route\"]);",
  "o.sok=groute(rs);"
 ],
 [
  "revGeo: sokak bulunamazsa çözümleyiciyi çalıştır",
  "if(deep&&!o.no){var e=await estBina(+lat,+lng,o.sok,seed);",
  "if(deep&&(!o.sok||junkRoute(o.sok))){var sr=await streetResolve(+lat,+lng);o.sok=sr.sok;o.sokD=sr.d;o.sokList=sr.list}\n    if(deep&&!o.no){var e=await estBina(+lat,+lng,o.sok,seed);"
 ],
 [
  "reverseFill: yakın sokak listesini sakla",
  "put(\"sok\",o.sok);put(\"bina\",o.no);put(\"apt\",o.apt);\n  fillAddr(pf);covUI();",
  "put(\"sok\",o.sok);put(\"bina\",o.no);put(\"apt\",o.apt);\n  SKC={lat:+ADDR.lat,lng:+ADDR.lng,list:o.sokList||[]};\n  fillAddr(pf);covUI();"
 ],
 [
  "reverseFill: sokak bulunamadı / uzak uyarısı",
  "  var e=$(pf+\"pin\");if(e)e.innerHTML+='<br><small style=\"color:var(--mu)\">'+(keep?",
  "  if(!ADDR.sok)nt+=' <b>Sokak adı bulunamadı</b>: yakındaki sokaklardan seçin ya da elle yazın.';else if(o.sokD>45)nt+=' Sokak adı, işaretlediğiniz yere en yakın kayıtlı sokaktır (~'+Math.round(o.sokD)+' m); lütfen kontrol edin.';\n  var e=$(pf+\"pin\");if(e)e.innerHTML+='<br><small style=\"color:var(--mu)\">'+(keep?"
 ],
 [
  "adres formu: yakın sokaklar alanı",
  "I(\"mah\",\"Mahalle\")+I(\"sok\",\"Sokak / Cadde\")+",
  "I(\"mah\",\"Mahalle\")+I(\"sok\",\"Sokak / Cadde\")+skBox(p)+"
 ],
 [
  "fillAddr: sokak düğmelerini yenile",
  "function fillAddr(p){AF.forEach(function(k){var e=$(p+k);if(e)e.value=ADDR[k]||\"\"})}",
  "function fillAddr(p){AF.forEach(function(k){var e=$(p+k);if(e)e.value=ADDR[k]||\"\"});skRender(p)}"
 ],
 [
  "sokak çözümleyici",
  "async function revGeo(",
  "/* ===== SOKAK ÇÖZÜMLEYİCİ: Google bulamazsa OpenStreetMap yol verisiyle en yakın adlandırılmış sokak ===== */\nvar SKC=null;\nvar SKMIN={residential:1,living_street:1,pedestrian:1,service:1,unclassified:1,footway:1,path:1,track:1,tertiary:1};\nvar SKBAD=/^(motorway|trunk|motorway_link|trunk_link|bus_guideway|raceway|proposed|construction|elevator|corridor|steps|platform)$/;\nfunction junkRoute(n){\n  n=String(n==null?\"\":n).trim();if(!n)return true;\n  return /^(unnamed|adsız|isimsiz|bilinmeyen|nameless)/i.test(n)||/^[A-Za-z]{0,2}[\\s\\-]?\\d{1,4}([\\-\\/]\\d+)?$/.test(n)||/^(yol|road|sokak|cadde|street)$/i.test(n);\n}\nfunction groute(rs){\n  var first=\"\";\n  for(var i=0;i<(rs||[]).length;i++){\n    var cs=rs[i].address_components||[];\n    for(var k=0;k<cs.length;k++){if((cs[k].types||[]).indexOf(\"route\")>=0){var n=cs[k].long_name;if(!junkRoute(n))return n;if(!first)first=n}}\n  }\n  return junkRoute(first)?\"\":first;\n}\nfunction segDist(lat,lng,a,b){\n  var kx=Math.cos(lat*Math.PI/180)*111320,ky=111320,px=(lng-a.lon)*kx,py=(lat-a.lat)*ky,bx=(b.lon-a.lon)*kx,by=(b.lat-a.lat)*ky,l2=bx*bx+by*by;\n  var t=l2?Math.max(0,Math.min(1,(px*bx+py*by)/l2)):0,dx=px-t*bx,dy=py-t*by;\n  return Math.sqrt(dx*dx+dy*dy);\n}\nfunction wayDist(lat,lng,g){\n  if(!g||!g.length)return 1e9;\n  if(g.length===1)return mDist(lat,lng,g[0].lat,g[0].lon);\n  var d=1e9;for(var i=0;i<g.length-1;i++)d=Math.min(d,segDist(lat,lng,g[i],g[i+1]));return d;\n}\nasync function ovpQuery(q){\n  var urls=[\"https://overpass-api.de/api/interpreter\",\"https://overpass.kumi.systems/api/interpreter\"];\n  for(var i=0;i<urls.length;i++){\n    var ctl=typeof AbortController!==\"undefined\"?new AbortController():null,tm=setTimeout(function(){if(ctl)ctl.abort()},9000);\n    try{\n      var r=await fetch(urls[i],{method:\"POST\",headers:{\"Content-Type\":\"application/x-www-form-urlencoded\"},body:\"data=\"+encodeURIComponent(q),signal:ctl?ctl.signal:undefined});\n      if(r.ok===false)throw 0;\n      var j=await r.json();if(j&&j.elements)return j.elements;\n    }catch(e){}finally{clearTimeout(tm)}\n  }\n  return null;\n}\nfunction skRank(c){return c.d-((!c.hw||SKMIN[c.hw])?15:0)}\nasync function streetResolve(lat,lng){\n  var C=[],add=function(n,d,src,hw){n=String(n==null?\"\":n).trim();if(!n||junkRoute(n)||!isFinite(d))return;C.push({n:n,d:d,src:src,hw:hw||\"\"})};\n  /* 1) Overpass: 150 m içindeki adlandırılmış yollar (geometriyle gerçek uzaklık) + çevredeki binaların addr:street kaydı */\n  var q='[out:json][timeout:8];(way(around:150,'+lat+','+lng+')[\"highway\"][\"name\"];node(around:45,'+lat+','+lng+')[\"addr:street\"];way(around:45,'+lat+','+lng+')[\"addr:street\"];);out tags geom 80;';\n  var el=await ovpQuery(q);\n  (el||[]).forEach(function(e){\n    var t=e.tags||{};\n    if(e.type===\"way\"&&t.highway&&t.name&&!SKBAD.test(t.highway))add(t.name,wayDist(lat,lng,e.geometry),\"yol\",t.highway);\n    if(t[\"addr:street\"])add(t[\"addr:street\"],Math.max(0,(e.type===\"node\"?mDist(lat,lng,e.lat,e.lon):wayDist(lat,lng,e.geometry))-8),\"bina\",\"\");\n  });\n  /* 2) Nominatim sokak düzeyi (zoom 17, sonra 16) */\n  for(var z=17;z>=16&&!C.length;z--){\n    try{\n      var r=await fetch(\"https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=\"+z+\"&addressdetails=1&accept-language=tr&lat=\"+lat+\"&lon=\"+lng);\n      var j=await r.json(),a=j&&j.address;\n      if(a)add(a.road||a.pedestrian||a.footway||a.path||(j.category===\"highway\"?j.name:\"\"),30,\"nominatim\",\"\");\n    }catch(e){}\n  }\n  /* 3) Photon (OpenStreetMap tabanlı, başka bir sunucu) */\n  if(!C.length){\n    try{\n      var r2=await fetch(\"https://photon.komoot.io/reverse?lon=\"+lng+\"&lat=\"+lat+\"&limit=5&radius=0.2\");\n      var j2=await r2.json();\n      (j2.features||[]).forEach(function(f){var p=f.properties||{};add(p.street||(p.osm_key===\"highway\"?p.name:\"\"),40,\"photon\",\"\")});\n    }catch(e){}\n  }\n  var by={};\n  C.forEach(function(c){var k=normRoute(c.n)||c.n.toLowerCase();if(!by[k]||skRank(c)<skRank(by[k]))by[k]=c});\n  var list=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return skRank(a)-skRank(b)}).slice(0,6);\n  var best=list[0];\n  return{sok:(best&&best.d<=120)?best.n:\"\",d:best?best.d:null,list:list};\n}\nfunction skBox(p){return '<div class=\"skl\" id=\"'+p+'sk\"></div><button class=\"sm\" type=\"button\" style=\"margin:2px 0 6px\" onclick=\"skShow(\\''+p+'\\')\">🔎 Yakındaki sokakları göster</button>'}\nfunction skRender(p){\n  var e=$(p+\"sk\");if(!e)return;\n  var ok=SKC&&ADDR.lat!=null&&Math.abs(SKC.lat-ADDR.lat)<1e-7&&Math.abs(SKC.lng-ADDR.lng)<1e-7,l=ok?SKC.list:[];\n  e.innerHTML=l.length?'<div class=\"pk\" style=\"margin:4px 0\">'+l.slice(0,5).map(function(c){return '<button type=\"button\" class=\"pkb'+((ADDR.sok&&normRoute(ADDR.sok)===normRoute(c.n))?' on':'')+'\" data-p=\"'+p+'\" data-n=\"'+esc(c.n)+'\" onclick=\"skPick(this)\">'+esc(c.n)+(c.d!=null?' · '+Math.round(c.d)+' m':'')+'</button>'}).join(\"\")+'</div>':\"\";\n}\nfunction skPick(b){\n  var p=b.getAttribute(\"data-p\"),n=b.getAttribute(\"data-n\");\n  ADDR.sok=n;var e=$(p+\"sok\");if(e)e.value=n;skRender(p);\n}\nasync function skShow(p){\n  readAddr(p);var e=$(p+\"sk\");\n  if(ADDR.lat==null||ADDR.lng==null){if(e)e.innerHTML='<small style=\"color:var(--mu)\">Önce haritadan konumunuzu seçin (“Konumumu kullan”).</small>';return}\n  if(e)e.innerHTML='<small style=\"color:var(--mu)\">⏳ Yakındaki sokaklar aranıyor…</small>';\n  var sr=await streetResolve(+ADDR.lat,+ADDR.lng);\n  SKC={lat:+ADDR.lat,lng:+ADDR.lng,list:sr.list};\n  if(!sr.list.length){if(e)e.innerHTML='<small style=\"color:var(--mu)\">Yakında kayıtlı sokak bulunamadı; lütfen sokak adını elle yazın.</small>';return}\n  skRender(p);\n}\nasync function revGeo("
 ],
 [
  "reverseFill: hiçbir şey bulunamazsa sessiz kalma, müşteriye söyle",
  "if(!o.il&&!o.ilce&&!o.mah&&!o.sok&&!o.no)return;",
  "if(!o.il&&!o.ilce&&!o.mah&&!o.sok&&!o.no&&!(o.sokList&&o.sokList.length)){var e0=$(pf+\"pin\");if(e0)e0.innerHTML+='<br><small style=\"color:var(--mu)\">Bu konum için adres bilgisi alınamadı; alanları elle doldurabilir ya da “Yakındaki sokakları göster”e basabilirsiniz.</small>';return}"
 ]
]''')
s=open(YOL,encoding="utf-8").read()
yeni,uygulanmis,hata=s,0,[]
for ad,o,n in DEGISIKLIKLER:
    if (n and n in yeni) or (not n and o not in yeni):
        uygulanmis+=1;continue
    c=yeni.count(o)
    if c!=1:hata.append("  - %s  (eşleşme: %d, beklenen: 1)" % (ad,c))
    else:yeni=yeni.replace(o,n)
if uygulanmis==len(DEGISIKLIKLER):
    print("Zaten uygulanmış: %d/%d değişiklik dosyada mevcut." % (uygulanmis,len(DEGISIKLIKLER)));sys.exit(0)
if hata:
    print("UYGULANAMADI, dosyaya dokunulmadı. Eşleşmeyen değişiklikler:");print("\n".join(hata))
    print("index.html bu yamanın hazırlandığı sürümden farklı olabilir.");sys.exit(1)
yedek=os.path.join("yedek","index.html.sokak-oncesi")
os.makedirs("yedek",exist_ok=True)
if not os.path.exists(yedek):shutil.copyfile(YOL,yedek);print("Yedek:",yedek)
open(YOL,"w",encoding="utf-8").write(yeni)
print("Tamam: %d değişiklik uygulandı -> %s" % (len(DEGISIKLIKLER)-uygulanmis,YOL))
