/* Yönetici dükkan ayarları formu (bilgiler, saatler, teslimat, gel-al, planlı sipariş, çerez) */
function znRow(z){
  return '<div class="zr"><div><label class="f">Mesafe (km)</label><input class="zk" type="number" step="0.5" min="0.5" inputmode="decimal" placeholder="örn. 3" value="'+esc(z.km===""?"":z.km)+'"></div>'+
    '<div><label class="f">Min. sepet (₺)</label><input class="zm" type="number" min="0" inputmode="decimal" placeholder="150" value="'+esc(z.min===""?"":z.min)+'"></div>'+
    '<div><label class="f">Teslimat (₺)</label><input class="zf" type="number" min="0" inputmode="decimal" placeholder="20" value="'+esc(z.fee===""?"":z.fee)+'"></div>'+
    '<button class="ib" onclick="this.closest(\'.zr\').remove()" aria-label="Sil">✕</button></div>';
}

function znAdd(){$("zns").insertAdjacentHTML("beforeend",znRow({km:"",min:"",fee:""}))}

function znHtml(c){
  var Z=(Array.isArray(c.zones)?c.zones:[]).slice().sort(function(a,b){return a.km-b.km});
  return '<h4 style="margin-top:20px">Mesafeye göre teslimat ve minimum sepet</h4>'+
    '<div class="hint">Müşterinin adresi dükkana hangi mesafe aralığındaysa o satırdaki minimum sepet ve teslimat ücreti geçerli olur (örn. 3 km’ye kadar min. 150 ₺, teslimat 20 ₺). Satır eklemezseniz yukarıdaki sabit değerler kullanılır. Dükkan konumu gereklidir.</div>'+
    '<div id="zns">'+Z.map(znRow).join("")+'</div><button class="sm" style="margin-top:8px" onclick="znAdd()">＋ Mesafe aralığı ekle</button>'+
    '<label class="f">Sepet minimumun altında kalırsa</label><select id="smm"><option value="fill"'+(c.minMode==="block"?'':' selected')+'>Siparişe izin ver, farkı teslimat ücretine ekle</option><option value="block"'+(c.minMode==="block"?' selected':'')+'>Siparişi engelle</option></select>'+
    '<div class="hint" style="margin-top:6px">Örnek: minimum 200 ₺ ve sepet 170 ₺ ise “farkı ekle” seçeneğinde müşteri 30 ₺ fark + teslimat ücretini öder; müşteriye de bu fark önceden gösterilir.</div>';
}

function shopHtml(){
  var c=CFG;
  var days=c.hours.map(function(h){var cl=!h[1];return '<div class="xr hrow'+(cl?' off':'')+'"><div class="hrt"><b>'+esc(h[0])+'</b><label class="hcl"><small>Kapalı</small><span class="sw cl"><input type="checkbox" class="hx"'+(cl?' checked':'')+' onchange="this.closest(\'.xr\').classList.toggle(\'off\',this.checked)"><i></i></span></label></div><div class="hrm"><input class="ho" type="time" value="'+esc(h[1]||"10:00")+'"><input class="hc" type="time" value="'+esc(h[2]||"22:00")+'"></div></div>'}).join("");
  var soc=SOC.map(function(o){return '<label class="f">'+o[2]+' '+o[1]+'</label><input id="soc_'+o[0]+'" value="'+esc(c[o[0]]||"")+'" placeholder="'+o[3]+'" autocapitalize="off" autocomplete="off">'}).join("");
  return '<div class="fh" style="margin-top:14px"><h3>Dükkan bilgileri</h3></div>'+
  '<div class="fc"><h4>Genel</h4><label class="f">Dükkan adı</label><input id="sn" value="'+esc(c.shop)+'">'+
    '<label class="f">Logo (isteğe bağlı)</label><div class="lgz" id="lgz"></div><input type="file" id="lgfi" accept="image/*" style="display:none" onchange="lgPick(this.files[0])"></div>'+
  '<div class="fc"><h4>Hakkımızda</h4><div class="hint">Müşteriler üst alandaki ⓘ düğmesinde görür. Hikayenizi, ustalığınızı, kullandığınız malzemeleri yazın.</div>'+
    '<textarea id="sab" rows="6" placeholder="Örn. 1998’den beri aynı lezzet…" style="margin-top:8px">'+esc(c.about)+'</textarea></div>'+
  '<div class="fc"><h4>İletişim</h4>'+
    '<label class="f">WhatsApp sipariş numarası (örn. 905321234567 ya da 0532 123 45 67)</label><input id="sph" type="tel" value="'+esc(c.phone)+'">'+
    '<label class="f">Telefon (müşterilere gösterilir)</label><input id="stl" type="tel" value="'+esc(c.tel)+'">'+
    '<label class="f">E-posta (isteğe bağlı)</label><input id="sml" type="email" value="'+esc(c.email||"")+'" autocapitalize="off">'+
    '<label class="f">Adres</label><input id="sad" value="'+esc(c.addr)+'"></div>'+
  '<div class="fc"><h4>Sosyal medya</h4><div class="hint">Doldurduklarınız müşterilere buton olarak görünür; boş bıraktıklarınız gizlenir. Kullanıcı adı ya da tam bağlantı yazabilirsiniz.</div>'+soc+'</div>'+
  '<div class="fc"><h4>Teslimat ve ödeme</h4>'+
    '<label class="f">Teslimat bölgesi</label><input id="sar" value="'+esc(c.area)+'">'+
    '<label class="f">Ödeme yöntemleri</label><input id="spy" value="'+esc(c.pay)+'">'+
    '<div class="g2"><div><label class="f">Teslimat ücreti (₺)</label><input id="sfe" type="number" min="0" value="'+(+c.fee||0)+'"></div><div><label class="f">Minimum sepet (₺)</label><input id="smn" type="number" min="0" value="'+(+c.min||0)+'"></div></div>'+znHtml(c)+'</div>'+
  '<div class="fc"><h4>Teslimat alanı (mesafe sınırı)</h4><div class="hint">Dükkan konumunu ve en fazla teslimat mesafesini belirleyin. Müşterinin adresi bu mesafeden uzaksa “kapsama alanı dışında” uyarısı alır ve sipariş veremez. Mesafe kuş uçuşu hesaplanır.</div>'+
    '<div class="g2"><div><label class="f">Enlem</label><input id="slat" inputmode="decimal" value="'+esc(c.lat==null?"":c.lat)+'"></div><div><label class="f">Boylam</label><input id="slng" inputmode="decimal" value="'+esc(c.lng==null?"":c.lng)+'"></div></div>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="sm" onclick="shopGeo()">🔎 Adresten bul</button><button class="sm" onclick="shopGps()">📍 Şu anki konumum</button><button class="sm" onclick="shopMap()">🗺 Haritadan seç</button></div>'+
    '<div id="sgeo" style="font-size:13px;color:var(--mu);margin-top:6px"></div>'+
    '<label class="f">Teslimat yarıçapı (km) — 0 yazarsanız sınır olmaz</label><input id="skm" type="number" min="0" step="0.5" value="'+(+c.km||0)+'"></div>'+
  ordCfgHtml(c)+ckCfgHtml(c)+'<div class="fc"><h4>Çalışma saatleri</h4><label class="swr" style="margin:10px 0 4px"><span>Saatler dışında otomatik kapat<small>Kapanış saatinde müşteriler sepete ekleyemez ve sipariş veremez; “kapalıyız” bilgisi görür</small></span><span class="sw"><input type="checkbox" id="sah"'+(c.autoHrs===false?'':' checked')+'><i></i></span></label><div id="hrs">'+days+'</div><button class="sm" style="margin-top:10px" onclick="hrsAll()">Pazartesi saatlerini tüm günlere uygula</button></div>'+
  '<div class="fc"><h4>Sipariş kapalıyken</h4><label class="f">Müşteriye gösterilecek mesaj</label><input id="scm" placeholder="Yoğunluk nedeniyle şu an sipariş alamıyoruz." value="'+esc(c.msg||"")+'"></div>'+
  '<div class="fbar"><button class="btn" onclick="shopSave()"><span>Kaydet</span><span>✓</span></button></div>';
}

function lgDz(){var d=$("lgz");if(!d)return;d.innerHTML=(logoOk(SLOGO)?'<img class="logo" src="'+SLOGO+'" alt="">':'')+'<div class="dz" onclick="$(\'lgfi\').click()">'+(logoOk(SLOGO)?'Değiştir · <button class="admlink" onclick="event.stopPropagation();SLOGO=\'\';lgDz()">Kaldır</button>':'🖼️ Logo seç')+'</div>'}

async function lgPick(f){if(!f||f.type.indexOf("image/")!==0)return;SLOGO=await img2data(f,256);lgDz()}

function hrsAll(){
  var rs=document.querySelectorAll("#hrs .xr");if(!rs.length)return;var f=rs[0];
  [].forEach.call(rs,function(r,i){if(!i)return;r.querySelector(".ho").value=f.querySelector(".ho").value;r.querySelector(".hc").value=f.querySelector(".hc").value;var x=f.querySelector(".hx").checked;r.querySelector(".hx").checked=x;r.classList.toggle("off",x)});
}

async function shopGeo(){
  var a=$("sad").value.trim();if(!a){alert("Önce yukarıdaki Adres alanını doldurun.");return}
  $("sgeo").textContent="Aranıyor…";
  var pt=a.split(",").map(function(x){return x.trim()}).filter(Boolean),qs=[a];
  if(pt.length>2)qs.push(pt.slice(1).join(", "));
  if(pt.length>3)qs.push(pt.slice(-3).join(", "));
  var r=await geocode(qs,true);
  if(!r){$("sgeo").textContent="Adres bulunamadı. Daha sade yazın (mahalle, ilçe, il) ya da “Şu anki konumumu kullan”ı deneyin.";return}
  $("slat").value=r.lat.toFixed(6);$("slng").value=r.lng.toFixed(6);
  $("sgeo").textContent="Bulundu: "+r.lat.toFixed(5)+", "+r.lng.toFixed(5)+". “Haritada kontrol et” ile doğrulayıp Kaydet’e basın.";
}

function shopGps(){
  if(!navigator.geolocation){alert("Tarayıcınız konum özelliğini desteklemiyor.");return}
  $("sgeo").textContent="Konum alınıyor…";
  navigator.geolocation.getCurrentPosition(function(p){
    $("slat").value=p.coords.latitude.toFixed(6);$("slng").value=p.coords.longitude.toFixed(6);
    $("sgeo").textContent="Konum alındı. Dükkandayken yaptıysanız Kaydet’e basın.";
  },function(){$("sgeo").textContent="Konum alınamadı (izin verilmemiş olabilir).";},{enableHighAccuracy:true,timeout:15000});
}

function shopMap(){openMap("shop")}

function swRow(id,t,sm,on){return '<label class="swr" style="margin-top:12px"><span>'+t+'<small>'+sm+'</small></span><span class="sw"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><i></i></span></label>'}

function ordCfgHtml(c){
  var n=function(id,l,v,x){return '<div><label class="f">'+l+'</label><input id="'+id+'" type="number" min="0" inputmode="decimal" value="'+esc(v)+'" '+(x||"")+'></div>'};
  return '<div class="fc"><h4>Ücretsiz teslimat</h4><div class="hint">Sepet bu tutarı geçince teslimat ücreti alınmaz. Müşteri sepette “Ücretsiz teslimata ₺X kaldı” çubuğunu görür ve daha fazla ürün ekler. 0 yazarsanız kapalıdır.</div><div class="g2">'+n("sfr","Ücretsiz teslimat tutarı (₺)",+c.freeFrom||0)+'<div></div></div></div>'+
   '<div class="fc"><h4>Gel-al</h4>'+swRow("spk","Gel-al seçeneği","Müşteri siparişini dükkandan alabilir; teslimat ücreti ve mesafe sınırı uygulanmaz",c.pickup)+'<div class="g2">'+n("spd","Gel-al indirimi (%)",+c.pickDisc||0,'max="50"')+n("spm","Gel-al minimum sepet (₺)",+c.pickMin||0)+'</div></div>'+
   '<div class="fc"><h4>İleri tarihli ve toplu sipariş</h4>'+swRow("ssc","İleri tarihli sipariş","Müşteri gün ve saat seçer. Kapalıyken de bir sonraki açılış için sipariş alınır",c.sched)+'<div class="g2">'+n("ssl","En erken (dakika sonra)",+c.schedLead||0)+n("ssd","En fazla kaç gün sonrası",+c.schedDays||3,'max="14"')+'</div><div class="g2"><div><label class="f">Saat aralığı</label><select id="sss">'+[10,15,20,30,60].map(function(v){return '<option value="'+v+'"'+((+c.schedStep||15)===v?' selected':'')+'>'+v+' dk</option>'}).join("")+'</select></div>'+n("ssb","Kapanıştan en geç (dk önce)",+c.schedLast||0)+'</div>'+
   '<div class="hint" style="margin-top:10px">Toplu sipariş: sepette bu kadar veya daha fazla adet varsa “Hemen” seçilemez; müşteri aşağıdaki süre kadar önceden saat seçer. 0 yazarsanız kapalıdır.</div><div class="g2">'+n("sbq","Toplu sipariş adedi",+c.bulkQty||0)+n("sbl","Toplu için en erken (dk)",+c.bulkLead||120)+'</div></div>';
}

function readOrdCfg(){
  var g=function(i){return+String($(i).value).replace(",",".")||0};
  return{freeFrom:Math.max(0,g("sfr")),pickup:$("spk").checked,pickDisc:Math.min(50,Math.max(0,g("spd"))),pickMin:Math.max(0,g("spm")),sched:$("ssc").checked,schedLead:Math.max(0,Math.round(g("ssl"))),schedDays:Math.min(14,Math.max(1,Math.round(g("ssd"))||3)),schedStep:+$("sss").value||15,schedLast:Math.max(0,Math.round(g("ssb"))),bulkQty:Math.max(0,Math.round(g("sbq"))),bulkLead:Math.max(0,Math.round(g("sbl")))};
}

function ckSw(id,t,sm,on){return '<label class="swr" style="margin-top:12px"><span>'+t+'<small>'+sm+'</small></span><span class="sw"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+'><i></i></span></label>'}

function ckCfgHtml(c){
  return '<div class="fc"><h4>Çerez onayı</h4><div class="hint">Ziyaretçiye çerez ve yerel depolama onay penceresi gösterilir. Yönetici ekranında (/admin) hiç gösterilmez. <b>Uyarı:</b> Siteyi kullanmayı çerez kabulüne bağlamak (çerez duvarı), KVKK çerez rehberi kapsamında geçerli rıza sayılmayabilir; yalnızca zorunlu depolama kullanıyorsanız engellemeye gerek olmayabilir. Karar vermeden önce avukatınıza danışın.</div>'+
   ckSw("sck","Çerez onay penceresi göster","Kapalıysa pencere hiç çıkmaz",c.ckOn!==false)+
   ckSw("scb","Kabul etmeyenlerin siteyi kullanmasını engelle","Kapalıysa kabul etmeyenler siteyi kullanabilir; yalnızca Google Haritalar kapatılır (yedek harita kullanılır)",c.ckBlock!==false)+'</div>';
}

function readCkCfg(){return{ckOn:$("sck").checked,ckBlock:$("scb").checked}}

async function shopSave(){
  var g=function(i){return $(i).value.trim()};
  if(!g("sn")){alert("Dükkan adı boş olamaz.");return}
  var bad=false;
  var hours=[].map.call(document.querySelectorAll("#hrs .xr"),function(r,i){
    var x=r.querySelector(".hx").checked,o=r.querySelector(".ho").value,k=r.querySelector(".hc").value;
    if(!x&&(!o||!k))bad=true;
    return [CFG.hours[i][0],x?"":o,x?"":k]});
  if(bad){alert("Açık günler için açılış ve kapanış saatini girin.");return}
  var ph=normPhone(g("sph"));
  if(ph.length<11){alert("WhatsApp numarası geçersiz. Örnek: 905321234567");return}
  var la=g("slat").replace(",","."),ln=g("slng").replace(",","."),km=+g("skm").replace(",",".")||0;
  var hasLoc=la!==""&&ln!==""&&isFinite(la)&&isFinite(ln)&&Math.abs(+la)<=90&&Math.abs(+ln)<=180;
  if((la!==""||ln!=="")&&!hasLoc){alert("Enlem veya boylam geçersiz.");return}
  if(km>0&&!hasLoc){alert("Teslimat yarıçapı için dükkan konumu gerekli. “Yukarıdaki adresten bul” ya da “Şu anki konumumu kullan”ı kullanın.");return}
  for(var si=0;si<SOC.length;si++){var sv=g("soc_"+SOC[si][0]);if(sv&&!socUrl(SOC[si][0],sv)){alert(SOC[si][1]+" için geçerli bir kullanıcı adı ya da bağlantı yazın.");return}}
  var zones=[].map.call(document.querySelectorAll("#zns .zr"),function(r){var n=function(q){return+String(r.querySelector(q).value).replace(",",".")||0};return{km:n(".zk"),min:n(".zm"),fee:n(".zf")}}).filter(function(z){return z.km>0});
  if(zones.length&&!hasLoc){alert("Mesafe aralıkları için dükkan konumu gerekli. “Adresten bul” ya da “Şu anki konumum”u kullanın.");return}
  var c=Object.assign({},CFG,{lat:hasLoc?+la:null,lng:hasLoc?+ln:null,km:km,shop:g("sn"),phone:ph,tel:g("stl"),addr:g("sad"),about:g("sab"),area:g("sar"),pay:g("spy"),fee:+g("sfe")||0,min:+g("smn")||0,hours:hours,msg:g("scm"),email:g("sml"),logo:SLOGO,zones:zones,minMode:g("smm")==="block"?"block":"fill",autoHrs:$("sah").checked});
  Object.assign(c,readOrdCfg());
  Object.assign(c,readCkCfg());
  SOC.forEach(function(o){c[o[0]]=g("soc_"+o[0])});
  if(await saveShop(c))alert("Kaydedildi.");
}
