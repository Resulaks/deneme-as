/* Adres formu, kayıtlı adresler, konum doğrulama ve yakın sokak seçimi */
function persistAddrs(){try{localStorage.setItem("myaddrs",JSON.stringify({list:ADDRS,sel:CURID}))}catch(e){alert("Adres bu cihaza kaydedilemedi.")}}

function readAddr(p){AF.forEach(function(k){var e=$(p+k);if(e)ADDR[k]=e.value.trim()})}

function fillAddr(p){AF.forEach(function(k){var e=$(p+k);if(e)e.value=ADDR[k]||""});skRender(p)}

function addrQueries(a){
  var m=a.mah?(/mah/i.test(a.mah)?a.mah:a.mah+" Mahallesi"):"",q=[];
  if(a.sok)q.push([a.sok+(a.bina?" "+a.bina:""),m,a.ilce,a.il].filter(Boolean).join(", "));
  if(a.sok)q.push([a.sok,m,a.ilce,a.il].filter(Boolean).join(", "));
  if(m)q.push([m,a.ilce,a.il].filter(Boolean).join(", "));
  if(a.ilce)q.push([a.ilce,a.il].filter(Boolean).join(", "));
  return q.filter(function(x,i){return q.indexOf(x)===i}).slice(0,3);
}

async function verifyAddr(p,silent){
  readAddr(p);
  if(!ADDR.ilce&&!ADDR.mah&&!ADDR.sok){if(!silent)alert("Önce adres alanlarını doldurun.");return}
  var my=++vseq;VBUSY=true;ADDR.lat=ADDR.lng=null;ADDR.nf=false;covUI();
  var r=await geocode(addrQueries(ADDR));
  if(my!==vseq)return;
  VBUSY=false;
  if(r){ADDR.lat=r.lat;ADDR.lng=r.lng;ADDR.src="geo";ADDR.nf=false;
    if(!ADDR.il&&GKEY&&!GAUTH)revGeo(r.lat,r.lng).then(function(o){var e=$(p+"il");if(o.il&&!ADDR.il){ADDR.il=o.il;if(e&&!e.value)e.value=o.il}})}else{ADDR.nf=true;ADDR.src=""}
  covUI();
}

function fmtAddr(a){
  var p=[];if(a.mah)p.push(a.mah+" Mah.");
  if(a.sok||a.bina)p.push((a.sok||"")+(a.bina?" No:"+a.bina:""));
  if(a.apt)p.push(a.apt);if(a.daire)p.push("Kat/Daire: "+a.daire);
  var il=[a.ilce,a.il].filter(Boolean).join(" / ");if(il)p.push(il);
  return p.join(", ");
}

function verifyBtn(p){
  readAddr(p);
  if(!ADDR.il&&!ADDR.ilce&&!ADDR.mah&&!ADDR.sok){alert("Önce il, ilçe, mahalle, sokak ve bina no alanlarını doldurun.");return}
  if(!window.__noMap)openMap("addr",p,false,true);else verifyAddr(p);
}

async function reverseFill(pf,keep){
  var o=await revGeo(ADDR.lat,ADDR.lng,true);
  if(!o.il&&!o.ilce&&!o.mah&&!o.sok&&!o.no&&!(o.sokList&&o.sokList.length)){var e0=$(pf+"pin");if(e0)e0.innerHTML+='<br><small style="color:var(--mu)">Bu konum için adres bilgisi alınamadı; alanları elle doldurabilir ya da “Yakındaki sokakları göster”e basabilirsiniz.</small>';return}
  var put=function(k,v){if(v&&(!keep||!ADDR[k]))ADDR[k]=v};
  put("il",o.il);put("ilce",o.ilce);put("mah",o.mah);put("sok",o.sok);put("bina",o.no);put("apt",o.apt);
  SKC={lat:+ADDR.lat,lng:+ADDR.lng,list:o.sokList||[]};
  fillAddr(pf);covUI();
  if(o.est&&o.no&&ADDR.bina===o.no){var b=$(pf+"bina");if(b){b.classList.add("est");b.addEventListener("input",function(){this.classList.remove("est")},{once:true})}}
  var nt=o.no?(o.est?'Bina no <b>tahmini</b>: '+esc(o.no)+' (işaretlediğiniz yere ~'+o.estd+' m uzaktaki kayıtlı adreslere göre). Lütfen kapıdaki numarayla kontrol edin.':'Bina no: '+esc(o.no)):'Bina numarası bulunamadı, lütfen elle yazın.';
  if(!ADDR.sok)nt+=' <b>Sokak adı bulunamadı</b>: yakındaki sokaklardan seçin ya da elle yazın.';else if(o.sokD>45)nt+=' Sokak adı, işaretlediğiniz yere en yakın kayıtlı sokaktır (~'+Math.round(o.sokD)+' m); lütfen kontrol edin.';
  var e=$(pf+"pin");if(e)e.innerHTML+='<br><small style="color:var(--mu)">'+(keep?'Yazdığınız adres korundu, eksik alanlar konumdan tamamlandı. ':'Adres alanları konumdan dolduruldu. ')+nt+'</small>';
}

function useGps(p){
  readAddr(p);
  if(!window.__noMap){openMap("addr",p,true);return}   /* haritayı aç, konuma git, adresi doldur */
  if(!navigator.geolocation){alert("Tarayıcınız konum özelliğini desteklemiyor.");return}
  VBUSY=true;covUI();
  navigator.geolocation.getCurrentPosition(function(pos){
    VBUSY=false;vseq++;ADDR.lat=pos.coords.latitude;ADDR.lng=pos.coords.longitude;ADDR.src="gps";ADDR.nf=false;covUI();reverseFill(p);
  },function(e){
    VBUSY=false;covUI();
    alert(e&&e.code===1?"Konum izni verilmedi. Tarayıcı ayarlarından izin verebilir ya da adresinizi yazıp “Adresimi doğrula”ya basabilirsiniz.":"Konumunuz alınamadı. Lütfen adresinizi yazıp “Adresimi doğrula”ya basın.");
  },{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
}

function adrDirty(k){
  if(["ilce","mah","sok","bina"].indexOf(k)>=0&&ADDR.src!=="gps"&&ADDR.src!=="pin"){ADDR.lat=ADDR.lng=null;ADDR.src="";ADDR.nf=false;vseq++;VBUSY=false;covUI()}
}

function adrChanged(p){
  clearTimeout(vt);
  vt=setTimeout(function(){
    if(!covOn())return;readAddr(p);
    if(ADDR.src==="gps"||ADDR.src==="pin"||!ADDR.ilce||!ADDR.mah||!ADDR.sok)return;
    verifyAddr(p,true);
  },700);
}

function addrForm(p){
  var I=function(k,l,x){return '<label class="f">'+l+'</label><input id="'+p+k+'" '+(x||"")+' oninput="adrDirty(\''+k+'\')" onchange="adrChanged(\''+p+'\')">'};
  var h='<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 2px"><button class="sm" onclick="useGps(\''+p+'\')">📍 Konumumu kullan</button><button class="sm" onclick="verifyBtn(\''+p+'\')">🔎 Adresimi doğrula</button></div><div class="pinl" id="'+p+'pin"></div><div id="'+p+'cov"></div>';
  return h+I("nm","Ad Soyad",'autocomplete="name"')+I("ph","Telefon",'type="tel" autocomplete="tel"')+
    '<div class="g2"><div>'+I("il","İl")+'</div><div>'+I("ilce","İlçe")+'</div></div>'+I("mah","Mahalle")+I("sok","Sokak / Cadde")+skBox(p)+
    '<div class="g2"><div>'+I("bina","Bina No")+'</div><div>'+I("daire","Kat / Daire")+'</div></div>'+I("apt","Apartman / Site adı (isteğe bağlı)")+I("tarif","Adres tarifi (isteğe bağlı)");
}

function updateChip(){var a=ADDR,t=(a.mah||a.sok)?(a.label||"Adres"):"";$("adrchip").textContent="📍 "+(t||"Adres ekle");$("minc").textContent=mincTxt();if($("ov2")&&$("ov2").style.display==="flex"){if($("cstep2").style.display==="block")renderSum2();else drawCart()}}

function defLabel(){return "Adres "+(ADDRS.length+1)}

function selAddr(id){var a=ADDRS.filter(function(x){return x.id===id})[0];if(!a)return;ADDR=Object.assign({},BLANK,a);ADDR.nf=false;CURID=id;persistAddrs();updateChip()}

function upsertAddr(label){
  var o=Object.assign({},ADDR);delete o.nf;o.label=(label||o.label||defLabel()).trim();
  var i=CURID?ADDRS.findIndex(function(x){return x.id===CURID}):-1;
  if(i>=0){o.id=CURID;ADDRS[i]=o}else{o.id=CURID||("a"+Date.now());CURID=o.id;ADDRS.push(o)}
  ADDR.label=o.label;persistAddrs();updateChip();
}

function delAddrId(id){
  if(!confirm("Bu adres cihazdan silinsin mi?"))return;
  ADDRS=ADDRS.filter(function(x){return x.id!==id});
  if(CURID===id){var n=ADDRS[0];if(n){ADDR=Object.assign({},BLANK,n);CURID=n.id}else{ADDR=Object.assign({},BLANK);CURID=null}}
  persistAddrs();updateChip();
  if(ADDRS.length)listAddrs();else{closeAddr()}
}

function openAddr(){
  $("ov4").style.display="flex";
  if(!ADDRS.length)editAddr(null);else listAddrs();
}

function listAddrs(){
  var h='<h3>📍 Adreslerim <button onclick="closeAddr()" aria-label="Kapat">×</button></h3><div style="color:var(--mu);font-size:13px">Adresler yalnızca bu cihazın tarayıcısında saklanır. Sipariş verirken birini seçebilirsiniz.</div>';
  h+=ADDRS.map(function(a){
    var b="";if(covOn()&&a.lat!=null&&a.lng!=null){var sl=shopLoc(),km=distKm(sl.lat,sl.lng,+a.lat,+a.lng);b=km>+CFG.km?' <small style="color:#dc2626">⚠ kapsama dışı</small>':' <small style="color:#15803d">✓ '+kmTxt(km)+' km</small>'}
    return '<div class="adc'+(a.id===CURID?' on':'')+'" onclick="chooseAddr(\''+a.id+'\')"><div class="acl"><b>'+esc(a.label||"Adres")+b+'</b><small>'+esc(addrLine(a))+'</small></div><div class="acb"><button class="sm" onclick="event.stopPropagation();editAddr(\''+a.id+'\')">Düzenle</button><button class="sm" onclick="event.stopPropagation();delAddrId(\''+a.id+'\')">Sil</button></div></div>'}).join("");
  h+='<button class="btn" style="margin-top:12px" onclick="editAddr(null)"><span>+ Yeni adres ekle</span><span></span></button>';
  $("asheet").innerHTML=h;
}

function chooseAddr(id){selAddr(id);closeAddr();if($("cstep2").style.display==="block")renderCform()}

function editAddr(id){
  EDITBK={a:Object.assign({},ADDR),id:CURID};
  if(id){var a=ADDRS.filter(function(x){return x.id===id})[0];ADDR=Object.assign({},BLANK,a);ADDR.nf=false;CURID=id}
  else{ADDR=Object.assign({},BLANK,{nm:ADDR.nm,ph:ADDR.ph});CURID=null}
  var h='<div style="display:flex;justify-content:space-between;align-items:center"><button class="sm" onclick="cancelEdit()">← '+(ADDRS.length?'Adreslerim':'Kapat')+'</button><button onclick="cancelEdit(true)" aria-label="Kapat" style="background:none;border:0;color:var(--tx);font-size:24px;cursor:pointer">×</button></div>'+
    '<h3 style="margin-top:10px">'+(id?'Adresi düzenle':'Yeni adres')+'</h3>'+
    '<label class="f">Adres adı</label><input id="a_label" placeholder="Örn. Ev, İş" value="'+esc(ADDR.label||"")+'">'+
    '<div class="pk"><button class="pkb" onclick="$(\'a_label\').value=\'Ev\'">Ev</button><button class="pkb" onclick="$(\'a_label\').value=\'İş\'">İş</button><button class="pkb" onclick="$(\'a_label\').value=\'Diğer\'">Diğer</button></div>'+
    addrForm("a_")+
    '<div style="display:flex;gap:10px;margin-top:14px"><button class="btn" style="flex:1" onclick="saveEditAddr()"><span>Adresi kaydet</span><span>✓</span></button></div>';
  $("asheet").innerHTML=h;fillAddr("a_");covUI();
  if(covOn()&&ADDR.lat==null&&ADDR.ilce&&ADDR.mah&&ADDR.sok)verifyAddr("a_",true);
}

function cancelEdit(closeToo){
  if(EDITBK){ADDR=EDITBK.a;CURID=EDITBK.id;EDITBK=null}
  updateChip();
  if(closeToo||!ADDRS.length)closeAddr();else listAddrs();
}

function saveEditAddr(){
  readAddr("a_");var label=$("a_label").value.trim();
  if(!ADDR.ilce||!ADDR.mah||!ADDR.sok||!ADDR.bina){alert("Kaydetmek için ilçe, mahalle, sokak ve bina no gerekli. Haritadan seçtiyseniz eksik alanları tamamlayın.");return}
  upsertAddr(label);EDITBK=null;
  if($("cstep2").style.display==="block")renderCform();
  listAddrs();
}

function closeAddr(){$("ov4").style.display="none";updateChip()}

function addrOut(){if(EDITBK)cancelEdit(true);else closeAddr()}

function skBox(p){return '<div class="skl" id="'+p+'sk"></div><button class="sm" type="button" style="margin:2px 0 6px" onclick="skShow(\''+p+'\')">🔎 Yakındaki sokakları göster</button>'}

function skRender(p){
  var e=$(p+"sk");if(!e)return;
  var ok=SKC&&ADDR.lat!=null&&Math.abs(SKC.lat-ADDR.lat)<1e-7&&Math.abs(SKC.lng-ADDR.lng)<1e-7,l=ok?SKC.list:[];
  e.innerHTML=l.length?'<div class="pk" style="margin:4px 0">'+l.slice(0,5).map(function(c){return '<button type="button" class="pkb'+((ADDR.sok&&normRoute(ADDR.sok)===normRoute(c.n))?' on':'')+'" data-p="'+p+'" data-n="'+esc(c.n)+'" onclick="skPick(this)">'+esc(c.n)+(c.d!=null?' · '+Math.round(c.d)+' m':'')+'</button>'}).join("")+'</div>':"";
}

function skPick(b){
  var p=b.getAttribute("data-p"),n=b.getAttribute("data-n");
  ADDR.sok=n;var e=$(p+"sok");if(e)e.value=n;skRender(p);
}

async function skShow(p){
  readAddr(p);var e=$(p+"sk");
  if(ADDR.lat==null||ADDR.lng==null){if(e)e.innerHTML='<small style="color:var(--mu)">Önce haritadan konumunuzu seçin (“Konumumu kullan”).</small>';return}
  if(e)e.innerHTML='<small style="color:var(--mu)">⏳ Yakındaki sokaklar aranıyor…</small>';
  var sr=await streetResolve(+ADDR.lat,+ADDR.lng);
  SKC={lat:+ADDR.lat,lng:+ADDR.lng,list:sr.list};
  if(!sr.list.length){if(e)e.innerHTML='<small style="color:var(--mu)">Yakında kayıtlı sokak bulunamadı; lütfen sokak adını elle yazın.</small>';return}
  skRender(p);
}

/* ---- Sepet adımları ---- */
function addrPicker(){
  if(!ADDRS.length)return "";
  return '<div class="pk">'+ADDRS.map(function(a){return '<button class="pkb'+(a.id===CURID?' on':'')+'" onclick="pickAddr(\''+a.id+'\')">'+esc(a.label||"Adres")+'</button>'}).join("")+'<button class="pkb'+(CURID?'':' on')+'" onclick="pickAddr(null)">+ Yeni adres</button></div>';
}

function renderCform(){
  $("cform").innerHTML=ordModeHtml()+(isPick()?pickForm():addrPicker()+addrForm("c_"));fillAddr("c_");covUI();lyBind();$("rem").checked=!!CURID;
  if(!isPick()&&(covOn()||zonesOn())&&ADDR.lat==null&&ADDR.ilce&&ADDR.mah&&ADDR.sok)verifyAddr("c_",true);
}

function pickAddr(id){
  if(id)selAddr(id);else{ADDR=Object.assign({},BLANK,{nm:ADDR.nm,ph:ADDR.ph});CURID=null;updateChip()}
  renderCform();
}

function addrLine(a){return a.mah+" Mah. "+a.sok+" No:"+a.bina+(a.apt?" ("+a.apt+")":"")+(a.daire?" Kat/Daire: "+a.daire:"")+", "+a.ilce+(a.il?" / "+a.il:"")}
