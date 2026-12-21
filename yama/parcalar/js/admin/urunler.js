/* Yönetici ürün yönetimi: liste, kategori, sıralama, ürün formu, seçenek grupları, görsel */
async function saveProd(r){
  if(DB){try{await ensureSeed();var d=Object.assign({},r);delete d.id;delete d.ex;delete d.opt;await DB.doc("products/"+r.id).set(d);return true}
    catch(e){alert("Kaydedilemedi. Ürünleri değiştirmek için sayfanın sahibi/editörü olarak giriş yapmış olmanız gerekir.");return false}}
  var i=PRODS.findIndex(function(x){return x.id===r.id});if(i<0)PRODS.push(r);else PRODS[i]=r;
  try{localStorage.setItem("prods",JSON.stringify(PRODS))}catch(e){alert("Tarayıcı depolama alanı doldu. Fotoğraf sayısını azaltın.")}
  build();return true;
}

async function delProd(id){
  if(!confirm("Bu ürün silinsin mi?"))return;
  if(DB){try{await ensureSeed();await DB.doc("products/"+id).delete()}catch(e){alert("Silinemedi (yetki).")}return}
  PRODS=PRODS.filter(function(x){return x.id!==id});try{localStorage.setItem("prods",JSON.stringify(PRODS))}catch(e){}build();
}

async function setPrice(id,v){var r=PRODS.find(function(x){return x.id===id});if(r)await saveProd(Object.assign({},r,{p:+v||0}))}

function setPF(v){PF=v;admDraw()}

function soldN(){return PRODS.filter(function(p){return p.soldout}).length}

function swHtml(on,fn){return '<span class="sw"><input type="checkbox"'+(on?' checked':'')+' onchange="'+fn+'"><i></i></span>'}

async function setSold(id,avail){var r=PRODS.find(function(x){return x.id===id});if(r)await saveProd(Object.assign({},r,{soldout:!avail}))}

async function openAllSold(){
  if(!confirm("Tükendi işaretli tüm ürünler tekrar satışa açılsın mı?"))return;
  await saveMany(PRODS.filter(function(p){return p.soldout}).map(function(p){return Object.assign({},p,{soldout:false})}));
}

function prodHtml(){
  if(FORM)return formHtml();
  var sn=soldN(),h='<div class="pt"><button class="btn" onclick="openForm()"><span>＋ Yeni ürün</span><span></span></button><button class="sm" onclick="catNew()">＋ Kategori</button></div>';
  h+='<div class="sum"><button class="chip'+(PF==="all"?' on':'')+'" onclick="setPF(\'all\')">Tümü ('+PRODS.length+')</button><button class="chip'+(PF==="so"?' on':'')+'" onclick="setPF(\'so\')">Tükenenler ('+sn+')</button>'+(sn?'<button class="chip" style="margin-left:auto" onclick="openAllSold()">Hepsini satışa aç</button>':'')+'</div>';
  h+='<div class="hint">💡 Bir ürün bitince sağındaki anahtarı kapatın; müşteriler “Tükendi” görür ve sipariş veremez. Hazır olunca tekrar açın.</div>';
  var shown=0;
  MENU.forEach(function(g,gi){
    var its=g.i.filter(function(r){return PF!=="so"||r.soldout});
    if(!its.length)return;shown++;
    h+='<div class="cat"><h2>'+esc(g.c)+' <small>'+its.length+'</small></h2>'+
      '<button class="ib" onclick="catMove('+gi+',-1)" aria-label="Yukarı">↑</button><button class="ib" onclick="catMove('+gi+',1)" aria-label="Aşağı">↓</button><button class="ib" onclick="catRen('+gi+')" aria-label="Adını değiştir">✎</button><button class="ib" onclick="catDel('+gi+')" aria-label="Kategoriyi sil">🗑</button></div>';
    its.forEach(function(r){var id=ja(r.id);
      h+='<div class="pc'+(r.soldout?' so':'')+'"><div class="em" onclick="openForm(\''+id+'\')">'+(r.img?'<img src="'+esc(r.img)+'" alt="">':esc(r.e))+'</div>'+
        '<div class="pi" onclick="openForm(\''+id+'\')"><b>'+esc(r.n)+'</b><span class="pp">'+tl(+r.p||0)+(r.d?' · '+esc(r.d):'')+'</span></div>'+
        '<div class="sc">'+swHtml(!r.soldout,"setSold(\x27"+id+"\x27,this.checked)")+'<small>'+(r.soldout?'Tükendi':'Satışta')+'</small></div>'+
        '<div class="mv"><button class="ib" onclick="prodMove(\''+id+'\',-1)" aria-label="Yukarı">↑</button><button class="ib" onclick="prodMove(\''+id+'\',1)" aria-label="Aşağı">↓</button></div></div>'});
  });
  if(!shown)h+='<p style="color:var(--mu);text-align:center;margin:30px 0">'+(PF==="so"?'Şu an tükenen ürün yok 🎉':'Henüz ürün yok.')+'</p>';
  return h;
}

/* --- Toplu kayıt / silme / sıralama / kategori işlemleri --- */
async function saveMany(arr){
  if(!arr.length)return true;
  if(DB){try{await ensureSeed();
      var ws=arr.map(function(r){var d=Object.assign({},r),id=d.id;delete d.id;delete d.ex;delete d.opt;return [id,d]});
      if(DB.batch){var b=DB.batch();ws.forEach(function(w){b.set(DB.doc("products/"+w[0]),w[1])});await b.commit()}
      else await Promise.all(ws.map(function(w){return DB.doc("products/"+w[0]).set(w[1])}));
      return true}
    catch(e){alert("Kaydedilemedi ["+((e&&e.code)||e)+"]");return false}}
  arr.forEach(function(r){var i=PRODS.findIndex(function(x){return x.id===r.id});if(i<0)PRODS.push(r);else PRODS[i]=r});
  try{localStorage.setItem("prods",JSON.stringify(PRODS))}catch(e){alert("Tarayıcı depolama alanı doldu.")}
  build();return true;
}

async function delMany(ids){
  if(DB){try{await ensureSeed();
      if(DB.batch){var b=DB.batch();ids.forEach(function(id){b.delete(DB.doc("products/"+id))});await b.commit()}
      else await Promise.all(ids.map(function(id){return DB.doc("products/"+id).delete()}));
    }catch(e){alert("Silinemedi ["+((e&&e.code)||e)+"]")}return}
  PRODS=PRODS.filter(function(x){return ids.indexOf(x.id)<0});
  try{localStorage.setItem("prods",JSON.stringify(PRODS))}catch(e){}
  build();
}

function groups(){
  var sd=PRODS.slice().sort(function(a,b){return (a.o||0)-(b.o||0)}),cs=[];
  sd.forEach(function(p){if(cs.indexOf(p.c)<0)cs.push(p.c)});
  return cs.map(function(c){return sd.filter(function(p){return p.c===c})});
}

function swap(a,i,j){if(j<0||j>=a.length)return false;var t=a[i];a[i]=a[j];a[j]=t;return true}

async function applyGroups(g){
  var k=0,ch=[];
  g.forEach(function(a){a.forEach(function(p){k++;if(p.o!==k)ch.push(Object.assign({},p,{o:k}))})});
  await saveMany(ch);
}

async function catMove(gi,d){var g=groups();if(swap(g,gi,gi+d))await applyGroups(g)}

async function prodMove(id,d){
  var g=groups();
  for(var a=0;a<g.length;a++){var i=g[a].findIndex(function(p){return p.id===id});
    if(i>=0){if(swap(g[a],i,i+d))await applyGroups(g);return}}
}

async function catRen(gi){
  var old=MENU[gi].c,n=prompt("Kategori adı:",old);if(n===null)return;n=n.trim();if(!n||n===old)return;
  await saveMany(PRODS.filter(function(p){return p.c===old}).map(function(p){return Object.assign({},p,{c:n})}));
}

async function catDel(gi){
  var c=MENU[gi].c,ids=PRODS.filter(function(p){return p.c===c}).map(function(p){return p.id});
  if(!confirm("“"+c+"” kategorisi ve içindeki "+ids.length+" ürün silinsin mi?"))return;
  await delMany(ids);
}

function catNew(){
  var n=prompt("Yeni kategori adı:");if(!n||!n.trim())return;
  openForm();FORM.c=n.trim();admDraw();
}

async function setName(id,v){
  var r=PRODS.find(function(x){return x.id===id});v=String(v||"").trim();
  if(!r)return;if(!v){admDraw();return}
  await saveProd(Object.assign({},r,{n:v}));
}

/* --- Ürün formu --- */
function openForm(id){
  var r=id?PRODS.find(function(x){return x.id===id}):null;
  FORM=r?Object.assign({},r):{id:"p"+Date.now(),c:"",n:"",d:"",p:0,e:"🍽️",img:"",rm:[],exs:"",opts:[],soldout:false,o:Math.max.apply(null,PRODS.map(function(x){return x.o||0}).concat(0))+1};
  FEX=parseEx(FORM.exs);FRM=(FORM.rm||[]).slice();FOPT=JSON.parse(JSON.stringify(normOpts(FORM)));
  FIMG=FORM.img||"";admDraw();
}

function formSync(){
  if(!FORM||!$("fn"))return;
  FORM.n=$("fn").value;FORM.c=$("fc").value;FORM.d=$("fd").value;FORM.p=+$("fp").value||0;FORM.e=$("fe").value;if($("fold"))FORM.old=+$("fold").value||0;if($("fup"))FORM.up=!!$("fup").checked;FOPT=[].map.call(document.querySelectorAll("#opr .og"),function(b){return{t:b.querySelector(".gt").value,m:+b.querySelector(".gm").value,c:[].map.call(b.querySelectorAll(".xr"),function(r){var n=r.querySelector(".cn");return n?{n:n.value,p:+r.querySelector(".cp").value||0}:null}).filter(Boolean)}});FORM.soldout=!$("fso").checked;
  FEX=[].map.call(document.querySelectorAll("#exr .xr"),function(r){return [r.querySelector(".xn").value,+r.querySelector(".xp").value||0]});
  FRM=[].map.call(document.querySelectorAll("#rmr .xr"),function(r){return r.querySelector(".rn").value});
}

function exAdd(){formSync();FEX.push(["",0]);admDraw()}

function exDel(i){formSync();FEX.splice(i,1);admDraw()}

function rmAdd(){formSync();FRM.push("");admDraw()}

function rmDel(i){formSync();FRM.splice(i,1);admDraw()}

function normOpts(r){
  var a=Array.isArray(r.opts)?r.opts:(r.por?[OPRESET.por]:[]);
  return a.map(function(g){return{t:String(g.t||"").trim(),m:g.m?1:0,c:(g.c||[]).map(function(c){return Array.isArray(c)?{n:String(c[0]||"").trim(),p:+c[1]||0}:{n:String(c.n||"").trim(),p:+c.p||0}}).filter(function(c){return c.n})}}).filter(function(g){return g.t&&g.c.length});
}

function ogAdd(k){formSync();FOPT.push(k&&OPRESET[k]?JSON.parse(JSON.stringify(OPRESET[k])):{t:"",m:0,c:[{n:"",p:0},{n:"",p:0}]});admDraw()}

function ogDel(i){formSync();FOPT.splice(i,1);admDraw()}

function ocAdd(i){formSync();FOPT[i].c.push({n:"",p:0});admDraw()}

function ocDel(i,k){formSync();FOPT[i].c.splice(k,1);admDraw()}

function ogHtml(){
  return FOPT.map(function(g,i){
    var cs=g.c.map(function(c,k){return '<div class="xr"><input class="cn" placeholder="Seçenek (ör. 1,5 porsiyon)" value="'+esc(c.n)+'"><input class="cp xp" type="number" placeholder="+₺" value="'+(+c.p||0)+'"><button class="ib" onclick="ocDel('+i+','+k+')" aria-label="Sil">✕</button></div>'}).join("");
    return '<div class="og"><div class="xr"><input class="gt" placeholder="Grup adı (ör. Porsiyon, Boyut, Acı)" value="'+esc(g.t)+'" style="font-weight:600"><button class="ib" onclick="ogDel('+i+')" aria-label="Grubu sil">🗑</button></div>'+
      '<select class="gm"><option value="0"'+(g.m?'':' selected')+'>Tek seçim (biri seçilir, ilki varsayılan)</option><option value="1"'+(g.m?' selected':'')+'>Çoklu seçim (isteğe bağlı)</option></select>'+cs+
      '<button class="sm" onclick="ocAdd('+i+')">＋ Seçenek ekle</button></div>';
  }).join("");
}

function formHtml(){
  var f=FORM,isNew=!PRODS.some(function(x){return x.id===f.id});
  var cats=MENU.map(function(g,i){return '<button class="pkb" onclick="$(\'fc\').value=MENU['+i+'].c">'+esc(g.c)+'</button>'}).join("");
  var ex=FEX.map(function(e,i){return '<div class="xr"><input class="xn" placeholder="Ekstra adı (ör. Kaşar peyniri)" value="'+esc(e[0])+'"><input class="xp" type="number" min="0" placeholder="₺" value="'+(+e[1]||0)+'"><button class="ib" onclick="exDel('+i+')" aria-label="Sil">✕</button></div>'}).join("");
  var rm=FRM.map(function(e,i){return '<div class="xr"><input class="rn" placeholder="Malzeme adı (ör. Domates sos)" value="'+esc(e)+'"><button class="ib" onclick="rmDel('+i+')" aria-label="Sil">✕</button></div>'}).join("");
  return '<div class="fh"><button class="ib" style="font-size:20px" onclick="FORM=null;admDraw()" aria-label="Geri">←</button><h3>'+(isNew?'Yeni ürün':'Ürünü düzenle')+'</h3></div>'+
  '<div class="fc"><div class="dz" id="dz" ondragover="dzOver(event,true)" ondragleave="dzOver(event,false)" ondrop="dzDrop(event)" onclick="$(\'fi\').click()"></div><input type="file" id="fi" accept="image/*" style="display:none" onchange="pick(this.files[0])"></div>'+
  '<div class="fc"><h4>Temel bilgiler</h4>'+
    '<label class="f">Ürün adı</label><input id="fn" value="'+esc(f.n)+'" placeholder="Örn. Tavuk Döner Dürüm">'+
    '<label class="f">Kategori</label><input id="fc" value="'+esc(f.c)+'" placeholder="Seçin ya da yeni yazın">'+(cats?'<div class="pk">'+cats+'</div>':'')+
    '<label class="f">Açıklama</label><textarea id="fd" rows="2" placeholder="Müşterinin göreceği kısa açıklama">'+esc(f.d)+'</textarea>'+
    '<div class="g2"><div><label class="f">Fiyat</label><div class="money"><input id="fp" type="number" inputmode="decimal" value="'+(+f.p||0)+'"></div></div><div><label class="f">Simge (fotoğraf yoksa)</label><input id="fe" value="'+esc(f.e)+'"></div></div>'+
    '<div class="g2"><div><label class="f">Eski fiyat <span style="font-weight:400">(üstü çizili, isteğe bağlı)</span></label><div class="money"><input id="fold" type="number" inputmode="decimal" placeholder="Örn. 280" value="'+(+f.old>0?+f.old:"")+'"></div></div><div></div></div>'+
    '<label class="swr" style="margin-top:12px"><span>Sepette “yanına ekle” olarak öner<small>Müşteri sepetini açınca bu ürün önerilir (içecek, yan ürün)</small></span><span class="sw"><input type="checkbox" id="fup"'+(f.up?' checked':'')+'><i></i></span></label>'+
  '</div>'+
  '<div class="fc"><h4>Seçenek grupları</h4><div class="hint">Müşteri sipariş verirken seçer: Porsiyon, Boyut, Acı seviyesi, Pişirme… Kendi grubunuzu ve seçeneklerinizi yazabilirsiniz; fiyat farkını “+₺” kutusuna girin.</div>'+
    '<div id="opr">'+ogHtml()+'</div>'+
    '<div class="pk"><button class="pkb" onclick="ogAdd(\'por\')">＋ Porsiyon</button><button class="pkb" onclick="ogAdd(\'boy\')">＋ Boyut</button><button class="pkb" onclick="ogAdd(\'aci\')">＋ Acı seviyesi</button><button class="pkb" onclick="ogAdd()">＋ Kendi grubum</button></div>'+
  '</div>'+
  '<div class="fc"><h4>Ekstralar ve malzemeler</h4>'+
    '<label class="f">Ekstralar <span style="font-weight:400">(müşteri ek ücretle ekler)</span></label><div id="exr">'+ex+'</div><button class="sm" onclick="exAdd()">＋ Ekstra ekle</button>'+
    '<label class="f">Çıkarılabilir malzemeler</label><div id="rmr">'+rm+'</div><button class="sm" onclick="rmAdd()">＋ Malzeme ekle</button>'+
  '</div>'+
  '<div class="fc"><label class="swr"><span>Satışta<small>Kapatırsanız müşteriler “Tükendi” görür</small></span><span class="sw"><input type="checkbox" id="fso"'+(f.soldout?'':' checked')+'><i></i></span></label></div>'+
  (isNew?'':'<button class="admlink" style="color:#dc2626;display:block;margin:6px auto 0" onclick="formDel()">Bu ürünü sil</button>')+
  '<div class="fbar"><button class="btn" onclick="formSave()"><span>Kaydet</span><span>✓</span></button><button class="sm" onclick="FORM=null;admDraw()">İptal</button></div>';
}

async function formDel(){
  if(!FORM||!confirm("Bu ürün silinsin mi?"))return;
  await delMany([FORM.id]);FORM=null;admDraw();
}

function dzOver(e,on){e.preventDefault();$("dz").classList.toggle("over",on)}

async function dzDrop(e){e.preventDefault();dzOver(e,false);var f=(e.dataTransfer.files||[])[0];if(f)await pick(f)}

async function pick(f){if(!f||f.type.indexOf("image/")!==0)return;FIMG=await img2data(f);dzDraw()}

function dzDraw(){$("dz").innerHTML=FIMG?'<img src="'+FIMG+'" alt=""><div style="margin-top:8px;font-size:12px">Değiştirmek için tıklayın · <button class="admlink" onclick="event.stopPropagation();FIMG=\'\';dzDraw()">Kaldır</button></div>':'<div style="font-size:28px">📷</div>Fotoğraf ekle<br><small>sürükleyip bırakın ya da tıklayın</small>'}

function img2data(f,mx,q){return new Promise(function(res){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,(mx||420)/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);var x2=c.getContext("2d");x2.fillStyle="#fff";x2.fillRect(0,0,c.width,c.height);x2.drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",q||.72))};im.onerror=function(){res("")};im.src=r.result};r.onerror=function(){res("")};r.readAsDataURL(f)})}

async function formSave(){
  formSync();var f=FORM,n=String(f.n).trim(),c=String(f.c).trim();
  if(!n||!c){alert("Ürün adı ve kategori gerekli.");return}
  f.n=n;f.c=c;f.d=String(f.d||"").trim();f.e=String(f.e||"").trim()||"🍽️";f.img=FIMG;
  f.exs=FEX.map(function(e){return [String(e[0]).replace(/[:\n]/g," ").trim(),+e[1]||0]}).filter(function(e){return e[0]}).map(function(e){return e[0]+":"+e[1]}).join("\n");
  f.rm=FRM.map(function(x){return String(x).trim()}).filter(Boolean);
  delete f.ex;delete f.opt;delete f.por;f.soldout=!!f.soldout;
  f.opts=FOPT.map(function(g){return{t:String(g.t).trim(),m:g.m?1:0,c:g.c.map(function(c){return{n:String(c.n).trim(),p:+c.p||0}}).filter(function(c){return c.n})}}).filter(function(g){return g.t&&g.c.length});
  if(await saveProd(f)){FORM=null;admDraw()}
}
