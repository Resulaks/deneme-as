/* Dükkana uzaklık ve kapsama alanı */
function shopLoc(){var la=CFG&&CFG.lat,ln=CFG&&CFG.lng;return(la!=null&&ln!=null&&la!==""&&ln!==""&&isFinite(la)&&isFinite(ln))?{lat:+la,lng:+ln}:null}

function covOn(){return !!shopLoc()&&(+CFG.km>0)}

function distKm(a,b,c,d){var r=Math.PI/180,x=Math.sin((c-a)*r/2),y=Math.sin((d-b)*r/2),h=x*x+Math.cos(a*r)*Math.cos(c*r)*y*y;return 2*6371*Math.asin(Math.sqrt(h))}

function kmTxt(k){return (+k).toFixed(1).replace(".",",")}

function covInfo(){
  if(!covOn())return{state:"none"};
  if(ADDR.lat==null||ADDR.lng==null)return{state:VBUSY?"busy":(ADDR.nf?"nf":"unknown")};
  var sl=shopLoc(),km=distKm(sl.lat,sl.lng,+ADDR.lat,+ADDR.lng);
  return{state:km>+CFG.km?"out":"ok",km:km};
}

function covHtml(){
  var c=covInfo(),mx=kmTxt(+CFG.km||0);
  if(c.state==="out")return '<div class="cov out">⚠️ Kapsama alanı dışındasınız. Adresiniz dükkanımıza yaklaşık '+kmTxt(c.km)+' km uzaklıkta; teslimat alanımız en fazla '+mx+' km.</div>';
  if(c.state==="ok")return '<div class="cov ok">✅ Teslimat alanındasınız (dükkana yaklaşık '+kmTxt(c.km)+' km).</div>';
  if(c.state==="busy")return '<div class="cov unk">⏳ Adres kontrol ediliyor…</div>';
  if(c.state==="nf")return '<div class="cov unk">Adresiniz haritada bulunamadı. Daha doğru sonuç için “Konumumu kullan” düğmesini deneyin. Siparişiniz yine de verilebilir.</div>';
  if(c.state==="unknown")return '<div class="cov unk">Teslimat alanımız dükkandan en fazla '+mx+' km. Adresinizi yazın ya da “Konumumu kullan”a basın.<br><small>Mesafe için adresiniz '+(GKEY?'Google Haritalar':'OpenStreetMap')+'’a gönderilir; konumunuz yalnızca bu cihazda ve siparişte kullanılır.</small></div>';
  return "";
}

function covUI(){["a_cov","c_cov"].forEach(function(id){var e=$(id);if(e)e.innerHTML=covHtml()});pinUI();if($("cstep2")&&$("cstep2").style.display==="block")renderSum2()}

function pinUI(){["a_pin","c_pin"].forEach(function(id){var e=$(id);if(!e)return;
  e.innerHTML=(ADDR.lat!=null&&ADDR.src)?'📌 Konum işaretlendi · <a href="https://www.google.com/maps?q='+(+ADDR.lat)+','+(+ADDR.lng)+'" target="_blank" rel="noopener">Google Haritalar’da gör</a>':'<span style="color:var(--mu)">Konum henüz işaretlenmedi</span>'})}

/* ---- Konumdan adres + TAHMİNİ bina numarası ---- */
function normRoute(x){
  var S={sokak:1,"sokağı":1,sk:1,cadde:1,caddesi:1,cd:1,bulvar:1,"bulvarı":1,blv:1,sok:1,cad:1};
  return String(x||"").toLocaleLowerCase("tr").split(/[\s.,\-]+/).filter(function(t){return t&&!S[t]}).join("");
}

function mDist(a,b,c,d){var r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.sqrt(x*x+y*y)*6371000}

function numInt(s){var m=String(s).match(/\d+/);return m?+m[0]:NaN}
