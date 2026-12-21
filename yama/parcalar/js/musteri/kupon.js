/* İndirim kodları (müşteri tarafı) */
function normCode(v){
  var m={"Ç":"C","Ğ":"G","İ":"I","I":"I","Ö":"O","Ş":"S","Ü":"U","ç":"c","ğ":"g","ı":"i","i":"i","ö":"o","ş":"s","ü":"u"};
  return String(v||"").trim().replace(/[ÇĞİIÖŞÜçğıiöşü]/g,function(c){return m[c]}).toUpperCase().replace(/[^A-Z0-9_\-]/g,"").slice(0,20);
}

function cpCheck(c,sub){
  if(!c||c.on===false)return{ok:false,msg:"Geçersiz veya süresi dolmuş indirim kodu."};
  if(c.exp&&new Date(c.exp+"T23:59:59")<new Date())return{ok:false,msg:"Bu indirim kodunun süresi dolmuş."};
  if(+c.min>0&&sub<+c.min)return{ok:false,msg:"Bu kod için minimum sepet tutarı "+tl(+c.min)+"."};
  var d=c.type==="pct"?r2(sub*Math.min(100,+c.val||0)/100):(+c.val||0);
  return{ok:true,disc:Math.max(0,Math.min(r2(d),sub))};
}

function curDisc(){if(!COUPON)return 0;var r=cpCheck(COUPON,sum().s);return r.ok?r.disc:0}

function cpDesc(c){return(c.type==="pct"?"%"+c.val+" indirim":tl(+c.val)+" indirim")+(+c.min>0?" · min. "+tl(+c.min):"")+(c.exp?" · "+fmtDate(c.exp)+" tarihine kadar":"")}

async function getCoupon(code){
  code=normCode(code);if(!code)return null;
  if(AU&&DB){var d=await DB.doc("coupons/"+code).get();return d.exists?d.data():null}
  try{return JSON.parse(localStorage.getItem("coupons")||"[]").filter(function(x){return x.code===code})[0]||null}catch(e){return null}
}

/* --- Müşteri: ödeme adımı --- */
function cpMsg(t){var e=$("cpmsg");if(e)e.textContent=t||""}

function renderCp(){
  var e=$("cpbox");if(!e)return;
  if(COUPON){
    var r=cpCheck(COUPON,sum().s);
    e.innerHTML='<div class="cpok'+(r.ok?'':' bad')+'"><span>'+(r.ok?'✅ <b>'+esc(COUPON.code)+'</b> uygulandı · −'+tl(r.disc):'⚠️ '+esc(r.msg))+'</span><button class="admlink" onclick="cpRemove()">Kaldır</button></div>';
  }else e.innerHTML='<div class="cprow"><input id="cpin" placeholder="İndirim kodu" autocapitalize="characters" autocomplete="off" onkeydown="if(event.key===\'Enter\')cpApply()"><button class="sm" onclick="cpApply()">Uygula</button></div><div id="cpmsg"></div>';
}

async function cpApply(){
  var code=normCode($("cpin").value);
  if(!code){cpMsg("Lütfen indirim kodunu yazın.");return}
  cpMsg("Kontrol ediliyor…");
  var c;try{c=await getCoupon(code)}catch(e){cpMsg("İndirim kodu şu an doğrulanamadı. Lütfen biraz sonra tekrar deneyin.");return}
  var r=cpCheck(c,sum().s);
  if(!r.ok){cpMsg(c?r.msg:"Geçersiz veya süresi dolmuş indirim kodu.");return}
  COUPON=c;renderCp();renderSum2();
}

function cpRemove(){COUPON=null;renderCp();renderSum2()}

function revalCp(){
  if(!COUPON)return;
  getCoupon(COUPON.code).then(function(c){
    if(!c||c.on===false){COUPON=null;renderCp();renderSum2();cpMsg("Bu indirim kodu artık geçerli değil.");return}
    COUPON=c;renderCp();renderSum2();
  }).catch(function(){});
}

/* --- Yönetici: İndirim sekmesi --- */
function cpWatch(){
  if(!AU||!DB||cpUnsub)return;
  cpUnsub=DB.collection("coupons").onSnapshot(function(s){
    CPERR="";CPS=s.docs.map(function(d){return d.data()}).sort(function(a,b){return(b.ts||0)-(a.ts||0)});
    if(ADMIN&&tab==="c"&&$("adm").style.display==="block"){var a=document.activeElement;if(!(a&&a.closest&&a.closest("#cpf")))admDraw()}
  },function(e){CPERR=(e&&e.code)||"hata";if(ADMIN&&tab==="c"&&$("adm").style.display==="block")admDraw()});
}

function cpLocal(){try{CPS=JSON.parse(localStorage.getItem("coupons")||"[]")}catch(e){CPS=[]}}
