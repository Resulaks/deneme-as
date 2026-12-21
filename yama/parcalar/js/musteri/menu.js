/* Ürün menüsü, kategori sekmeleri, ürün sayfası (seçenekler, ekstralar), ürün verisi ve önbellek */
function render(){
  var f=$("q").value.toLocaleLowerCase("tr"),h="",t="";
  MENU.forEach(function(g,gi){
    t+='<button onclick="$(\'g'+gi+'\').scrollIntoView({behavior:\'smooth\'})">'+esc(g.c)+'</button>';
    var rows="";
    g.i.forEach(function(x,xi){
      if(x.n.toLocaleLowerCase("tr").indexOf(f)<0)return;
      rows+='<div class="it'+(x.soldout?' so':'')+'"'+(x.soldout?'':' onclick="openItem('+gi+','+xi+')"')+'><div class="em">'+(x.img?'<img src="'+esc(x.img)+'" alt="" loading="lazy" decoding="async">':esc(x.e))+'</div><div class="in"><b>'+esc(x.n)+'</b><small>'+esc(x.d)+'</small><span class="pr">'+(+x.old>+x.p?'<s class="old">'+tl(+x.old)+'</s>':'')+tl(x.p)+'</span>'+(+x.old>+x.p?'<span class="svb">%'+Math.round((1-x.p/x.old)*100)+' avantaj</span>':'')+'</div>'+(x.soldout?'<span class="sob">Tükendi</span>':'<button class="add" aria-label="Seç">+</button>')+'</div>';
    });
    if(rows)h+='<h2 id="g'+gi+'">'+esc(g.c)+'</h2><div class="rows">'+rows+'</div>';
  });
  $("menu").innerHTML=h||((!PLOADED&&FBON()&&!MENU.length)?skelHtml():'<p style="color:var(--mu)">Ürün bulunamadı.</p>');
  $("tabs").innerHTML=t;
}

/* ---- Ürün detayı ---- */
function openItem(gi,xi){if(isClosed()){closedMsg();return}if(MENU[gi].i[xi].soldout)return;cur={gi:gi,xi:xi,rm:[],ex:[],os:defOs(MENU[gi].i[xi]),q:1,note:"",edit:-1};drawItem();$("ov1").style.display="flex"}

function closeItem(){$("ov1").style.display="none"}

function defOs(x){return x.opts.map(function(g){return g.m?[]:0})}

function osFrom(x,lab){
  var L=Array.isArray(lab)?lab:(lab?[lab]:[]);
  return x.opts.map(function(g){
    var has=function(c){return L.indexOf(g.t+": "+c.n)>=0||L.indexOf(c.n)>=0};
    if(g.m){var r=[];g.c.forEach(function(c,k){if(has(c))r.push(k)});return r}
    var k=-1;g.c.forEach(function(c,i){if(k<0&&has(c))k=i});return k<0?0:k;
  });
}

function optLabels(x,os){
  var a=[];
  x.opts.forEach(function(g,gi){
    if(g.m)os[gi].forEach(function(k){a.push(g.t+": "+g.c[k].n)});
    else if(g.c[os[gi]])a.push(g.t+": "+g.c[os[gi]].n);
  });
  return a;
}

function tgo(gi,k){var a=cur.os[gi],i=a.indexOf(k);if(i<0)a.push(k);else a.splice(i,1);upBtn()}

function unit(){var x=MENU[cur.gi].i[cur.xi],u=x.p;
  x.opts.forEach(function(g,gi){var s=cur.os[gi];if(g.m)s.forEach(function(k){u+=g.c[k].p});else if(g.c[s])u+=g.c[s].p});
  cur.ex.forEach(function(k){u+=x.ex[k][1]});return u}

function drawItem(){
  var x=MENU[cur.gi].i[cur.xi],h='<h3>'+esc(x.e)+' '+esc(x.n)+' <button onclick="closeItem()" aria-label="Kapat">×</button></h3>'+(x.img?'<img src="'+esc(x.img)+'" alt="" style="width:100%;max-height:200px;object-fit:cover;border-radius:12px;margin:6px 0">':'')+'<div style="color:var(--mu);font-size:13px">'+esc(x.d)+'</div>';
  x.opts.forEach(function(g,gi){
    h+='<h4>'+esc(g.t)+(g.m?' <span style="font-weight:400;color:var(--mu)">(isteğe bağlı)</span>':'')+'</h4>';
    g.c.forEach(function(c,k){
      var on=g.m?cur.os[gi].indexOf(k)>=0:cur.os[gi]===k;
      h+='<label class="op"><input type="'+(g.m?'checkbox':'radio')+'" name="og'+gi+'"'+(on?' checked':'')+' onchange="'+(g.m?'tgo('+gi+','+k+')':'cur.os['+gi+']='+k+';upBtn()')+'"><span>'+esc(c.n)+'</span><em>'+(c.p?'+'+tl(c.p):'')+'</em></label>'});
  });
  if(x.rm.length){h+='<h4>İçindekiler <span style="font-weight:400;color:var(--mu)">(istemediğinizin işaretini kaldırın)</span></h4>';
    x.rm.forEach(function(m,k){h+='<label class="op"><input type="checkbox"'+(cur.rm.indexOf(k)<0?' checked':'')+' onchange="tg(\'rm\','+k+')"><span>'+esc(m)+'</span></label>'})}
  if(x.ex.length){h+='<h4>Ekstralar</h4>';
    x.ex.forEach(function(m,k){h+='<label class="op"><input type="checkbox"'+(cur.ex.indexOf(k)>=0?' checked':'')+' onchange="tg(\'ex\','+k+')"><span>'+esc(m[0])+'</span><em>'+(m[1]?'+'+tl(m[1]):'Ücretsiz')+'</em></label>'})}
  h+='<h4>Ürün notu</h4><input id="inote" value="'+esc(cur.note||"")+'" placeholder="Örn. az pişmiş, bol soslu…">';
  h+='<div style="display:flex;gap:12px;align-items:center;margin-top:16px"><span class="q"><button onclick="qty(-1)">−</button><b id="iq">'+cur.q+'</b><button onclick="qty(1)">+</button></span><button class="btn" style="flex:1" onclick="addCur()"><span>'+(cur.edit>=0?"Güncelle":"Sepete Ekle")+'</span><span id="ib"></span></button></div>';
  $("item").innerHTML=h;upBtn();
}

function tg(w,k){var a=cur[w],i=a.indexOf(k);if(i<0)a.push(k);else a.splice(i,1);upBtn()}

function qty(d){cur.q=Math.max(1,cur.q+d);$("iq").textContent=cur.q;upBtn()}

function upBtn(){$("ib").textContent=tl(unit()*cur.q)}

function addCur(){
  if(isClosed()){alert(closedText());closeItem();return}
  var x=MENU[cur.gi].i[cur.xi];
  if(x.soldout){alert("Üzgünüz, "+x.n+" şu an tükendi.");closeItem();return}
  var ln={gi:cur.gi,xi:cur.xi,pid:x.id,
    o:optLabels(x,cur.os),
    rm:cur.rm.map(function(k){return x.rm[k]}),
    ex:cur.ex.map(function(k){return x.ex[k][0]}),
    note:$("inote").value.trim(),u:unit(),q:cur.q};
  if(cur.edit>=0&&cart[cur.edit])cart[cur.edit]=ln;else cart.push(ln);
  save();closeItem();upd();if($("ov2").style.display==="flex")drawCart();
}

function defProds(){var a=[],k=0;DEF.forEach(function(g){g.i.forEach(function(x){var r=JSON.parse(JSON.stringify(x));r.c=g.c;r.id="p"+(++k);r.o=k;r.exs=(x.ex||[]).map(function(e){return e[0]+":"+e[1]}).join("\n");r.por=x.opt?1:0;delete r.ex;delete r.opt;a.push(r)})});return a}

function parseEx(s){return String(s||"").split("\n").map(function(t){return t.trim()}).filter(Boolean).map(function(t){var i=t.lastIndexOf(":");return i<0?[t,0]:[t.slice(0,i).trim(),+t.slice(i+1)||0]})}

function build(){
  var g={},ord=[];
  PRODS.slice().sort(function(a,b){return (a.o||0)-(b.o||0)}).forEach(function(r){
    r.rm=r.rm||[];r.ex=parseEx(r.exs);r.opts=normOpts(r);
    if(r.img&&!IMGOK.test(String(r.img)))r.img="";
    if(!g[r.c]){g[r.c]={c:r.c,i:[]};ord.push(g[r.c])}g[r.c].i.push(r)});
  MENU=ord;
  if(PRODS.length||PLOADED)cart=cart.map(function(l){for(var a=0;a<MENU.length;a++)for(var b=0;b<MENU[a].i.length;b++)if(MENU[a].i[b].id===l.pid){l.gi=a;l.xi=b;return l}return null}).filter(Boolean);
  save();render();upd();
  if($("ov2").style.display==="flex"&&$("cstep1").style.display!=="none")drawCart();
  if($("adm").style.display==="block"&&!FORM&&tab!=="s"&&tab!=="t"&&tab!=="c"&&tab!=="r"&&tab!=="k"&&tab!=="y"&&tab!=="u")admDraw();
}

function loadLocal(){try{var a=JSON.parse(localStorage.getItem("prods")||"null");if(a&&a.length)PRODS=a}catch(e){}}

function prodCacheSave(){
  try{
    var imgs={},sz=0;
    var txt=PRODS.map(function(p){var q=Object.assign({},p);if(q.img&&sz+q.img.length<2500000){imgs[q.id]=q.img;sz+=q.img.length}delete q.img;return q});
    localStorage.setItem("prodcache",JSON.stringify(txt));
    try{localStorage.setItem("prodimg",JSON.stringify(imgs))}catch(e){localStorage.removeItem("prodimg")}
  }catch(e){}
}

function prodCacheLoad(){
  try{
    var a=JSON.parse(localStorage.getItem("prodcache")||"null");if(!a||!a.length)return null;
    var im={};try{im=JSON.parse(localStorage.getItem("prodimg")||"{}")}catch(e){}
    a.forEach(function(p){if(im[p.id])p.img=im[p.id]});return a;
  }catch(e){return null}
}

function cacheSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}

function cacheGet(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}

function loadFbCaches(){
  var c=cacheGet("shopcache");if(c)applyShop(c);
  var a=cacheGet("adscache");if(a){ADS=adNorm(a);adsRender()}
  var l=cacheGet("loycache");if(l)LOY=loyNorm(l);
}

function skelHtml(){var h="";for(var i=0;i<5;i++)h+='<div class="sk"></div>';return h}

function pFallback(){HRSOK=true;applyClosed();if(PLOADED)return;PLOADED=true;if(!PRODS.length)PRODS=prodCacheLoad()||defProds();build()}
