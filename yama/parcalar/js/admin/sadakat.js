/* Yönetici sadakat puanı yönetimi */
async function loySave(){
  var n=function(i){return+String($(i).value).replace(",",".")||0};
  var a=loyNorm({on:$("lyon").checked,perOrder:n("lypo"),perHundred:n("lyph"),minUse:n("lymu"),ptVal:n("lypv"),maxPct:n("lymp"),days:n("lyds")});
  if(a.on&&a.perOrder===0&&a.perHundred===0){alert("Puan kazandırmak için “her sipariş” ya da “her ₺100” puanı girin.");return}
  if(AU&&DB){try{await DB.doc("settings/loyalty").set(a)}catch(e){alert("Kaydedilemedi ["+((e&&e.code)||e)+"]. Firestore kurallarında settings bölümü yayında mı?");return}}
  else{try{localStorage.setItem("loyalty_cfg",JSON.stringify(a))}catch(e){}}
  LOY=a;alert("Kaydedildi.");admDraw();
}

async function loyAdj(key){
  var v=prompt("Eklenecek puan (düşmek için eksi yazın, örn. -50):");if(v===null)return;
  var n=Math.round(+String(v).replace(",","."));if(!n){return}
  try{
    if(n>0)await loyTx(key,"",function(d){d.b.push({p:n,r:n,ts:Date.now(),exp:Date.now()+LOY.days*864e5,o:"manuel"});d.tot=(d.tot||0)+n});
    else await loyTx(key,"",function(d){loyConsume(d,-n)});
    if(!(AU&&DB))admDraw();
  }catch(e){alert("İşlem yapılamadı ["+((e&&e.code)||e)+"].")}
}

function loyHtml(){
  if(!(AU&&DB)){try{var all=JSON.parse(localStorage.getItem("loyalty")||"{}");LOYS=Object.keys(all).map(function(k){return all[k]})}catch(e){LOYS=[]}}
  var L=LOY,inp=function(id,l,v,st,mn){return '<div><label class="f">'+l+'</label><input id="'+id+'" type="number" inputmode="decimal" min="'+(mn||0)+'" step="'+(st||1)+'" value="'+v+'"></div>'};
  var h='<div class="fh" style="margin-top:14px"><h3>Sadakat puanı</h3></div><div class="hint">Müşteriler telefon numarasıyla puan biriktirir. Puan, siparişi <b>“Teslim edildi”</b> yaptığınızda hesaba eklenir; kullanılan puan siz siparişi kabul edince düşülür.</div>';
  h+='<div class="fc" id="loyf"><label class="swr"><span>Sadakat programı açık<small>Kapalıyken müşteriler puan görmez</small></span><span class="sw"><input type="checkbox" id="lyon"'+(L.on?' checked':'')+'><i></i></span></label>'+
    '<div class="g2">'+inp("lyph","Her ₺100 harcama için puan",L.perHundred,"0.5")+inp("lypo","Her sipariş için ek puan",L.perOrder)+'</div>'+
    '<div class="g2">'+inp("lymu","Kullanım için en az puan",L.minUse,1,1)+inp("lypv","1 puanın değeri (₺)",L.ptVal,"0.05","0.01")+'</div>'+
    '<div class="g2">'+inp("lymp","Siparişte en çok indirim (%)",L.maxPct,1,1)+inp("lyds","Puan geçerlilik süresi (gün)",L.days,1,1)+'</div>'+
    '<div class="hint" style="margin-top:10px">Örnek: ₺100’e 10 puan, 1 puan = ₺0,50 ise müşteri harcamasının %5’ini puan olarak geri kazanır. Puanlar geçerlilik süresi dolunca silinir; en eski puan önce kullanılır.</div>'+
    '<div style="margin-top:14px"><button class="btn" onclick="loySave()"><span>Kaydet</span><span>✓</span></button></div></div>';
  if(LOYERR)h+='<div class="cov out">Puan kayıtları okunamıyor ['+esc(LOYERR)+']. Güncel firestore.rules dosyasını Firebase’de Publish ettiniz mi?</div>';
  var rows=LOYS.map(function(d){var a=loyAvail(d);return{d:d,a:a}}).sort(function(x,y){return y.a.pts-x.a.pts});
  h+='<div class="cat"><h2>Müşteri puanları <small>'+rows.length+'</small></h2></div>';
  if(!rows.length)h+='<p style="color:var(--mu);text-align:center;margin:20px 0">Henüz puan kazanan müşteri yok.</p>';
  rows.forEach(function(r){
    var d=r.d,k=esc(d.ph);
    h+='<div class="pc"><div class="pi"><b>'+esc(d.name||"Müşteri")+' <span style="color:var(--mu);font-weight:400">0'+k+'</span></b><span class="pp">⭐ '+r.a.pts+' puan'+(r.a.soon?' · '+r.a.soon.r+' puan '+esc(fmtDate(dkey(new Date(r.a.soon.exp))))+' tarihinde bitiyor':'')+' · toplam kazanılan '+(d.tot||0)+'</span></div><button class="sm" onclick="loyAdj(\''+ja(d.ph)+'\')">± Puan</button></div>';
  });
  return h;
}
