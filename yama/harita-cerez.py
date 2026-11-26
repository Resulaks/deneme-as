#!/usr/bin/env python3
"""Yedek harita (Google çalışmazsa OpenStreetMap), konumdan alan doldurmanın yedeklenmesi ve çerez onayı.

Kullanım (proje klasöründe):   py yama\\harita-cerez.py
Başka dosya için:              py yama\\harita-cerez.py yol\\index.html

- Atomiktir: değişikliklerden biri bile eşleşmezse HİÇBİR şey yazılmaz.
- Yedek: yedek\\index.html.harita-oncesi (yoksa oluşturulur).
- İkinci kez çalıştırırsanız "zaten uygulanmış" der.
"""
import sys,os,shutil,json
YOL=sys.argv[1] if len(sys.argv)>1 else os.path.join("public","index.html")
DEGISIKLIKLER=json.loads(r'''[
 [
  "loadGMaps: çerez reddedildiyse Google kapalı",
  "function loadGMaps(){\n  if(window.google&&google.maps&&google.maps.Map)return Promise.resolve();",
  "function loadGMaps(){\n  if(window.__ckDecl)return Promise.reject(\"nokey\");\n  if(window.google&&google.maps&&google.maps.Map)return Promise.resolve();"
 ],
 [
  "loadGMaps: authFailure işleyicisi kaldırıldı (üst düzeye taşındı)",
  "    window.gm_authFailure=function(){GAUTH=true;var b=$(\"mapbox\");if(b)b.innerHTML=gmErr(\"auth\")};\n",
  ""
 ],
 [
  "loadGMaps: zaman aşımı",
  "s.async=true;s.onerror=function(){GP=null;rej(\"net\")};document.head.appendChild(s);",
  "s.async=true;s.onerror=function(){GP=null;rej(\"net\")};document.head.appendChild(s);\n    setTimeout(function(){if(!(window.google&&google.maps&&google.maps.Map)){GP=null;rej(\"timeout\")}},window.__gmTimeout||8000);"
 ],
 [
  "geocode: yetki/kota hatasında Google kapanır",
  "else{console.warn(\"Geocoding:\",st);ok(\"err\")}",
  "else{if(st===\"REQUEST_DENIED\"||st===\"OVER_QUERY_LIMIT\"||st===\"OVER_DAILY_LIMIT\")GAUTH=true;console.warn(\"Geocoding:\",st);ok(\"err\")}"
 ],
 [
  "gRev: yetki/kota hatasında Google kapanır",
  "function(r,st){ok(st===\"OK\"?r:null)})}catch(e){ok(null)}})}",
  "function(r,st){if(st===\"REQUEST_DENIED\"||st===\"OVER_QUERY_LIMIT\"||st===\"OVER_DAILY_LIMIT\")GAUTH=true;ok(st===\"OK\"?r:null)})}catch(e){ok(null)}})}"
 ],
 [
  "revGeo: Google yüklenemezse OpenStreetMap yedeği denensin",
  "if(GKEY&&!GAUTH){\n      await loadGMaps();\n      var rs=await gRev(+lat,+lng);",
  "if(GKEY&&!GAUTH){\n      var rs=null;try{await loadGMaps();rs=await gRev(+lat,+lng)}catch(ge){rs=null}"
 ],
 [
  "yedek harita işlevleri",
  "async function openMap(mode,p,auto,typed){",
  "/* ===== YEDEK HARİTA: Google çalışmazsa OpenStreetMap (Leaflet) ===== */\nvar LFP=null;\nfunction loadLeaflet(){\n  if(window.L&&L.map)return Promise.resolve();\n  if(LFP)return LFP;\n  LFP=new Promise(function(res,rej){\n    var l=document.createElement(\"link\");l.rel=\"stylesheet\";l.href=\"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css\";document.head.appendChild(l);\n    var s=document.createElement(\"script\");s.src=\"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js\";\n    s.onload=function(){res()};s.onerror=function(){LFP=null;rej(\"net\")};document.head.appendChild(s);\n    setTimeout(function(){if(!(window.L&&L.map)){LFP=null;rej(\"timeout\")}},window.__lfTimeout||10000);\n  });\n  return LFP;\n}\nfunction llo(la,lo){return{lat:function(){return la},lng:function(){return lo}}}\n/* Leaflet'i, haritanın geri kalan kodunun beklediği Google benzeri MAP/MK yüzeyiyle sarar */\nfunction leafBuild(mode,c,z,sl){\n  var box=$(\"mapbox\");box.innerHTML=\"\";\n  var raw=L.map(box,{zoomControl:true}).setView([c.lat,c.lng],z);\n  L.tileLayer(\"https://tile.openstreetmap.org/{z}/{x}/{y}.png\",{maxZoom:19,attribution:\"© OpenStreetMap\"}).addTo(raw);\n  if(mode===\"addr\"&&covOn()&&sl){\n    L.circle([sl.lat,sl.lng],{radius:(+CFG.km)*1000,color:\"#15803d\",weight:2,fillColor:\"#16a34a\",fillOpacity:.08,interactive:false}).addTo(raw);\n    L.circleMarker([sl.lat,sl.lng],{radius:7,color:\"#0f172a\",weight:2,fillColor:\"#facc15\",fillOpacity:1,interactive:false}).addTo(raw);\n  }\n  var mk=L.marker([c.lat,c.lng],{draggable:true}).addTo(raw);\n  MAP={__leaf:true,raw:raw,setCenter:function(p){raw.setView([p.lat,p.lng],raw.getZoom())},setZoom:function(zz){raw.setZoom(zz)},addListener:function(ev,fn){if(ev===\"click\")raw.on(\"click\",function(e){fn({latLng:llo(e.latlng.lat,e.latlng.lng)})})}};\n  MK={raw:mk,setPosition:function(p){var la=typeof p.lat===\"function\"?p.lat():p.lat,lo=typeof p.lng===\"function\"?p.lng():p.lng;mk.setLatLng([la,lo])},getPosition:function(){var q=mk.getLatLng();return llo(q.lat,q.lng)},addListener:function(ev,fn){if(ev===\"dragend\")mk.on(\"dragend\",fn)}};\n  setTimeout(function(){try{raw.invalidateSize()}catch(e){}},80);\n}\n/* Harita açıkken Google yetki hatası verirse aynı konumda OpenStreetMap'e geç */\nasync function mapToLeaflet(){\n  var ll=null;try{if(MK)ll=mkLL()}catch(e){}\n  var mode=MCFG&&MCFG.mode,sl=shopLoc(),c=ll||sl||{lat:39.0,lng:35.0};\n  try{await loadLeaflet()}catch(e){var b=$(\"mapbox\");if(b)b.innerHTML=gmErr(\"net\");return}\n  MAP=null;MK=null;leafBuild(mode,c,ll?17:(sl?14:6),sl);\n  MK.addListener(\"dragend\",function(){mapMoved();mapPreview()});\n  MAP.addListener(\"click\",function(e){MK.setPosition(e.latLng);mapMoved();mapPreview()});\n  mapMoved();mapPreview();\n  var e2=$(\"maddr\");if(e2&&!e2.innerHTML)e2.innerHTML='<small style=\"color:var(--mu)\">Google Haritalar kullanılamıyor; OpenStreetMap haritası gösteriliyor.</small>';\n}\nwindow.gm_authFailure=function(){GAUTH=true;if($(\"ov5\")&&$(\"ov5\").style.display===\"flex\"&&$(\"mapbox\"))mapToLeaflet()};\nasync function openMap(mode,p,auto,typed){"
 ],
 [
  "openMap: Google yoksa OpenStreetMap",
  "  try{await loadGMaps()}catch(e){$(\"mapbox\").innerHTML=gmErr(e);return}\n  if(GAUTH){$(\"mapbox\").innerHTML=gmErr(\"auth\");return}\n  var sl=shopLoc(),c=st||sl||{lat:39.0,lng:35.0},z=st?17:(sl?14:6);\n  MAP=new google.maps.Map($(\"mapbox\"),{center:c,zoom:z,streetViewControl:false,mapTypeControl:false,fullscreenControl:false,clickableIcons:false,gestureHandling:\"greedy\"});\n  if(mode===\"addr\"&&covOn()){\n    new google.maps.Circle({map:MAP,center:sl,radius:(+CFG.km)*1000,strokeColor:\"#15803d\",strokeWeight:2,fillColor:\"#16a34a\",fillOpacity:.08,clickable:false});\n    new google.maps.Marker({map:MAP,position:sl,title:SHOP,clickable:false,icon:{path:google.maps.SymbolPath.CIRCLE,scale:7,fillColor:\"#facc15\",fillOpacity:1,strokeColor:\"#0f172a\",strokeWeight:2}});\n  }\n  MK=new google.maps.Marker({map:MAP,position:c,draggable:true});",
  "  var gok=true;try{await loadGMaps()}catch(e){gok=false}\n  if(GAUTH)gok=false;\n  var sl=shopLoc(),c=st||sl||{lat:39.0,lng:35.0},z=st?17:(sl?14:6);\n  if(gok){\n    MAP=new google.maps.Map($(\"mapbox\"),{center:c,zoom:z,streetViewControl:false,mapTypeControl:false,fullscreenControl:false,clickableIcons:false,gestureHandling:\"greedy\"});\n    if(mode===\"addr\"&&covOn()){\n      new google.maps.Circle({map:MAP,center:sl,radius:(+CFG.km)*1000,strokeColor:\"#15803d\",strokeWeight:2,fillColor:\"#16a34a\",fillOpacity:.08,clickable:false});\n      new google.maps.Marker({map:MAP,position:sl,title:SHOP,clickable:false,icon:{path:google.maps.SymbolPath.CIRCLE,scale:7,fillColor:\"#facc15\",fillOpacity:1,strokeColor:\"#0f172a\",strokeWeight:2}});\n    }\n    MK=new google.maps.Marker({map:MAP,position:c,draggable:true});\n  }else{\n    try{await loadLeaflet()}catch(e){\n      window.__noMap=true;\n      if(auto){closeMap();useGps(p);return}\n      $(\"mapbox\").innerHTML=gmErr(\"net\");return}\n    leafBuild(mode,c,z,sl);\n    var m2=$(\"maddr\");if(m2)m2.innerHTML='<small style=\"color:var(--mu)\">'+(GKEY?\"Google Haritalar kullanılamıyor; OpenStreetMap haritası gösteriliyor.\":\"OpenStreetMap haritası\")+'</small>';\n  }"
 ],
 [
  "closeMap: Leaflet haritasını temizle",
  "function closeMap(){$(\"ov5\").style.display=\"none\";MAP=null;MK=null}",
  "function closeMap(){$(\"ov5\").style.display=\"none\";if(MAP&&MAP.__leaf){try{MAP.raw.remove()}catch(e){}}MAP=null;MK=null}"
 ],
 [
  "mapPreview: yalnız Google'a bağlı olmasın",
  "clearTimeout(mpt);if(!GKEY||GAUTH||!MK)return;",
  "clearTimeout(mpt);if(!MK)return;"
 ],
 [
  "useGps: harita (Google ya da OpenStreetMap) her zaman açılır",
  "if(GKEY&&!GAUTH){openMap(\"addr\",p,true);return}",
  "if(!window.__noMap){openMap(\"addr\",p,true);return}"
 ],
 [
  "verifyBtn: harita her zaman açılır",
  "if(GKEY&&!GAUTH)openMap(\"addr\",p,false,true);else verifyAddr(p);",
  "if(!window.__noMap)openMap(\"addr\",p,false,true);else verifyAddr(p);"
 ],
 [
  "mapTyped: metin sağlayıcıdan bağımsız",
  "🔎 Adresiniz Google Haritalar’da aranıyor…",
  "🔎 Adresiniz haritada aranıyor…"
 ],
 [
  "çerez onayı",
  "$(\"q\").addEventListener(\"input\",function(){clearTimeout(window._qt);window._qt=setTimeout(render,160)});",
  "/* ===== Çerez onayı: kabul / kabul etmiyorum; kabul etmeyenler (ayarlıysa) siteyi kullanamaz ===== */\nvar ckAdm=/^\\/admin\\/?$/i.test(location.pathname);\nfunction ckRead(){try{var v=JSON.parse(localStorage.getItem(\"cck\")||\"null\");if(v&&Date.now()-v.t<365*864e5)return v}catch(e){}return null}\nfunction ckOn(){return !(CFG&&CFG.ckOn===false)}\nfunction ckBlockOn(){return !(CFG&&CFG.ckBlock===false)}\nfunction ckSave(a){try{localStorage.setItem(\"cck\",JSON.stringify({a:a,t:Date.now()}))}catch(e){}}\nfunction ckInit(){\n  var st=document.createElement(\"style\");\n  st.textContent='#ckb{position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.55);display:none;align-items:flex-end;justify-content:center;padding:16px}'+\n   '#ckb .ckc,#ckwall .ckc{background:var(--card,#fff);color:var(--tx,#111);border-radius:16px;max-width:460px;width:100%;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.35);line-height:1.5}'+\n   '#ckb .ckc b.t,#ckwall .ckc b.t{display:block;font-size:17px;margin-bottom:6px}#ckb .ckc small,#ckwall .ckc small{color:var(--mu,#666);display:block;margin:6px 0 12px}'+\n   '.ckbt{display:flex;gap:10px;flex-wrap:wrap}.ckbt button{flex:1;min-width:140px;padding:12px;border-radius:12px;border:1px solid var(--br,#ccc);background:var(--card,#fff);color:var(--tx,#111);font:inherit;font-weight:600;cursor:pointer}'+\n   '.ckbt button.ok{background:var(--ac,#e11d48);color:#fff;border-color:transparent}'+\n   '#ckwall{position:fixed;inset:0;z-index:99999;background:var(--bg,var(--card,#fff));display:none;align-items:center;justify-content:center;padding:24px;text-align:center}'+\n   'body.ckblock>*:not(#ckwall){display:none!important}';\n  document.head.appendChild(st);\n  var b=document.createElement(\"div\");b.id=\"ckb\";b.setAttribute(\"role\",\"dialog\");b.setAttribute(\"aria-modal\",\"true\");\n  b.innerHTML='<div class=\"ckc\"><b class=\"t\">🍪 Çerezler ve yerel depolama</b><span id=\"ckt\"></span><small>Sepetinizi ve adresinizi bu cihazda saklamak, siparişinizi takip etmek ve harita hizmetlerini sunmak için kullanılır.</small><div class=\"ckbt\"><button class=\"ok\" onclick=\"ckAccept()\">Kabul et</button><button onclick=\"ckDecline()\">Kabul etmiyorum</button></div></div>';\n  var w=document.createElement(\"div\");w.id=\"ckwall\";w.setAttribute(\"role\",\"alertdialog\");\n  w.innerHTML='<div class=\"ckc\"><b class=\"t\">⛔ Çerezleri kabul etmediniz</b>Siparişinizi verebilmek için çerez ve yerel depolama kullanımını kabul etmeniz gerekiyor. Kabul etmezseniz siteyi kullanamazsınız.<div class=\"ckbt\" style=\"margin-top:14px\"><button class=\"ok\" onclick=\"ckAccept()\">Kabul et ve devam et</button><button onclick=\"ckLeave()\">Siteden ayrıl</button></div></div>';\n  document.body.appendChild(b);document.body.appendChild(w);\n}\nfunction ckUI(){\n  var b=$(\"ckb\"),w=$(\"ckwall\");if(!b||!w)return;\n  var st=ckRead(),hide=function(){b.style.display=\"none\";w.style.display=\"none\";document.body.classList.remove(\"ckblock\")};\n  if(ckAdm||!ckOn()){window.__ckDecl=false;hide();return}\n  window.__ckDecl=!!(st&&st.a===0);\n  $(\"ckt\").textContent=ckBlockOn()?\"Bu siteyi kullanabilmek için kabul etmeniz gerekir.\":\"Kabul etmezseniz harita için Google hizmetleri kapatılır; site yine de kullanılabilir.\";\n  if(st&&st.a===1){hide();return}\n  if(st&&st.a===0){\n    if(ckBlockOn()){b.style.display=\"none\";w.style.display=\"flex\";document.body.classList.add(\"ckblock\")}else hide();\n    return;\n  }\n  b.style.display=\"flex\";w.style.display=\"none\";document.body.classList.remove(\"ckblock\");\n}\nfunction ckAccept(){ckSave(1);ckUI()}\nfunction ckDecline(){ckSave(0);ckUI()}\nfunction ckLeave(){try{if(history.length>1)history.back();else location.replace(\"about:blank\")}catch(e){location.replace(\"about:blank\")}}\nckInit();ckUI();setInterval(ckUI,2000);\n$(\"q\").addEventListener(\"input\",function(){clearTimeout(window._qt);window._qt=setTimeout(render,160)});"
 ],
 [
  "ayarlar: çerez onayı kartı",
  "'<div class=\"fc\"><h4>Çalışma saatleri</h4>",
  "ckCfgHtml(c)+'<div class=\"fc\"><h4>Çalışma saatleri</h4>"
 ],
 [
  "ayarlar: çerez işlevleri",
  "async function shopSave(){",
  "function ckSw(id,t,sm,on){return '<label class=\"swr\" style=\"margin-top:12px\"><span>'+t+'<small>'+sm+'</small></span><span class=\"sw\"><input type=\"checkbox\" id=\"'+id+'\"'+(on?' checked':'')+'><i></i></span></label>'}\nfunction ckCfgHtml(c){\n  return '<div class=\"fc\"><h4>Çerez onayı</h4><div class=\"hint\">Ziyaretçiye çerez ve yerel depolama onay penceresi gösterilir. Yönetici ekranında (/admin) hiç gösterilmez. <b>Uyarı:</b> Siteyi kullanmayı çerez kabulüne bağlamak (çerez duvarı), KVKK çerez rehberi kapsamında geçerli rıza sayılmayabilir; yalnızca zorunlu depolama kullanıyorsanız engellemeye gerek olmayabilir. Karar vermeden önce avukatınıza danışın.</div>'+\n   ckSw(\"sck\",\"Çerez onay penceresi göster\",\"Kapalıysa pencere hiç çıkmaz\",c.ckOn!==false)+\n   ckSw(\"scb\",\"Kabul etmeyenlerin siteyi kullanmasını engelle\",\"Kapalıysa kabul etmeyenler siteyi kullanabilir; yalnızca Google Haritalar kapatılır (yedek harita kullanılır)\",c.ckBlock!==false)+'</div>';\n}\nfunction readCkCfg(){return{ckOn:$(\"sck\").checked,ckBlock:$(\"scb\").checked}}\nasync function shopSave(){"
 ],
 [
  "shopSave: çerez ayarlarını oku",
  "SOC.forEach(function(o){c[o[0]]=g(\"soc_\"+o[0])});",
  "Object.assign(c,readCkCfg());\n  SOC.forEach(function(o){c[o[0]]=g(\"soc_\"+o[0])});"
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
yedek=os.path.join("yedek","index.html.harita-oncesi")
os.makedirs("yedek",exist_ok=True)
if not os.path.exists(yedek):shutil.copyfile(YOL,yedek);print("Yedek:",yedek)
open(YOL,"w",encoding="utf-8").write(yeni)
print("Tamam: %d değişiklik uygulandı -> %s" % (len(DEGISIKLIKLER)-uygulanmis,YOL))
