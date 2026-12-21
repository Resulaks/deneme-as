/* Sadakat puanları (müşteri tarafı) */
function loyNorm(d){
  var a=Object.assign({on:false,perOrder:0,perHundred:10,minUse:100,ptVal:.5,maxPct:50,days:90},d||{});
  a.on=!!a.on;a.perOrder=Math.max(0,Math.round(+a.perOrder)||0);a.perHundred=Math.max(0,+a.perHundred||0);
  a.minUse=Math.max(1,Math.round(+a.minUse)||100);a.ptVal=Math.max(.01,+a.ptVal||.5);a.maxPct=Math.max(1,Math.min(100,Math.round(+a.maxPct)||50));a.days=Math.max(1,Math.round(+a.days)||90);
  return a;
}

function loadLoyLocal(){try{var c=JSON.parse(localStorage.getItem("loyalty_cfg")||"null");if(c)LOY=loyNorm(c)}catch(e){}}

function phKey(p){var d=String(p||"").replace(/\D/g,"");if(d.length>=10)d=d.slice(-10);return d.length===10?d:""}

async function loyGet(key){
  if(!key)return null;
  if(AU&&DB){var d=await DB.doc("loyalty/"+key).get();return d.exists?d.data():null}
  try{return(JSON.parse(localStorage.getItem("loyalty")||"{}"))[key]||null}catch(e){return null}
}

function loyAvail(doc){
  var now=Date.now(),a=0,soon=null;
  ((doc&&doc.b)||[]).forEach(function(b){if(b.exp>now&&b.r>0){a+=b.r;if(!soon||b.exp<soon.exp)soon=b}});
  return{pts:a,soon:soon};
}

function lyEarn(base){return Math.floor(Math.max(0,base)*LOY.perHundred/100)+(+LOY.perOrder||0)}

function lyPot(after){
  if(!LOY.on||LYST.avail<LOY.minUse)return{pts:0,disc:0};
  var pts=Math.floor(Math.min(LYST.avail,after*LOY.maxPct/100/LOY.ptVal));
  return pts>0?{pts:pts,disc:r2(Math.min(after,pts*LOY.ptVal))}:{pts:0,disc:0};
}

function lyUse(after){return LYST.use?lyPot(after):{pts:0,disc:0}}

function lyBind(){
  var p=$("c_ph");if(!p||p._ly)return;p._ly=1;
  p.addEventListener("input",function(){clearTimeout(lyT);lyT=setTimeout(lyFetch,600)});
}

async function lyFetch(){
  if(!LOY.on)return;
  var p=$("c_ph"),key=phKey(p?p.value:ADDR.ph);
  if(key===LYST.key&&LYST.loaded&&!LYST.err){renderLy();return}
  LYST.key=key;LYST.loaded=false;LYST.err="";LYST.use=false;LYST.doc=null;LYST.avail=0;LYST.soon=null;
  if(!key){renderLy();renderSum2();return}
  LYST.loading=true;renderLy();
  try{var d=await loyGet(key);if(LYST.key!==key)return;LYST.doc=d;var a=loyAvail(d);LYST.avail=a.pts;LYST.soon=a.soon}
  catch(e){LYST.err="Puanlarınız şu an görüntülenemiyor."}
  LYST.loading=false;LYST.loaded=true;renderSum2();
}

function lyToggle(on){LYST.use=!!on;renderSum2()}

function renderLy(){
  var w=$("lywrap"),e=$("lybox");if(!w||!e)return;
  if(!LOY.on){w.style.display="none";return}
  w.style.display="block";
  var c=calc(),base=Math.max(0,r2(c.sub-c.cd-c.pd)),earn=lyEarn(base),h="";
  if(!LYST.key)h='<div class="hint">Telefon numaranızı yazınca puanlarınız burada görünür.</div>';
  else if(LYST.loading)h='<div class="hint">Puanlarınız kontrol ediliyor…</div>';
  else if(LYST.err)h='<div class="hint">'+esc(LYST.err)+'</div>';
  else{
    h='<div>⭐ <b>'+LYST.avail+' puanınız</b> var <span style="color:var(--mu)">(≈ '+tl(r2(LYST.avail*LOY.ptVal))+')</span></div>';
    if(LYST.avail>=LOY.minUse){
      var pot=lyPot(r2(c.sub-c.cd));
      h+=pot.pts>0?'<label class="op"><input type="checkbox" onchange="lyToggle(this.checked)"'+(LYST.use?' checked':'')+'><span>Puanlarımı kullan ('+pot.pts+' puan → −'+tl(pot.disc)+')</span></label>':'<div class="hint">Sepet tutarı puan kullanmak için çok düşük.</div>';
    }else h+='<div class="hint">Puan kullanmak için en az '+LOY.minUse+' puan gerekir ('+(LOY.minUse-LYST.avail)+' puan kaldı).</div>';
    if(LYST.soon)h+='<div class="hint">⏳ '+LYST.soon.r+' puanın son kullanma tarihi: '+esc(fmtDate(dkey(new Date(LYST.soon.exp))))+'</div>';
  }
  if(earn>0)h+='<div class="hint" style="margin-top:6px">Bu siparişle yaklaşık <b>'+earn+' puan</b> kazanacaksınız (teslimattan sonra eklenir).</div>';
  e.innerHTML=h;
}

function lyRulesTxt(){
  var a=[];if(+LOY.perHundred>0)a.push("her ₺100 harcamada "+LOY.perHundred+" puan");if(+LOY.perOrder>0)a.push("her siparişte +"+LOY.perOrder+" puan");
  return"Siparişlerinizden "+(a.join(", ")||"puan")+" kazanırsınız. Puanlar teslimattan sonra eklenir ve "+LOY.days+" gün geçerlidir. En az "+LOY.minUse+" puan biriktirince kullanılabilir (1 puan = "+tl(LOY.ptVal)+"); bir siparişte en fazla %"+LOY.maxPct+" indirim sağlar.";
}

function lyCardHtml(){
  if(!LOY.on)return"";
  var h='<div class="ic"><h4>⭐ Sadakat puanlarım</h4><div class="cprow"><input id="lyph" type="tel" placeholder="Telefon numaranız" value="'+esc(LYC.ph||"")+'" style="text-transform:none"><button class="sm" onclick="lyCardLoad(true)">Göster</button></div>';
  if(LYC.loading)h+='<div class="hint" style="margin-top:8px">Kontrol ediliyor…</div>';
  else if(LYC.err)h+='<div class="hint" style="margin-top:8px">'+esc(LYC.err)+'</div>';
  else if(LYC.key){
    var a=loyAvail(LYC.doc),now=Date.now(),bs=((LYC.doc&&LYC.doc.b)||[]).filter(function(b){return b.exp>now&&b.r>0}).sort(function(x,y){return x.exp-y.exp});
    h+='<div style="margin-top:10px;font-size:18px">⭐ <b>'+a.pts+' puan</b> <span style="color:var(--mu);font-size:13px">(≈ '+tl(r2(a.pts*LOY.ptVal))+')</span></div>';
    h+=bs.map(function(b){return '<div class="hr" style="font-size:13px"><span>'+b.r+' puan</span><span>'+esc(fmtDate(dkey(new Date(b.exp))))+' tarihine kadar</span></div>'}).join("");
    if(a.pts<LOY.minUse)h+='<div class="hint" style="margin-top:6px">Kullanmak için en az '+LOY.minUse+' puan gerekir ('+(LOY.minUse-a.pts)+' puan kaldı).</div>';
  }
  return h+'<div class="hint" style="margin-top:8px">'+esc(lyRulesTxt())+'</div></div>';
}

async function lyCardLoad(manual){
  if(!LOY.on)return;
  var el=$("lyph"),ph=el?el.value:"";
  if(!ph&&!manual){try{ph=localStorage.getItem("myph")||""}catch(e){}ph=ph||ADDR.ph||""}
  LYC.ph=ph;var key=phKey(ph);
  if(!key){LYC.key="";LYC.doc=null;LYC.err=manual?"Geçerli bir telefon numarası yazın.":"";ordsDraw();return}
  LYC.key=key;LYC.loading=true;LYC.err="";ordsDraw();
  try{LYC.doc=await loyGet(key)}catch(e){LYC.err="Puanlarınız şu an görüntülenemiyor."}
  LYC.loading=false;ordsDraw();
}

/* --- Yönetici tarafı: puan düşme / ekleme / iade --- */
async function loyTx(key,name,fn){
  var out;
  if(AU&&DB){
    var ref=DB.doc("loyalty/"+key);
    await DB.runTransaction(async function(t){
      var s=await t.get(ref),d=s.exists?s.data():{ph:key,name:name||"",b:[],tot:0};d.b=d.b||[];
      out=fn(d);d.upd=Date.now();if(name&&!d.name)d.name=name;t.set(ref,d);
    });
  }else{
    var all={};try{all=JSON.parse(localStorage.getItem("loyalty")||"{}")}catch(e){}
    var d=all[key]||{ph:key,name:name||"",b:[],tot:0};d.b=d.b||[];out=fn(d);d.upd=Date.now();all[key]=d;
    try{localStorage.setItem("loyalty",JSON.stringify(all))}catch(e){}
  }
  return out;
}

function loyConsume(d,n){
  var now=Date.now(),left=n;
  d.b.slice().sort(function(a,b){return a.exp-b.exp}).forEach(function(b){if(left>0&&b.exp>now&&b.r>0){var t=Math.min(b.r,left);b.r-=t;left-=t}});
  d.b=d.b.filter(function(b){return b.r>0||b.exp>now-365*864e5});
  return left;
}

async function loyApply(o,v){
  var up={},key=o.lk||phKey(o.phone);
  if(!key)return up;
  if((v==="Hazırlanıyor"||v==="Yolda"||v==="Teslim edildi")&&+o.pts>0&&!o.ptsUsed){
    var short=await loyTx(key,o.name,function(d){return loyConsume(d,+o.pts)});
    up.ptsUsed=true;if(short>0)up.ptsShort=short;
  }
  if(v==="Teslim edildi"&&LOY.on&&!o.ptsDone){
    var earn=lyEarn(Math.max(0,(+o.sub||0)-(+o.disc||0)-(+o.ptsVal||0)));
    if(earn>0)await loyTx(key,o.name,function(d){d.b.push({p:earn,r:earn,ts:Date.now(),exp:Date.now()+LOY.days*864e5,o:o.id});d.tot=(d.tot||0)+earn});
    up.ptsDone=true;up.ptsEarn=earn;
  }
  if(v==="İptal"){
    if(o.ptsUsed&&!o.ptsRef&&+o.pts>0){
      var back=(+o.pts)-(+o.ptsShort||0);
      if(back>0)await loyTx(key,o.name,function(d){d.b.push({p:back,r:back,ts:Date.now(),exp:Date.now()+LOY.days*864e5,o:o.id+"-iade"})});
      up.ptsRef=true;
    }
    if(o.ptsDone&&!o.ptsRev&&+o.ptsEarn>0){
      await loyTx(key,o.name,function(d){d.b=d.b.filter(function(b){return !(b.o===o.id&&b.r===b.p)});d.tot=Math.max(0,(d.tot||0)-(+o.ptsEarn))});
      up.ptsRev=true;
    }
  }
  return up;
}

function loyWatch(){
  if(!AU||!DB||loyUnsub)return;
  loyUnsub=DB.collection("loyalty").onSnapshot(function(s){
    LOYERR="";LOYS=s.docs.map(function(d){return d.data()});
    if(ADMIN&&tab==="y"&&$("adm").style.display==="block"){var a=document.activeElement;if(!(a&&a.closest&&a.closest("#loyf")))admDraw()}
  },function(e){LOYERR=(e&&e.code)||"hata";if(ADMIN&&tab==="y"&&$("adm").style.display==="block")admDraw()});
}
