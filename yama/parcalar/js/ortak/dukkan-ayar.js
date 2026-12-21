/* Dükkan ayarlarını uygulama, kaydetme ve Firebase başlatma */
function cfgFromGlobals(){return {shop:SHOP,phone:PHONE,fee:FEE,min:MINORDER,about:INFO.about,addr:INFO.addr,tel:INFO.tel,area:INFO.area,pay:INFO.pay,hours:INFO.hours.map(function(h){return h.slice()}),closed:false,msg:"",lat:null,lng:null,km:0,sub:"Sipariş verin, kapınıza gelsin. Ödeme kapıda.",c1:"🕒 20–30 dk",c3:"💵 Kapıda nakit / kart",cust:false,bg:"",tx:"",ac:"",h1:"",h2:"",htx:"",himg:"",font:"",ptitle:"Ürünlerimiz",zones:[],minMode:"fill",autoHrs:true,freeFrom:0,pickup:false,pickDisc:0,pickMin:0,sched:false,schedLead:45,schedDays:3,schedStep:15,schedLast:30,bulkQty:0,bulkLead:120,email:"",ig:"",fb:"",tw:"",tt:"",yt:"",web:"",logo:""}}

function normHours(h,def){
  if(!Array.isArray(h)||h.length!==7)return def.map(function(x){return x.slice()});
  return h.map(function(x,i){return Array.isArray(x)?x.slice():[x&&x.d||def[i][0],(x&&x.o)||"",(x&&x.c)||""]});
}

function applyShop(c){
  c=Object.assign({},CFG0,c||{});c.hours=normHours(c.hours,CFG0.hours);CFG=c;
  SHOP=c.shop;PHONE=c.phone;FEE=+c.fee||0;MINORDER=+c.min||0;
  INFO.about=c.about;INFO.addr=c.addr;INFO.tel=c.tel;INFO.area=c.area;INFO.pay=c.pay;INFO.hours=c.hours;
  $("shn").textContent=SHOP;document.title=SHOP+" – Online Sipariş";
  $("minc").textContent=mincTxt();
  $("hsub").textContent=c.sub;$("c1").textContent=c.c1;$("c1").style.display=c.c1?"":"none";$("c3").textContent=c.c3;$("c3").style.display=c.c3?"":"none";applyTheme(c);
  $("ptitle").textContent=c.ptitle;$("ptitle").style.display=c.ptitle?"":"none";
  var lg=$("logo");if(logoOk(c.logo)){lg.src=c.logo;lg.style.display=""}else lg.style.display="none";
  HRSOK=true;applyClosed();
  covUI();upd();
}

function loadShopLocal(){try{var c=JSON.parse(localStorage.getItem("shop")||"null");if(c)applyShop(c)}catch(e){}}

async function saveShop(c){
  /* Firestore iç içe liste kabul etmez: saatleri nesne olarak yaz */
  var d=Object.assign({},c,{hours:c.hours.map(function(h){return {d:h[0],o:h[1]||"",c:h[2]||""}})});
  if(AU){try{await DB.doc("settings/shop").set(d);return true}catch(e){alert("Kaydedilemedi ["+((e&&e.code)||e)+"]. Firestore kurallarına settings bölümünü ekleyip Publish ettiniz mi?");return false}}
  try{localStorage.setItem("shop",JSON.stringify(d))}catch(e){}
  applyShop(c);return true;
}

async function initStore(){
  var cfg=window.FIREBASE_CONFIG;
  if(!cfg||!cfg.apiKey)WHY="firebase-config.js içinde apiKey boş veya dosya yüklenmedi";
  else if(!window.firebase)WHY="Firebase kütüphanesi yüklenemedi (internet/engelleyici)";
  if(cfg&&cfg.apiKey&&window.firebase){
    try{
      firebase.initializeApp(cfg);DB=firebase.firestore();AU=firebase.auth();
      AU.onAuthStateChanged(function(u){
        ADMIN=!!(u&&!u.isAnonymous);UID=u?u.uid:null;
        if(ADMIN){ordWatch();cpWatch();loyWatch();courWatch()}
        else{if(ordUnsub){ordUnsub();ordUnsub=null}ORD=[];lastOrd=null;if(cpUnsub){cpUnsub();cpUnsub=null}CPS=[];if(loyUnsub){loyUnsub();loyUnsub=null}LOYS=[];if(courUnsub){courUnsub();courUnsub=null}COURS=[]}
        if($("adm").style.display==="block")admDraw();
      });
    }catch(e){DB=null;AU=null;WHY="Başlatma hatası: "+(e&&e.message||e)}
  }else{
    try{if(window.claude){var u=await claude.use("user");if(u){try{UID=await u.id()}catch(e){}}DB=await claude.use("db")}}catch(e){DB=null}
  }
  if(!DB)return;
  if(AU)DB.doc("settings/shop").onSnapshot(function(d){cacheSet("shopcache",d.exists?d.data():null);applyShop(d.exists?d.data():null);drawCbar()},function(){});
  if(AU)DB.doc("settings/ads").onSnapshot(function(d){cacheSet("adscache",d.exists?d.data():null);ADS=adNorm(d.exists?d.data():null);adsRender();if(ADMIN&&tab==="k"&&!ADF&&$("adm").style.display==="block")admDraw()},function(){});
  if(AU)DB.doc("settings/loyalty").onSnapshot(function(d){cacheSet("loycache",d.exists?d.data():null);LOY=loyNorm(d.exists?d.data():null);if($("cstep2")&&$("cstep2").style.display==="block")renderLy();if($("ov6")&&$("ov6").style.display==="flex")ordsDraw();if(ADMIN&&tab==="y"&&$("adm").style.display==="block"){var a=document.activeElement;if(!(a&&a.closest&&a.closest("#loyf")))admDraw()}},function(){});
  trkWatch();
  DB.collection("products").onSnapshot(function(s){
    DBEMPTY=s.empty;
    PRODS=s.empty?defProds():s.docs.map(function(d){var r=Object.assign({},d.data());r.id=d.id;return r});
    PERR="";PLOADED=true;build();if(!s.empty)prodCacheSave();
  },function(e){PERR=(e&&e.code)||"hata";pFallback();if($("adm").style.display==="block")admDraw()});
}

async function ensureSeed(){if(DBEMPTY){await Promise.all(defProds().map(function(r){var id=r.id;delete r.id;return DB.doc("products/"+id).set(r)}));DBEMPTY=false}}

function FBON(){return !!(window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.apiKey&&window.firebase)}
