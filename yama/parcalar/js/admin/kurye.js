/* Kurye yönetimi ve sipariş atama */
function courLocal(){try{COURS=JSON.parse(localStorage.getItem("couriers")||"[]")}catch(e){COURS=[]}}

function courRedraw(){
  if(!ADMIN||$("adm").style.display!=="block"||(tab!=="u"&&tab!=="o"))return;
  var a=document.activeElement;if(a&&a.closest&&a.closest("#courf"))return;
  admDraw();
}

function courWatch(){
  if(!AU||!DB||courUnsub)return;
  courUnsub=DB.collection("couriers").onSnapshot(function(s){
    COURERR="";COURS=s.docs.map(function(d){return d.data()}).sort(function(a,b){return(a.ts||0)-(b.ts||0)});courRedraw();
  },function(e){COURERR=(e&&e.code)||"hata";courRedraw()});
}

async function courWrite(c){
  if(AU&&DB){try{await DB.doc("couriers/"+c.id).set(c);return true}catch(e){alert("Kaydedilemedi ["+((e&&e.code)||e)+"]. Firestore kurallarında couriers bölümü yayında mı?");return false}}
  courLocal();var i=COURS.findIndex(function(x){return x.id===c.id});if(i<0)COURS.push(c);else COURS[i]=c;
  try{localStorage.setItem("couriers",JSON.stringify(COURS))}catch(e){}
  admDraw();return true;
}

async function courAdd(){
  var name=$("cun").value.trim(),ph=$("cuph").value.trim();
  if(!name){alert("Kurye adını yazın.");return}
  if(!waNum(ph)){alert("Geçerli bir telefon numarası yazın (örn. 0532 123 45 67). Sipariş detayları bu numaraya WhatsApp ile gönderilir.");return}
  var c={id:"c"+Date.now().toString(36),name:name,phone:ph,on:true,ts:Date.now()};
  if(await courWrite(c)){$("cun").value="";$("cuph").value=""}
}

async function courOn(id,on){var c=COURS.filter(function(x){return x.id===id})[0];if(c)await courWrite(Object.assign({},c,{on:on}))}

async function courDel(id){
  var c=COURS.filter(function(x){return x.id===id})[0];if(!c||!confirm(c.name+" kuryesi silinsin mi? Geçmiş siparişlerdeki kurye adı korunur."))return;
  if(AU&&DB){try{await DB.doc("couriers/"+id).delete()}catch(e){alert("Silinemedi (yetki).")}return}
  courLocal();COURS=COURS.filter(function(x){return x.id!==id});try{localStorage.setItem("couriers",JSON.stringify(COURS))}catch(e){}admDraw();
}

function courMsg(o){
  var L=[],t=new Date(o.ts).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"});
  L.push("*🛵 Yeni Teslimat – "+SHOP+"*");
  L.push("Sipariş #"+ordNo(o)+" · "+t);L.push("");
  L.push("👤 "+(o.name||""));L.push("📞 "+(o.phone||""));L.push("📍 "+(o.addr||""));
  if(o.lat!=null&&o.lng!=null&&isFinite(o.lat)&&isFinite(o.lng))L.push("🧭 Yol tarifi: https://www.google.com/maps/dir/?api=1&destination="+o.lat+","+o.lng);
  if(o.km!=null&&o.km!=="")L.push("📏 Mesafe: "+String(o.km).replace(".",",")+" km");
  L.push("");L.push("*Ürünler*");
  (o.items||[]).forEach(function(x){L.push("• "+x.q+" × "+x.n+((x.d&&x.d.length)?" ("+x.d.join(", ")+")":""))});
  if(o.note){L.push("");L.push("📝 Not: "+o.note)}
  L.push("");L.push("💳 Ödeme: "+(o.pay||""));L.push("💰 *Tahsil edilecek: "+tl(+o.total||0)+"*");
  return L.join("\n");
}

function courShare(i,cid){
  var o=ORD[i];if(!o)return;
  var c=COURS.filter(function(x){return x.id===(cid||o.cid)})[0];
  if(!c){alert("Kurye bulunamadı (silinmiş olabilir). Başka bir kurye atayın.");return}
  var n=waNum(c.phone);if(!n){alert("Kuryenin telefon numarası geçersiz.");return}
  window.open("https://wa.me/"+n+"?text="+encodeURIComponent(courMsg(o)),"_blank");
}

function ordAssign(i,cid){
  var o=ORD[i];if(!o||!cid)return;
  var c=COURS.filter(function(x){return x.id===cid})[0];if(!c)return;
  courShare(i,cid);
  var up={cid:c.id,cn:c.name,cAt:Date.now()};
  if(AU&&DB){DB.doc("orders/"+o.id).update(up).catch(function(){alert("Kurye ataması kaydedilemedi (yetki).")});return}
  ordWrite(o,function(l){return l.map(function(x){return x.id===o.id?Object.assign({},x,up):x})});
}

function courSel(o,i){
  var act=COURS.filter(function(c){return c.on!==false});
  if(o.status==="Teslim edildi"||o.status==="İptal")return"";
  var h='<select class="csel" aria-label="Kurye ata" onchange="ordAssign('+i+',this.value);this.value=\'\'"><option value="">🛵 '+(o.cid?'Kurye değiştir':'Kurye ata')+'</option>'+
    act.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>'}).join("")+'</select>';
  return act.length?h:'<span class="hint" style="margin:0">Kurye eklemek için Kuryeler sekmesine gidin.</span>';
}

function courHtml(){
  if(!(AU&&DB))courLocal();
  var h='<div class="fh" style="margin-top:6px"><h3>Kuryeler</h3></div><div class="hint">Kurye ekleyin; Siparişler sekmesinde her siparişe kurye atayabilirsiniz. Atama yapınca sipariş detayları (müşteri, adres, yol tarifi, ürünler, tahsil edilecek tutar) kuryenin WhatsApp’ında hazır mesaj olarak açılır, siz “Gönder”e basarsınız.</div>';
  if(COURERR)h+='<div class="cov out">Kuryeler okunamıyor ['+esc(COURERR)+']. Güncel firestore.rules dosyasını Firebase’de Publish ettiniz mi?</div>';
  h+='<div class="fc" id="courf"><h4>Yeni kurye</h4><label class="f">Ad Soyad</label><input id="cun" maxlength="40" placeholder="Örn. Ahmet Yılmaz" autocomplete="off"><label class="f">WhatsApp / telefon</label><input id="cuph" type="tel" inputmode="tel" placeholder="05xx xxx xx xx" autocomplete="off"><div style="margin-top:14px"><button class="btn" onclick="courAdd()"><span>Kurye ekle</span><span>＋</span></button></div></div>';
  h+='<div class="cat"><h2>Kuryeleriniz <small>'+COURS.length+'</small></h2></div>';
  if(!COURS.length)h+='<p style="color:var(--mu);text-align:center;margin:20px 0">Henüz kurye yok.</p>';
  var t0=sod(new Date()).getTime();
  COURS.forEach(function(c){
    var id=ja(c.id),done=ORD.filter(function(o){return o.cid===c.id&&o.status==="Teslim edildi"&&o.ts>=t0}).length,act=ORD.filter(function(o){return o.cid===c.id&&(o.status==="Hazırlanıyor"||o.status==="Yolda")}).length,on=c.on!==false;
    h+='<div class="pc'+(on?'':' so')+'"><div class="pi"><b>🛵 '+esc(c.name)+'</b><span class="pp">'+esc(c.phone)+'</span><span class="pp">Bugün '+done+' teslimat'+(act?' · '+act+' açık sipariş':'')+'</span></div>'+
      '<div class="sc">'+swHtml(on,"courOn(\x27"+id+"\x27,this.checked)")+'<small>'+(on?'Çalışıyor':'İzinli')+'</small></div><button class="ib" onclick="courDel(\''+id+'\')" aria-label="Sil">🗑</button></div>';
  });
  return h;
}
