/* Yönetici sipariş listesi, durum değiştirme, iptal, fiyat uyarısı */
function stLabel(o){return(o&&o.typ==="pickup"&&o.status==="Yolda")?"Hazır":(o&&o.status)}

function modeBar(o){
  var h="";
  if(o.typ==="pickup")h+='<span class="mb pk">🏪 GEL-AL</span>';
  if(+o.at>0)h+='<span class="mb at">⏰ '+esc(o.atTxt||atTxt(+o.at))+(o.ack?' · onaylandı':'')+'</span>';
  return h?'<div class="mbs">'+h+'</div>':"";
}

function ordLive(o){
  if(o.status!=="Yeni")return false;
  if(+o.at>0&&o.ack)return +o.at-Date.now()<=36e5;
  return true;
}

function ordAck(i){
  var o=ORD[i];if(!o)return;
  var up={ack:true,ackAt:Date.now()};
  waNotify(o,"Onay");
  if(AU){DB.doc("orders/"+o.id).update(up).catch(function(){alert("İşlem yapılamadı (yetki).")});return}
  ordWrite(o,function(l){return l.map(function(x){return x.id===o.id?Object.assign({},x,up):x})});
}

async function ordNoReset(){
  if(!confirm("Sipariş numarası 0001’den yeniden başlasın mı? (Mevcut siparişlerin numarası değişmez.)"))return;
  if(AU&&DB){try{await DB.doc("counters/orders").set({n:0});toast("Bir sonraki sipariş 0001 olacak.")}catch(e){alert("Sıfırlanamadı (yetki).")}return}
  try{localStorage.setItem("orderNo","0")}catch(e){}toast("Bir sonraki sipariş 0001 olacak.");
}

function loadOrd(){if(!DB){try{ORD=JSON.parse(localStorage.getItem("orders")||"[]")}catch(e){ORD=[]}}}

function ordWatch(){
  if(!DB||ordUnsub)return;
  ordUnsub=DB.collection("orders").onSnapshot(function(s){
    var first=lastOrd===null;
    ORD=s.docs.map(function(d){return d.data()}).sort(function(x,y){return y.ts-x.ts});
    if(!first&&s.docChanges().some(function(c){return c.type==="added"}))beep();
    lastOrd=1;ORDERR="";
    if(ADMIN&&(tab==="o"||tab==="r")&&$("adm").style.display==="block")admDraw();
  },function(e){ORDERR=(e&&e.code)||"hata";if($("adm").style.display==="block")admDraw()});
}

function ordWrite(o,fn){
  try{localStorage.setItem("orders",JSON.stringify(fn(JSON.parse(localStorage.getItem("orders")||"[]"))))}catch(e){}
  admDraw();
}

function ordStatus(i,v){
  var o=ORD[i];if(!o)return;
  if(v==="Hazırlanıyor"&&PRN.auto)printOrder(o);
  if(v!=="İptal")waNotify(o,v);
  loyApply(o,v).catch(function(e){console.error(e);alert("Puan işlemi yapılamadı ["+((e&&e.code)||e)+"]. Sipariş durumu yine de güncellendi; Firestore kurallarında loyalty bölümü yayında mı?");return{}}).then(function(up){
    up=up||{};
    if(up.ptsShort)alert("Dikkat: Müşterinin puanı yetersizdi ("+up.ptsShort+" puan eksik). Sipariş kartında uyarı görünür.");
    if(AU){DB.doc("orders/"+o.id).update(Object.assign({status:v},up)).catch(function(){alert("İşlem yapılamadı (yetki).")});return}
    ordWrite(o,function(l){return l.map(function(x){return x.id===o.id?Object.assign({},x,{status:v},up):x})});
  });
}

function ordBtns(o,i){
  var s=o.status,h='<div class="ob">';
  if(s==="Yeni"&&+o.at>0&&!o.ack)h+='<button class="ab go" onclick="ordAck('+i+')">✅ Onayla · '+esc(o.atTxt||atTxt(+o.at))+'</button>';
  else if(s==="Yeni"&&+o.at>0)h+='<span class="ab cur">⏰ Onaylandı</span><button class="ab go" onclick="ordStatus('+i+',\'Hazırlanıyor\')">👨‍🍳 Hazırlamaya başla</button>';
  else if(s==="Yeni")h+='<button class="ab go" onclick="ordStatus('+i+',\'Hazırlanıyor\')">✅ Kabul et</button>';
  else if(s==="Hazırlanıyor")h+='<span class="ab cur">👨‍🍳 Hazırlanıyor</span><button class="ab go" onclick="ordStatus('+i+',\'Yolda\')">'+(o.typ==="pickup"?"🏪 Hazır":"🛵 Yolda")+'</button>';
  else if(s==="Yolda")h+='<span class="ab cur">'+(o.typ==="pickup"?"🏪 Hazır":"🛵 Yolda")+'</span><button class="ab go" onclick="ordStatus('+i+',\'Teslim edildi\')">✔ Teslim edildi</button>';
  else if(s==="Teslim edildi")h+='<span class="ab cur">✔ Teslim edildi</span>';
  else if(s==="İptal")h+='<span class="ab cur">⛔ İptal edildi</span>';
  if(o.typ!=="pickup")h+=courSel(o,i);
  if(o.cid&&s!=="İptal")h+='<button class="sm" onclick="courShare('+i+')">📤 Kuryeye gönder</button>';
  h+='<button class="sm" onclick="prnIdx('+i+')">🖨 Yazdır</button>';
  h+='<span class="sp"></span>';
  if(s==="Yeni"||s==="Hazırlanıyor"||s==="Yolda")h+='<button class="ab no" onclick="ordCancel('+i+')">İptal et</button>';
  else h+='<button class="sm" onclick="ordDel('+i+')">Sil</button>';
  return h+'</div>';
}

function ordCancel(i){
  var o=ORD[i];if(!o||!confirm("Sipariş iptal edilsin mi? Müşteriye WhatsApp ile iptal mesajı hazırlanacak."))return;
  var n=waNum(o.phone);
  if(n){var m="Merhaba "+(o.name||"")+", "+SHOP+" dükkanına verdiğiniz "+tl(+o.total||0)+" tutarındaki siparişiniz iptal edilmiştir. Anlayışınız için teşekkür ederiz.";window.open("https://wa.me/"+n+"?text="+encodeURIComponent(m),"_blank")}
  else alert("Müşteri telefonu geçersiz görünüyor, WhatsApp mesajı açılamadı. Sipariş yine de iptal edildi.");
  ordStatus(i,"İptal");
}

function ordDel(i){
  if(!confirm("Bu sipariş silinsin mi?"))return;var o=ORD[i];
  if(AU){DB.doc("orders/"+o.id).delete().catch(function(){alert("Silinemedi (yetki).")});return}
  ordWrite(o,function(l){return l.filter(function(x){return x.id!==o.id})})
}

function distRow(o){
  if(o.km==null&&o.cov!=="nf")return "";
  var mp=(o.lat!=null&&o.lng!=null&&isFinite(o.lat)&&isFinite(o.lng))?' · <a href="https://www.google.com/maps?q='+(+o.lat)+','+(+o.lng)+'" target="_blank" rel="noopener">Haritada aç</a>':'';
  return '<div class="ir"><b style="min-width:28px">📏</b><span>'+(o.km!=null?esc(String(o.km).replace(".",","))+' km':'Mesafe doğrulanamadı')+mp+'</span></div>';
}

function ordWarn(o){
  var w=[],sum=0;
  (o.items||[]).forEach(function(x){
    var q=+x.q||0,u=+x.u||0;sum+=q*u;
    if(!(q>0&&q<=99))w.push("adet geçersiz ("+x.q+")");
    var p=PRODS.filter(function(r){return r.n===x.n})[0];
    if(p&&u+.005<(+p.p||0))w.push(x.n+": birim fiyat "+tl(u)+" (katalog "+tl(+p.p||0)+")");
  });
  if(+o.sub>0&&Math.abs(sum-(+o.sub))>.01)w.push("ara toplam "+tl(+o.sub)+" ≠ kalemler "+tl(r2(sum)));
  if(+o.total<0)w.push("toplam eksi");
  return w.length?'<div class="cov out">⚠️ Fiyat uyuşmazlığı olabilir: '+esc(w.join("; "))+'. Onaylamadan önce kontrol edin.</div>':'';
}

function ordHtml(){
  var pp=notPanel()+prnPanel();
  if(!ORD.length)return pp+'<p style="color:var(--mu)">Henüz sipariş yok.</p>';
  return pp+ORD.map(function(o,i){
    return '<div class="oc"><div class="row"><b>#'+ordNo(o)+' · '+esc(o.name)+'</b><span class="bd">'+esc(stLabel(o))+'</span></div>'+modeBar(o)+'<small>'+new Date(o.ts).toLocaleString("tr-TR")+'</small>'+
    '<div style="margin:8px 0">'+(o.items||[]).map(function(x){return '<div class="row"><span>'+esc(x.q)+' x '+esc(x.n)+((x.d&&x.d.length)?'<small style="display:block">'+esc(x.d.join(" · "))+'</small>':'')+'</span><span>'+tl((+x.u||0)*(+x.q||0))+'</span></div>'}).join("")+'</div>'+
    (+o.pkd?'<div class="row" style="color:#15803d"><span>🏪 Gel-al indirimi</span><span>−'+tl(+o.pkd)+'</span></div>':'')+(o.disc?'<div class="row" style="color:#15803d"><span>İndirim ('+esc(o.coupon)+')</span><span>−'+tl(+o.disc)+'</span></div>':'')+(+o.ptsVal?'<div class="row" style="color:#15803d"><span>⭐ Puan indirimi ('+esc(o.pts)+' puan)</span><span>−'+tl(+o.ptsVal)+'</span></div>':'')+(+o.fill?'<div class="row"><span>Min. sepet farkı</span><span>'+tl(+o.fill)+'</span></div>':'')+(o.ptsShort?'<div class="cov out">⚠️ Müşterinin puanı yetersizdi ('+esc(o.ptsShort)+' puan eksik).</div>':'')+'<div class="row tot"><span>Toplam</span><span>'+tl(+o.total||0)+'</span></div>'+
    '<div class="ir"><b style="min-width:28px">📞</b><a href="tel:'+esc(String(o.phone).replace(/[^0-9+]/g,""))+'">'+esc(o.phone)+'</a></div>'+
    '<div class="ir"><b style="min-width:28px">📍</b><span>'+esc(o.addr)+'</span></div>'+distRow(o)+
    '<div class="ir"><b style="min-width:28px">💳</b><span>'+esc(o.pay)+'</span></div>'+(o.note?'<div class="ir"><b style="min-width:28px">📝</b><span>'+esc(o.note)+'</span></div>':'')+
    (o.cn?'<div class="ir"><b style="min-width:28px">🛵</b><span>Kurye: <b>'+esc(o.cn)+'</b>'+(o.cAt?' · '+esc(new Date(o.cAt).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})):'')+'</span></div>':'')+ordWarn(o)+ordBtns(o,i)+'</div>'}).join("");
}
