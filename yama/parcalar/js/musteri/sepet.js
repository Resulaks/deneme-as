/* Sepet: satırlar, adetler, adımlar, özet, ücretsiz teslimat çubuğu ve öneriler */
/* ---- Sepet ---- */
function sum(){var n=0,s=0;cart.forEach(function(l){n+=l.q;s+=l.u*l.q});return{n:n,s:s}}

function upd(){var t=sum();$("cnt").textContent=t.n?"🛒 "+t.n+" ürün":"🛒 Sepetiniz boş";$("bt").textContent=t.n?"Sepeti Gör · "+tl(t.s):"";$("cartb").classList.toggle("empty",!t.n)}

function det(l){var a=[];if(l.o){if(Array.isArray(l.o))l.o.forEach(function(t){a.push(t)});else a.push(l.o)}if(l.rm.length)a.push("Çıkar: "+l.rm.join(", "));if(l.ex.length)a.push("Ekstra: "+l.ex.join(", "));if(l.note)a.push("Not: "+l.note);return a}

function drawCart(){
  var h="";cart.forEach(function(l,i){var x=MENU[l.gi].i[l.xi],d=det(l);
    h+='<div class="ci"><div class="n"><b>'+esc(x.n)+'</b>'+(d.length?'<small>'+esc(d.join(" · "))+'</small>':'')+''+(x.soldout?'<span class="sold">⚠ Tükendi — lütfen sepetten çıkarın</span>':'<button class="sm" style="margin-top:6px" onclick="editLine('+i+')">✎ Düzenle</button>')+'</div><span class="q"><button onclick="chg('+i+',-1)">−</button>'+l.q+'<button onclick="chg('+i+',1)">+</button></span><b style="min-width:60px;text-align:right">'+tl(l.u*l.q)+'</b></div>'});
  $("cl").innerHTML=h?h+freeBarHtml()+suggHtml():'<p style="color:var(--mu)">Sepetiniz boş.</p>';
  drawTot();
  if(!cart.length)closeCart();
}

function editLine(i){
  if(isClosed()){closedMsg();return}
  var l=cart[i];if(!l)return;var x=MENU[l.gi].i[l.xi];
  var ix=function(a,names){return names.map(function(n){return a.indexOf(n)}).filter(function(k){return k>=0})};
  cur={gi:l.gi,xi:l.xi,rm:ix(x.rm,l.rm),ex:ix(x.ex.map(function(e){return e[0]}),l.ex),os:osFrom(x,l.o),note:l.note||"",q:l.q,edit:i};
  drawItem();$("ov1").style.display="flex";
}

function chg(i,d){if(isClosed()&&d>0)return;cart[i].q+=d;if(cart[i].q<=0)cart.splice(i,1);save();upd();drawCart()}

function soldLines(){return cart.filter(function(l){return MENU[l.gi]&&MENU[l.gi].i[l.xi]&&MENU[l.gi].i[l.xi].soldout}).map(function(l){return MENU[l.gi].i[l.xi].n})}

function soldWarn(){var a=soldLines();if(!a.length)return false;alert("Şu ürünler tükendi: "+a.join(", ")+". Lütfen sepetten çıkarıp devam edin.");showStep(1);drawCart();return true}

function openCart(){if(isClosed()){alert(closedText());return}showStep(1);drawCart();$("ov2").style.display="flex"}

function closeCart(){$("ov2").style.display="none"}

function showStep(n){
  $("cstep1").style.display=n===1?"block":"none";$("cstep2").style.display=n===2?"block":"none";
  if(n===2){
    if(!pickOn())ORDM.t="delivery";if(!schedOn())ORDM.when="now";else if(mustSched())ORDM.when="later";
    renderCform();renderSum2();renderCp();revalCp();payUI();lyFetch();
  }
  var sh=document.querySelector("#ov2 .sh");if(sh)sh.scrollTop=0;
}

function goPay(){
  if(isClosed()){alert(closedText());closeCart();return}
  var t=sum();if(!t.n)return;
  if(soldWarn())return;
  var pr=pricing(t.s);if(pr.block){alert("Minimum sipariş tutarı "+tl(pr.min)+(pr.z&&pr.km!=null?" ("+kmTxt(pr.km)+" km için)":"")+".");return}
  showStep(2);
}

function freeFrom(){return +(CFG&&CFG.freeFrom)||0}

function baseFee(){var p=pricing(0);if(zonesOn()&&p.km==null)return Math.max.apply(null,zonesList().map(function(z){return z.fee}));return p.fee}

function freeBarHtml(){
  var fr=freeFrom();if(!(fr>0)||isPick()||!(baseFee()>0))return"";
  var s=sum().s;
  return '<div class="frb"><div class="frt">'+(s>=fr?'🎉 <b>Teslimat ücretsiz!</b>':'🛵 Ücretsiz teslimata <b>'+tl(r2(fr-s))+'</b> kaldı')+'</div><div class="frp"><i style="width:'+Math.min(100,Math.round(s/fr*100))+'%"></i></div></div>';
}

function suggItems(){
  var inCart={},all=[];cart.forEach(function(l){inCart[l.pid]=1});
  MENU.forEach(function(g,gi){g.i.forEach(function(x,xi){if(!x.soldout&&!inCart[x.id])all.push({gi:gi,xi:xi,x:x})})});
  var fl=all.filter(function(a){return a.x.up});
  if(!fl.length)fl=all.filter(function(a){return /içecek|ayran|cacık|patates|salata|tatlı|yan lezzet/i.test(a.x.c+" "+a.x.n)});
  return fl.slice(0,3);
}

function suggHtml(){
  var a=suggItems();if(!a.length||isClosed())return"";
  return '<div class="sg"><b>➕ Yanına ekleyin</b><div class="sgr">'+a.map(function(o){return '<button class="sgi" onclick="quickAdd('+o.gi+','+o.xi+')"><span>'+esc(o.x.e)+'</span><b>'+esc(o.x.n)+'</b><small>'+tl(o.x.p)+'</small></button>'}).join("")+'</div></div>';
}

function quickAdd(gi,xi){
  var x=MENU[gi]&&MENU[gi].i[xi];if(!x||x.soldout)return;
  openItem(gi,xi);
  if(x.opts&&x.opts.length)return;
  addCur();
}

function discRows(c){
  var x="";
  if(c.cd>0)x+='<div class="row disc"><span>İndirim ('+esc(COUPON.code)+')</span><span>−'+tl(c.cd)+'</span></div>';
  if(c.pk>0)x+='<div class="row disc"><span>🏪 Gel-al indirimi (%'+(+CFG.pickDisc)+')</span><span>−'+tl(c.pk)+'</span></div>';
  if(c.pd>0)x+='<div class="row disc"><span>⭐ Puan indirimi ('+c.pts+' puan)</span><span>−'+tl(c.pd)+'</span></div>';
  return x;
}

function drawTot(){
  var c=calc();
  $("ex1").innerHTML=discRows(c);
  $("sub").textContent=tl(c.sub);
  $("fee").textContent=(c.fee?tl(c.fee):"Ücretsiz")+(c.fill>0?" + "+tl(c.fill)+" min. sepet farkı":"");
  $("ct").textContent=tl(c.total);
  var m=$("minmsg"),p=c.pr,loc=p.km!=null&&p.z?" ("+kmTxt(p.km)+" km için)":"";
  if(p.short>0){
    m.style.color=p.block?"#dc2626":"var(--mu)";
    m.textContent=p.block?"Minimum sipariş tutarı "+tl(p.min)+loc+". "+tl(p.short)+" daha ürün ekleyin.":"Minimum sepet "+tl(p.min)+loc+". "+tl(p.short)+" daha ürün eklerseniz fark ücreti ödemezsiniz.";
  }else m.textContent="";
}

function renderSum2(){
  var c=calc(),p=c.pr,h=cart.map(function(l){var x=MENU[l.gi].i[l.xi];return '<div class="row"><span>'+l.q+' × '+esc(x.n)+'</span><span>'+tl(l.u*l.q)+'</span></div>'}).join("");
  if(c.cd>0||c.pd>0||c.pk>0)h+='<div class="row"><span>Ara toplam</span><span>'+tl(c.sub)+'</span></div>'+discRows(c);
  h+='<div class="row"><span>'+(p.pk?'Gel-al':'Teslimat ücreti')+(p.z&&p.km!=null?' ('+kmTxt(p.km)+' km)':'')+'</span><span>'+(c.fee?tl(c.fee):"Ücretsiz")+'</span></div>';
  if(c.fill>0)h+='<div class="row"><span>Minimum sepet farkı (min. '+tl(p.min)+')</span><span>'+tl(c.fill)+'</span></div>';
  h+='<div class="row tot"><span>Toplam</span><span>'+tl(c.total)+'</span></div>';
  if(ORDM.when==="later"&&ORDM.at)h+='<div class="row"><span>⏰ Teslim zamanı</span><span>'+esc(atTxt(ORDM.at))+'</span></div>';
  if(p.short>0&&!p.block)h+='<div class="hint" style="margin-top:6px">💡 '+tl(p.short)+' daha ürün eklerseniz minimum sepet farkı ödemezsiniz.</div>';
  $("sum2").innerHTML=h;renderLy();
}

function cartClick(){if(!cart.length){toast("Sepetiniz boş. Menüden ürün ekleyin.");return}openCart()}
