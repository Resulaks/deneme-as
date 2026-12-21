/* Harita penceresi (Google ve yedek OpenStreetMap), konum seçme */
async function mapTyped(){
  var e=$("maddr"),line=fmtAddr(ADDR);
  if(e)e.innerHTML='<span style="color:var(--mu)">🔎 Adresiniz haritada aranıyor…<br><b>'+esc(line)+'</b></span>';
  var m=ADDR.mah?(/mah/i.test(ADDR.mah)?ADDR.mah:ADDR.mah+" Mahallesi"):"";
  var full=[ADDR.sok?ADDR.sok+(ADDR.bina?" No:"+ADDR.bina:""):"",m,ADDR.ilce,ADDR.il,"Türkiye"].filter(Boolean).join(", ");
  var qs=[full].concat(addrQueries(ADDR)).filter(function(x,i,a){return a.indexOf(x)===i});
  var r=await geocode(qs,false);
  if(!MK)return;e=$("maddr");if(!e)return;
  if(!r){e.innerHTML='<span style="color:#dc2626">⚠️ Girdiğiniz adres haritada bulunamadı:</span> <b>'+esc(line)+'</b><br><small>Haritaya dokunup doğru yeri işaretleyebilirsiniz.</small>';return}
  MK.setPosition({lat:r.lat,lng:r.lng});if(MAP){MAP.setCenter({lat:r.lat,lng:r.lng});MAP.setZoom(18)}mapMoved();
  e.innerHTML='✅ <b>Girdiğiniz adres:</b> '+esc(line)+(r.fa?'<br><small style="color:var(--mu)">Google’da bulunan: '+esc(r.fa)+(r.pm?' (yaklaşık konum — gerekirse işaretçiyi sürükleyin)':'')+'</small>':'');
}

function mkLL(){var p=MK.getPosition();return{lat:p.lat(),lng:p.lng()}}

function parseLatLng(t){
  try{t=decodeURIComponent(String(t||""))}catch(e){t=String(t||"")}
  var m=t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||t.match(/[?&](?:q|ll|query|destination|center)=(-?\d+\.\d+)[, ]+(-?\d+\.\d+)/)||t.match(/^\s*(-?\d{1,2}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)\s*$/);
  if(!m)return null;var la=+m[1],ln=+m[2];
  return(Math.abs(la)<=90&&Math.abs(ln)<=180)?{lat:la,lng:ln}:null;
}

function loadLeaflet(){
  if(window.L&&L.map)return Promise.resolve();
  if(LFP)return LFP;
  LFP=new Promise(function(res,rej){
    var l=document.createElement("link");l.rel="stylesheet";l.href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";document.head.appendChild(l);
    var s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    s.onload=function(){res()};s.onerror=function(){LFP=null;rej("net")};document.head.appendChild(s);
    setTimeout(function(){if(!(window.L&&L.map)){LFP=null;rej("timeout")}},window.__lfTimeout||10000);
  });
  return LFP;
}

function llo(la,lo){return{lat:function(){return la},lng:function(){return lo}}}

/* Leaflet'i, haritanın geri kalan kodunun beklediği Google benzeri MAP/MK yüzeyiyle sarar */
function leafBuild(mode,c,z,sl){
  var box=$("mapbox");box.innerHTML="";
  var raw=L.map(box,{zoomControl:true}).setView([c.lat,c.lng],z);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(raw);
  if(mode==="addr"&&covOn()&&sl){
    L.circle([sl.lat,sl.lng],{radius:(+CFG.km)*1000,color:"#15803d",weight:2,fillColor:"#16a34a",fillOpacity:.08,interactive:false}).addTo(raw);
    L.circleMarker([sl.lat,sl.lng],{radius:7,color:"#0f172a",weight:2,fillColor:"#facc15",fillOpacity:1,interactive:false}).addTo(raw);
  }
  var mk=L.marker([c.lat,c.lng],{draggable:true}).addTo(raw);
  MAP={__leaf:true,raw:raw,setCenter:function(p){raw.setView([p.lat,p.lng],raw.getZoom())},setZoom:function(zz){raw.setZoom(zz)},addListener:function(ev,fn){if(ev==="click")raw.on("click",function(e){fn({latLng:llo(e.latlng.lat,e.latlng.lng)})})}};
  MK={raw:mk,setPosition:function(p){var la=typeof p.lat==="function"?p.lat():p.lat,lo=typeof p.lng==="function"?p.lng():p.lng;mk.setLatLng([la,lo])},getPosition:function(){var q=mk.getLatLng();return llo(q.lat,q.lng)},addListener:function(ev,fn){if(ev==="dragend")mk.on("dragend",fn)}};
  setTimeout(function(){try{raw.invalidateSize()}catch(e){}},80);
}

/* Harita açıkken Google yetki hatası verirse aynı konumda OpenStreetMap'e geç */
async function mapToLeaflet(){
  var ll=null;try{if(MK)ll=mkLL()}catch(e){}
  var mode=MCFG&&MCFG.mode,sl=shopLoc(),c=ll||sl||{lat:39.0,lng:35.0};
  try{await loadLeaflet()}catch(e){var b=$("mapbox");if(b)b.innerHTML=gmErr("net");return}
  MAP=null;MK=null;leafBuild(mode,c,ll?17:(sl?14:6),sl);
  MK.addListener("dragend",function(){mapMoved();mapPreview()});
  MAP.addListener("click",function(e){MK.setPosition(e.latLng);mapMoved();mapPreview()});
  mapMoved();mapPreview();
  var e2=$("maddr");if(e2&&!e2.innerHTML)e2.innerHTML='<small style="color:var(--mu)">Google Haritalar kullanılamıyor; OpenStreetMap haritası gösteriliyor.</small>';
}

async function openMap(mode,p,auto,typed){
  var st=null;
  if(mode==="addr"){readAddr(p);if(ADDR.lat!=null)st={lat:+ADDR.lat,lng:+ADDR.lng}}
  else{var la=parseFloat($("slat").value.replace(",",".")),ln=parseFloat($("slng").value.replace(",","."));if(isFinite(la)&&isFinite(ln))st={lat:la,lng:ln}}
  MCFG={mode:mode,p:p,keep:!!typed};
  $("msheet").innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><button class="sm" onclick="closeMap()">← Vazgeç</button><b>'+(mode==="shop"?"Dükkan konumu":"Konumu haritadan seç")+'</b><span style="width:70px"></span></div>'+
    '<div style="display:flex;gap:6px;margin:10px 0"><input id="mapq" style="flex:1;min-width:0" placeholder="Adres veya yer ara…" onkeydown="if(event.key===\'Enter\')mapSearch()"><button class="sm" onclick="mapSearch()">Ara</button><button class="sm" onclick="mapGps()" aria-label="Konumum">📍</button></div>'+
    '<div id="mapbox" style="flex:1;min-height:260px;border-radius:12px;border:1px solid var(--br);background:var(--card);overflow:hidden"></div>'+
    '<div id="mapinfo" style="margin-top:8px"></div><div id="maddr" style="font-size:13px;margin-top:6px;min-height:18px"></div>'+
    '<div style="color:var(--mu);font-size:12px;margin:2px 0 8px">İşaretçiyi sürükleyin ya da haritaya dokunarak konumu belirleyin. Bina no, işaretlediğiniz yere en yakın kayıtlı adreslerden tahmin edilir; kapıdaki numarayla kontrol edin.</div>'+
    '<div style="display:flex;gap:6px"><input id="gmlink" style="flex:1;min-width:0" placeholder="Google Haritalar bağlantısı veya 40.91, 38.70"><button class="sm" onclick="mapLink()">Uygula</button></div>'+
    '<button class="btn" style="margin-top:12px" onclick="mapUse()"><span>Bu konumu kullan</span><span>✓</span></button>';
  $("ov5").style.display="flex";
  var gok=true;try{await loadGMaps()}catch(e){gok=false}
  if(GAUTH)gok=false;
  var sl=shopLoc(),c=st||sl||{lat:39.0,lng:35.0},z=st?17:(sl?14:6);
  if(gok){
    MAP=new google.maps.Map($("mapbox"),{center:c,zoom:z,streetViewControl:false,mapTypeControl:false,fullscreenControl:false,clickableIcons:false,gestureHandling:"greedy"});
    if(mode==="addr"&&covOn()){
      new google.maps.Circle({map:MAP,center:sl,radius:(+CFG.km)*1000,strokeColor:"#15803d",strokeWeight:2,fillColor:"#16a34a",fillOpacity:.08,clickable:false});
      new google.maps.Marker({map:MAP,position:sl,title:SHOP,clickable:false,icon:{path:google.maps.SymbolPath.CIRCLE,scale:7,fillColor:"#facc15",fillOpacity:1,strokeColor:"#0f172a",strokeWeight:2}});
    }
    MK=new google.maps.Marker({map:MAP,position:c,draggable:true});
  }else{
    try{await loadLeaflet()}catch(e){
      window.__noMap=true;
      if(auto){closeMap();useGps(p);return}
      $("mapbox").innerHTML=gmErr("net");return}
    leafBuild(mode,c,z,sl);
    var m2=$("maddr");if(m2)m2.innerHTML='<small style="color:var(--mu)">'+(GKEY?"Google Haritalar kullanılamıyor; OpenStreetMap haritası gösteriliyor.":"OpenStreetMap haritası")+'</small>';
  }
  MK.addListener("dragend",function(){mapMoved();mapPreview()});
  MAP.addListener("click",function(e){MK.setPosition(e.latLng);mapMoved();mapPreview()});
  mapMoved();
  if(auto)mapGps();
  if(typed)mapTyped();
}

function mapMoved(){
  if(!MK)return;var ll=mkLL(),h;
  if(MCFG&&MCFG.mode==="addr"&&covOn()){
    var sl=shopLoc(),km=distKm(sl.lat,sl.lng,ll.lat,ll.lng);
    h=km>+CFG.km?'<div class="cov out">⚠️ Kapsama alanı dışı: dükkana '+kmTxt(km)+' km (en fazla '+kmTxt(+CFG.km)+' km)</div>':'<div class="cov ok">✅ Teslimat alanında: dükkana '+kmTxt(km)+' km</div>';
  }else h='<div class="cov unk">'+ll.lat.toFixed(5)+', '+ll.lng.toFixed(5)+'</div>';
  var e=$("mapinfo");if(e)e.innerHTML=h;
}

function mapGo(lat,lng,z){if(!MK)return;MK.setPosition({lat:lat,lng:lng});if(MAP){MAP.setCenter({lat:lat,lng:lng});MAP.setZoom(z||17)}mapMoved();mapPreview()}

async function mapSearch(){
  var q=$("mapq").value.trim();if(!q)return;
  var r=await geocode([q],MCFG&&MCFG.mode==="shop");
  if(!r){alert("Aranan yer bulunamadı. Daha sade yazın ya da haritaya dokunarak işaretleyin.");return}
  mapGo(r.lat,r.lng);
}

function mapGps(){
  if(!navigator.geolocation){alert("Tarayıcınız konum özelliğini desteklemiyor.");return}
  var e=$("maddr");if(e)e.innerHTML='<span style="color:var(--mu)">📡 Konumunuz alınıyor…</span>';
  navigator.geolocation.getCurrentPosition(function(pos){mapGo(pos.coords.latitude,pos.coords.longitude,19)},function(er){
    if(e)e.innerHTML="";
    alert(er&&er.code===1?"Konum izni verilmedi. Tarayıcı/telefon ayarlarından konum iznini açın ya da haritaya dokunarak işaretleyin.":"Konumunuz alınamadı. Haritaya dokunarak işaretleyebilirsiniz.");
  },{enableHighAccuracy:true,timeout:20000,maximumAge:0});
}

function mapPreview(){
  clearTimeout(mpt);if(!MK)return;
  var my=++mps;mpt=setTimeout(async function(){
    if(!MK)return;var ll=mkLL(),o=await revGeo(ll.lat,ll.lng);
    if(my!==mps||!MK)return;var e=$("maddr");if(!e)return;
    var t=[o.sok+(o.no?" No:"+o.no:""),o.apt,o.mah&&o.mah+" Mah.",o.ilce,o.il].filter(Boolean).join(", ");
    e.innerHTML=t?'<span>📍 '+esc(t)+'</span>':"";
  },500);
}

function mapLink(){
  var t=$("gmlink").value.trim();if(!t)return;
  var c=parseLatLng(t);
  if(!c){alert(/goo\.gl|maps\.app/i.test(t)?"Kısa Google Haritalar bağlantısı çözülemiyor. Konuma uzun basıp çıkan koordinatı (örn. 40.91, 38.70) ya da uzun bağlantıyı yapıştırın.":"Bağlantıdan konum okunamadı. Koordinat (örn. 40.91, 38.70) ya da uzun Google Haritalar bağlantısı yapıştırın.");return}
  mapGo(c.lat,c.lng);
}

function closeMap(){$("ov5").style.display="none";if(MAP&&MAP.__leaf){try{MAP.raw.remove()}catch(e){}}MAP=null;MK=null}

function mapUse(){
  if(!MK)return;var ll=mkLL();
  if(MCFG.mode==="shop"){$("slat").value=ll.lat.toFixed(6);$("slng").value=ll.lng.toFixed(6);$("sgeo").textContent="Konum haritadan seçildi. Kaydet’e basın.";closeMap();return}
  var pf=MCFG.p;
  ADDR.lat=ll.lat;ADDR.lng=ll.lng;ADDR.src="pin";ADDR.nf=false;vseq++;VBUSY=false;
  closeMap();covUI();reverseFill(pf,MCFG.keep);
}
