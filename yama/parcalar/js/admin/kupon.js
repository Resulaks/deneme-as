/* Yönetici indirim kodu yönetimi */
async function cpWrite(o){
  if(AU&&DB){try{await DB.doc("coupons/"+o.code).set(o);return true}catch(e){alert("Kaydedilemedi ["+((e&&e.code)||e)+"]. Firestore kurallarına coupons bölümünü ekleyip Publish ettiniz mi?");return false}}
  cpLocal();var i=CPS.findIndex(function(x){return x.code===o.code});if(i<0)CPS.unshift(o);else CPS[i]=o;
  try{localStorage.setItem("coupons",JSON.stringify(CPS))}catch(e){}
  if(tab==="c")admDraw();return true;
}

function cpTypeUI(){var t=$("cpt").value;$("cpvl").textContent=t==="pct"?"İndirim oranı (%)":"İndirim tutarı (₺)"}

function cpRand(){var a="ABCDEFGHJKMNPQRSTUVWXYZ23456789",s="";for(var i=0;i<8;i++)s+=a.charAt(Math.floor(Math.random()*a.length));$("cpc").value=s}

function cpEdit(code){var c=CPS.filter(function(x){return x.code===code})[0];if(!c)return;CPE=Object.assign({edit:true},c);admDraw();$("adm").scrollTop=0}

function cpCancel(){CPE=null;admDraw()}

async function cpSave(){
  var code=normCode($("cpc").value),type=$("cpt").value,num=function(i){return+String($(i).value||"").replace(",",".")||0};
  var val=num("cpv"),min=num("cpm"),exp=$("cpe").value||"",edit=!!(CPE&&CPE.edit);
  if(code.length<3){alert("Kod en az 3 karakter olmalı (harf, rakam).");return}
  if(!(val>0)){alert("İndirim değerini girin.");return}
  if(type==="pct"&&val>100){alert("Yüzde 100’ü geçemez.");return}
  var old=CPS.filter(function(x){return x.code===code})[0];
  if(old&&!edit){alert("Bu kod zaten var. Listeden seçip düzenleyebilirsiniz.");return}
  var o={code:code,type:type,val:val,min:min,exp:exp,on:old?old.on!==false:true,ts:old?old.ts:Date.now()};
  if(await cpWrite(o)){CPE=null;admDraw()}
}

async function cpToggle(code,on){var c=CPS.filter(function(x){return x.code===code})[0];if(c)await cpWrite(Object.assign({},c,{on:on}))}

async function cpDel(code){
  if(!confirm(code+" kodu silinsin mi?"))return;
  if(AU&&DB){try{await DB.doc("coupons/"+code).delete()}catch(e){alert("Silinemedi (yetki).")}return}
  cpLocal();CPS=CPS.filter(function(x){return x.code!==code});try{localStorage.setItem("coupons",JSON.stringify(CPS))}catch(e){}admDraw();
}

function cpHtml(){
  if(!(AU&&DB))cpLocal();
  var e=CPE,edit=!!(e&&e.edit),f=e||{code:"",type:"pct",val:"",min:"",exp:""};
  var h='<div class="fh" style="margin-top:14px"><h3>İndirim kodları</h3></div><div class="hint">Müşteriler ödeme adımında kodu yazar; indirim ara toplamdan otomatik düşer. Yüzde seçerseniz tutar sepete göre hesaplanır.</div>';
  if(CPERR)h+='<div class="cov out">İndirim kodları okunamıyor ['+esc(CPERR)+']. Güncel firestore.rules dosyasını Firebase’de Publish ettiniz mi?</div>';
  h+='<div class="fc" id="cpf"><h4>'+(edit?'Kodu düzenle':'Yeni indirim kodu')+'</h4>'+
    '<label class="f">Kod</label><div class="cprow"><input id="cpc" class="mono" value="'+esc(f.code)+'"'+(edit?' readonly':'')+' placeholder="Örn. HOSGELDIN10" autocapitalize="characters" autocomplete="off">'+(edit?'':'<button class="sm" onclick="cpRand()">Rastgele</button>')+'</div>'+
    '<div class="g2"><div><label class="f">İndirim türü</label><select id="cpt" onchange="cpTypeUI()"><option value="pct"'+(f.type==="pct"?' selected':'')+'>Yüzde (%)</option><option value="amt"'+(f.type==="amt"?' selected':'')+'>Sabit tutar (₺)</option></select></div>'+
    '<div><label class="f" id="cpvl">'+(f.type==="pct"?'İndirim oranı (%)':'İndirim tutarı (₺)')+'</label><input id="cpv" type="number" inputmode="decimal" min="0" value="'+esc(f.val)+'"></div></div>'+
    '<div class="g2"><div><label class="f">Minimum sepet (₺, isteğe bağlı)</label><input id="cpm" type="number" inputmode="decimal" min="0" value="'+(+f.min>0?esc(f.min):'')+'"></div>'+
    '<div><label class="f">Bitiş tarihi (isteğe bağlı)</label><input id="cpe" type="date" value="'+esc(f.exp||"")+'"></div></div>'+
    '<div style="display:flex;gap:10px;margin-top:16px"><button class="btn" style="flex:1" onclick="cpSave()"><span>'+(edit?'Güncelle':'Kodu oluştur')+'</span><span>✓</span></button>'+(edit?'<button class="sm" onclick="cpCancel()">İptal</button>':'')+'</div></div>';
  h+='<div class="cat"><h2>Kodlarınız <small>'+CPS.length+'</small></h2></div>';
  if(!CPS.length)h+='<p style="color:var(--mu);text-align:center;margin:24px 0">Henüz indirim kodu yok.</p>';
  CPS.forEach(function(c){
    var id=esc(c.code),jd=ja(c.code),exp=c.exp&&new Date(c.exp+"T23:59:59")<new Date(),on=c.on!==false;
    h+='<div class="pc'+(on&&!exp?'':' so')+'"><div class="pi" onclick="cpEdit(\''+jd+'\')"><b class="mono">'+id+(exp?'<span class="tag">Süresi doldu</span>':'')+'</b><span class="pp">'+esc(cpDesc(c))+'</span></div>'+
      '<div class="sc">'+swHtml(on,"cpToggle(\x27"+jd+"\x27,this.checked)")+'<small>'+(on?'Aktif':'Kapalı')+'</small></div>'+
      '<button class="ib" onclick="cpDel(\''+jd+'\')" aria-label="Sil">🗑</button></div>';
  });
  return h;
}
