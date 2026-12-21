/* Yönetici reklam/kampanya yönetimi */
async function saveAds(a){
  a=adNorm(a);
  if(JSON.stringify(a).length>900000){alert("Reklam fotoğraflarının toplam boyutu çok büyük. Bazı reklamları silin ya da daha küçük fotoğraflar kullanın.");return false}
  if(AU&&DB){try{await DB.doc("settings/ads").set(a)}catch(e){alert("Kaydedilemedi ["+((e&&e.code)||e)+"]. Firestore kurallarında settings bölümü yayında mı?");return false}}
  else{try{localStorage.setItem("ads",JSON.stringify(a))}catch(e){alert("Kaydedilemedi (tarayıcı depolaması dolu).");return false}}
  ADS=a;adsRender();
  if(ADMIN&&tab==="k"&&!ADF&&$("adm").style.display==="block")admDraw();
  return true;
}

/* --- Yönetici: Reklamlar sekmesi --- */
function adCfg(){saveAds(Object.assign({},ADS,{on:$("ado").checked,sec:Math.max(3,Math.min(15,Math.round(+$("adsec").value)||5))}))}

function adNew(){
  if(ADS.slides.length>=8){alert("En fazla 8 reklam ekleyebilirsiniz.");return}
  ADF={id:"a"+Date.now().toString(36),img:"",tag:"",title:"",text:"",btn:"",gc:"",bg:"#15803d",live:true,to:""};ADIMG="";admDraw();
}

function adEdit(id){var s=ADS.slides.filter(function(x){return x.id===id})[0];if(!s)return;ADF=Object.assign({},s);ADIMG=s.img;admDraw();$("adm").scrollTop=0}

function adMove(id,d){var a=ADS.slides.slice(),i=a.findIndex(function(x){return x.id===id}),j=i+d;if(i<0||j<0||j>=a.length)return;var t=a[i];a[i]=a[j];a[j]=t;saveAds(Object.assign({},ADS,{slides:a}))}

function adLive(id,on){saveAds(Object.assign({},ADS,{slides:ADS.slides.map(function(s){return s.id===id?Object.assign({},s,{live:on}):s})}))}

async function adDel(){
  if(!ADF||!confirm("Bu reklam silinsin mi?"))return;var id=ADF.id;
  if(await saveAds(Object.assign({},ADS,{slides:ADS.slides.filter(function(x){return x.id!==id})}))){ADF=null;admDraw()}
}

function adRead(){var g=function(i){return $(i).value.trim()};return{id:ADF.id,img:ADIMG,tag:g("adtg"),title:g("adti"),text:g("adtx"),btn:g("adbt"),gc:$("adg").value,bg:$("adbg").value,live:$("adl").checked,to:$("adto").value}}

function adPrev(){var e=$("adpv");if(!e)return;e.innerHTML=slideHtml(adRead(),true,-1)}

function adzDraw(){var d=$("adz");if(d)d.innerHTML=ADIMG?'Fotoğrafı değiştirmek için tıklayın · <button class="admlink" onclick="event.stopPropagation();ADIMG=\'\';adzDraw();adPrev()">Kaldır</button>':'<div style="font-size:28px">🖼️</div>Fotoğraf ekle<br><small>tıklayıp seçin</small>'}

async function adPick(f){if(!f||f.type.indexOf("image/")!==0)return;ADIMG=await img2data(f,1200,.72);adzDraw();adPrev()}

async function adSave(){
  var s=adRead();
  if(!s.img&&!s.title&&!s.text){alert("Fotoğraf ya da yazı ekleyin.");return}
  var a=ADS.slides.slice(),i=a.findIndex(function(x){return x.id===s.id});if(i<0)a.push(s);else a[i]=s;
  if(await saveAds(Object.assign({},ADS,{slides:a}))){ADF=null;admDraw()}
}

function adFormHtml(){
  var f=ADF,isNew=!ADS.slides.some(function(x){return x.id===f.id});
  var cats='<option value="">— Yok —</option>'+MENU.map(function(g){return '<option value="'+esc(g.c)+'"'+(g.c===f.gc?' selected':'')+'>'+esc(g.c)+'</option>'}).join("");
  return '<div class="fh"><button class="ib" style="font-size:20px" onclick="ADF=null;admDraw()" aria-label="Geri">←</button><h3>'+(isNew?'Yeni reklam':'Reklamı düzenle')+'</h3></div>'+
  '<div class="fc"><h4>Önizleme</h4><div class="ads adprev" style="display:block;margin:10px 0 0"><div id="adpv"></div></div></div>'+
  '<div class="fc"><h4>Fotoğraf</h4><div class="dz" id="adz" onclick="$(\'adfi\').click()"></div><input type="file" id="adfi" accept="image/*" style="display:none" onchange="adPick(this.files[0])">'+
    '<div class="hint" style="margin-top:8px">Yatay (örn. 1600×600) fotoğraf en iyi görünür. Fotoğraf yoksa renkli zemin kullanılır. Yazı okunsun diye fotoğrafın alt kısmı hafifçe koyulaştırılır.</div>'+
    '<label class="f">Zemin rengi (fotoğrafsızken)</label><input id="adbg" type="color" value="'+esc(f.bg)+'" oninput="adPrev()"></div>'+
  '<div class="fc"><h4>Yazılar</h4>'+
    '<label class="f">Etiket (isteğe bağlı, örn. KAMPANYA)</label><input id="adtg" maxlength="24" value="'+esc(f.tag)+'" oninput="adPrev()">'+
    '<label class="f">Başlık</label><input id="adti" maxlength="60" value="'+esc(f.title)+'" placeholder="Örn. 2 Dürüm + 2 Ayran 299 ₺" oninput="adPrev()">'+
    '<label class="f">Alt yazı</label><textarea id="adtx" rows="2" maxlength="110" placeholder="Örn. Hafta sonuna özel, sadece online siparişte" oninput="adPrev()">'+esc(f.text)+'</textarea>'+
    '<label class="f">Buton yazısı (isteğe bağlı)</label><input id="adbt" maxlength="22" value="'+esc(f.btn)+'" placeholder="Örn. Hemen sipariş ver" oninput="adPrev()">'+
    '<label class="f">Butona basınca gidilecek kategori</label><select id="adg">'+cats+'</select></div>'+
  '<div class="fc"><label class="swr"><span>Yayında<small>Kapatırsanız silmeden gizlenir</small></span><span class="sw"><input type="checkbox" id="adl"'+(f.live?' checked':'')+'><i></i></span></label>'+
    '<label class="f">Bitiş tarihi (isteğe bağlı)</label><input id="adto" type="date" value="'+esc(f.to)+'"><div class="hint" style="margin-top:6px">Bu tarihten sonra reklam kendiliğinden kalkar.</div></div>'+
  (isNew?'':'<button class="admlink" style="color:#dc2626;display:block;margin:6px auto 0" onclick="adDel()">Bu reklamı sil</button>')+
  '<div class="fbar"><button class="btn" onclick="adSave()"><span>Kaydet</span><span>✓</span></button><button class="sm" onclick="ADF=null;admDraw()">İptal</button></div>';
}

function adsHtml(){
  if(ADF)return adFormHtml();
  var today=dkey(new Date());
  var h='<div class="fh" style="margin-top:14px"><h3>Reklam / kampanya alanı</h3></div><div class="hint">Ana sayfanın en üstünde, kampanyalarınız sırayla otomatik döner. Müşteri parmağıyla kaydırabilir.</div>';
  h+='<div class="fc"><label class="swr"><span>Reklam alanını göster<small>Kapalıyken üstte yalnızca dükkan adı görünür</small></span><span class="sw"><input type="checkbox" id="ado"'+(ADS.on?' checked':'')+' onchange="adCfg()"><i></i></span></label>'+
    '<div class="g2"><div><label class="f">Geçiş süresi (saniye)</label><input id="adsec" type="number" min="3" max="15" value="'+ADS.sec+'" onchange="adCfg()"></div><div></div></div></div>';
  h+='<div class="pt"><button class="btn" onclick="adNew()"><span>＋ Yeni reklam</span><span></span></button></div>';
  if(!ADS.slides.length)h+='<p style="color:var(--mu);text-align:center;margin:24px 0">Henüz reklam yok. “Yeni reklam” ile ilk kampanyanızı ekleyin.</p>';
  ADS.slides.forEach(function(s){
    var id=ja(s.id),exp=s.to&&s.to<today,on=s.live&&!exp;
    h+='<div class="pc'+(on?'':' so')+'"><div class="em" style="width:84px;height:54px" onclick="adEdit(\''+id+'\')">'+(s.img?'<img src="'+esc(s.img)+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:10px">':'<span style="display:block;width:100%;height:100%;border-radius:10px;background:'+esc(s.bg)+'"></span>')+'</div>'+
      '<div class="pi" onclick="adEdit(\''+id+'\')"><b>'+esc(s.title||s.tag||"(Yazısız reklam)")+(exp?'<span class="tag">Süresi doldu</span>':'')+'</b><span class="pp">'+esc(s.text||(s.to?fmtDate(s.to)+" tarihine kadar":"Fotoğraflı reklam"))+'</span></div>'+
      '<div class="sc">'+swHtml(s.live,"adLive(\x27"+id+"\x27,this.checked)")+'<small>'+(s.live?'Yayında':'Gizli')+'</small></div>'+
      '<div class="mv"><button class="ib" onclick="adMove(\''+id+'\',-1)" aria-label="Yukarı">↑</button><button class="ib" onclick="adMove(\''+id+'\',1)" aria-label="Aşağı">↓</button></div></div>';
  });
  return h;
}
