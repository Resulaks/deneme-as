/* Müşterinin sipariş takibi, geçmiş siparişler ve tekrar sipariş */
/* ===== SİPARİŞİ TEKRARLA ===== */
function rpItem(it){
  var gi=-1,xi=-1;
  MENU.forEach(function(g,a){g.i.forEach(function(x,b){if(gi<0&&x.n===it.n){gi=a;xi=b}})});
  if(gi<0)return{miss:it.n+" (menüde yok)"};
  var x=MENU[gi].i[xi];if(x.soldout)return{miss:it.n+" (tükendi)"};
  var labels=[],rm=[],ex=[],note="";
  (it.d||[]).forEach(function(t){
    if(t.indexOf("Çıkar: ")===0)rm=t.slice(7).split(", ");
    else if(t.indexOf("Ekstra: ")===0)ex=t.slice(8).split(", ");
    else if(t.indexOf("Not: ")===0)note=t.slice(5);
    else labels.push(t);
  });
  rm=rm.filter(function(n){return x.rm.indexOf(n)>=0});
  var exn=x.ex.map(function(e){return e[0]}),exi=ex.map(function(n){return exn.indexOf(n)}).filter(function(k){return k>=0});
  var os=osFrom(x,labels),u=x.p;
  x.opts.forEach(function(g,gi2){var s=os[gi2];if(g.m)s.forEach(function(k){u+=g.c[k].p});else if(g.c[s])u+=g.c[s].p});
  exi.forEach(function(k){u+=x.ex[k][1]});
  return{line:{gi:gi,xi:xi,pid:x.id,o:optLabels(x,os),rm:rm,ex:exi.map(function(k){return exn[k]}),note:note,u:u,q:Math.max(1,+it.q||1)}};
}

function rpAddr(m){
  var a=m.ad;
  if(a){
    var s=ADDRS.filter(function(x){return x.sok===a.sok&&x.bina===a.bina&&x.mah===a.mah&&((a.id&&x.id===a.id)||(x.lat!=null&&a.lat!=null&&Math.abs(x.lat-a.lat)<1e-6&&Math.abs(x.lng-a.lng)<1e-6))})[0];
    if(s){selAddr(s.id);return}
    ADDR=Object.assign({},BLANK,a);ADDR.nf=false;CURID=null;persistAddrs();updateChip();return;
  }
  var s2=ADDRS.filter(function(x){return String(m.addr||"").indexOf(addrLine(x))===0})[0];
  if(s2)selAddr(s2.id);
}

function repeatOrder(id){
  var m=MYO.filter(function(x){return x.id===id})[0];if(!m)return;
  if(isClosed()){alert(closedText());return}
  var lines=[],miss=[];
  (m.items||[]).forEach(function(it){var r=rpItem(it);if(r.line)lines.push(r.line);else miss.push(r.miss)});
  if(!lines.length){alert("Bu siparişteki ürünler şu an menüde yok ya da tükendi.");return}
  if(cart.length&&!confirm("Sepetinizdeki ürünler silinip bu sipariş sepete eklensin mi?"))return;
  cart=lines;COUPON=null;LYST.use=false;LYST.loaded=false;save();upd();
  rpAddr(m);closeOrders();
  if(miss.length)alert("Şu ürünler eklenemedi: "+miss.join(", ")+".");
  openCart();goPay();
  var base=String(m.pay||"").split(" (")[0];
  [].forEach.call(document.querySelectorAll("input[name=pay]"),function(e){if(e.value===base)e.checked=true});payUI();
  if($("cstep2").style.display==="block")toast("Önceki siparişiniz sepete eklendi. Kontrol edip siparişi gönderin.");
}

function myLoad(){try{MYO=JSON.parse(localStorage.getItem("myorders")||"[]")}catch(e){MYO=[]}}

function mySave(){try{localStorage.setItem("myorders",JSON.stringify(MYO.slice(0,60)))}catch(e){}}

function myOrderAdd(o,ad){
  if(ad){ad=Object.assign({},ad);delete ad.nf}
  MYO.unshift({id:o.id,no:o.no||0,ad:ad||null,ts:o.ts,status:o.status,total:o.total,sub:o.sub,fee:o.fee,typ:o.typ||"delivery",at:o.at||0,atTxt:o.atTxt||"",pkd:o.pkd||0,fill:o.fill||0,disc:o.disc||0,coupon:o.coupon||"",pts:o.pts||0,ptsVal:o.ptsVal||0,pay:o.pay,addr:o.addr,
    items:(o.items||[]).map(function(x){return{n:x.n,q:x.q,u:x.u,d:x.d||[]}})});
  try{localStorage.setItem("myph",o.phone||"")}catch(e){}
  mySave();trkWatch();trkRender();orbtn();
}

function trkText(s,m){
  if(m&&m.typ==="pickup"&&s==="Yolda")return"Siparişiniz hazır, gelip alabilirsiniz 🏪";
  if(m&&+m.at>0&&s==="Yeni")return m.ack?"Planlı siparişiniz onaylandı ✅ "+esc(m.atTxt||atTxt(+m.at))+" için hazırlanacak":"Planlı siparişiniz alındı ("+esc(m.atTxt||atTxt(+m.at))+"), onay bekleniyor";
  return trkMap(s)}

function trkMap(s){return{"Yeni":"Siparişiniz alındı, onay bekleniyor","Hazırlanıyor":"Siparişiniz hazırlanıyor 👨‍🍳","Yolda":"Siparişiniz yolda, birazdan kapınızda 🛵","Teslim edildi":"Teslim edildi — afiyet olsun! 🎉","İptal":"Siparişiniz iptal edildi"}[s]||s}

function stepHtml(m){
  var idx=-1;TRK_STEPS.forEach(function(x,i){if(x[0]===m.status)idx=i});
  if(m.status==="İptal")return"";
  return '<div class="trk-s">'+TRK_STEPS.map(function(x,i){return '<div class="'+(i<=idx?'on':'')+(i===idx?' cur':'')+'"><i>'+(i<=idx?x[2]:'')+'</i><span>'+(m.typ==="pickup"&&x[0]==="Yolda"?"Hazır":x[1])+'</span></div>'}).join("")+'</div>';
}

function trkRender(){
  var e=$("trk");if(!e)return;
  var now=Date.now(),L=MYO.filter(function(m){return !FINAL[m.status]||(m.just&&now-m.just<8000)}).slice(0,2);
  if(!L.length){e.style.display="none";e.innerHTML="";return}
  e.style.display="block";
  e.innerHTML=L.map(function(m){
    return '<div class="trk-c'+(m.status==="İptal"?' x':'')+'" onclick="openOrders()"><div class="trk-h"><b>Sipariş #'+ordNo(m)+'</b><span>'+tl(+m.total||0)+'</span></div><div class="trk-t">'+trkText(m.status,m)+'</div>'+(m.cn&&m.status==="Yolda"?'<small style="display:block;margin:-6px 0 8px;color:var(--mu)">🛵 Kuryeniz: '+esc(m.cn)+'</small>':'')+stepHtml(m)+(m.err?'<small style="color:var(--mu)">Durum şu an canlı güncellenemiyor.</small>':'')+'</div>';
  }).join("");
  if(L.some(function(m){return m.just}))setTimeout(trkRender,8200);
}

function myStatus(id,d){
  var m=MYO.filter(function(x){return x.id===id})[0];if(!m)return;
  var old=m.status;m.status=d.status;m.err=0;if(d.ptsEarn)m.ptsEarn=d.ptsEarn;if(d.cn)m.cn=d.cn;if(d.ack)m.ack=1;
  if(FINAL[d.status]){if(typeof MYU[id]==="function")MYU[id]();MYU[id]="done";if(old&&!FINAL[old])m.just=Date.now()}
  mySave();trkRender();orbtn();
  if($("ov6")&&$("ov6").style.display==="flex")ordsDraw();
}

function localPoll(){
  try{
    var a=JSON.parse(localStorage.getItem("orders")||"[]"),open=false;
    MYO.forEach(function(m){if(FINAL[m.status])return;open=true;var o=a.filter(function(x){return x.id===m.id})[0];if(o&&o.status!==m.status)myStatus(m.id,o)});
    if(!open&&MYP){clearInterval(MYP);MYP=null}
  }catch(e){}
}

function trkWatch(){
  var open=MYO.some(function(m){return !FINAL[m.status]});
  if(AU&&DB){
    if(MYP){clearInterval(MYP);MYP=null}
    MYO.forEach(function(m){
      if(FINAL[m.status]||MYU[m.id])return;
      MYU[m.id]=DB.doc("orders/"+m.id).onSnapshot(function(d){if(d.exists)myStatus(m.id,d.data())},function(){MYU[m.id]="err";m.err=1;trkRender()});
    });
  }else if(open&&!MYP)MYP=setInterval(localPoll,4000);
}

function orbtn(){
  var b=$("orbtn");if(!b)return;
  b.style.display="";
  b.innerHTML='🧾'+(MYO.some(function(m){return !FINAL[m.status]})?'<i></i>':'');
}

function openOrders(){ordsDraw();$("ov6").style.display="flex";lyCardLoad()}

function closeOrders(){$("ov6").style.display="none"}

function ordsDraw(){
  var h='<h3>🧾 Siparişlerim <button onclick="closeOrders()" aria-label="Kapat">×</button></h3>'+lyCardHtml();
  if(!MYO.length)h+='<p style="color:var(--mu);text-align:center;margin:30px 0">Henüz siparişiniz yok.<br><small>Verdiğiniz siparişler bu cihazda burada saklanır.</small></p>';
  MYO.forEach(function(m){
    var cls=m.status==="Teslim edildi"?'done':m.status==="İptal"?'bad':'act',d=new Date(m.ts);
    h+='<div class="ic"><div class="trk-h"><b>#'+ordNo(m)+' · '+esc(d.toLocaleString("tr-TR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}))+'</b><span class="stc '+cls+'">'+esc(m.typ==="pickup"&&m.status==="Yolda"?"Hazır":m.status)+'</span></div>'+(m.typ==="pickup"?'<small style="display:block;color:var(--mu)">🏪 Gel-al</small>':'')+(+m.at>0?'<small style="display:block;color:var(--mu)">⏰ '+esc(m.atTxt||atTxt(+m.at))+'</small>':'');
    if(!FINAL[m.status])h+='<div style="margin-top:10px">'+stepHtml(m)+'</div>';
    h+=(m.items||[]).map(function(x){return '<div class="ir" style="padding:5px 0"><b style="min-width:34px">'+esc(x.q)+' ×</b><span>'+esc(x.n)+((x.d&&x.d.length)?'<br><small style="color:var(--mu)">'+esc(x.d.join(" · "))+'</small>':'')+'</span></div>'}).join("");
    h+='<div class="hr" style="border-top:1px solid var(--br);margin:8px 0"></div>';
    if(+m.disc)h+='<div class="row disc"><span>İndirim'+(m.coupon?' ('+esc(m.coupon)+')':'')+'</span><span>−'+tl(+m.disc)+'</span></div>';
    if(+m.ptsVal)h+='<div class="row disc"><span>⭐ Puan indirimi ('+m.pts+' puan)</span><span>−'+tl(+m.ptsVal)+'</span></div>';
    if(+m.pkd)h+='<div class="row disc"><span>🏪 Gel-al indirimi</span><span>−'+tl(+m.pkd)+'</span></div>';
    if(+m.fill)h+='<div class="row"><span>Min. sepet farkı</span><span>'+tl(+m.fill)+'</span></div>';
    h+='<div class="row tot"><span>Toplam</span><span>'+tl(+m.total||0)+'</span></div>';
    if(m.ptsEarn)h+='<div class="hint" style="margin-top:6px">⭐ Bu siparişten +'+m.ptsEarn+' puan kazandınız.</div>';
    if(FINAL[m.status])h+='<button class="btn" style="margin-top:12px;padding:12px 16px;font-size:15px;justify-content:center" onclick="repeatOrder(\''+esc(m.id)+'\')">🔁 Tekrarla</button>';
    h+='</div>';
  });
  $("ords").innerHTML=h;
}
