/* Genel durum değişkenleri (sepet, adres, siparişler, kuponlar …) ve yerel depodan okunan başlangıç değerleri */
// =================================================
var cart=[],cur=null;
try{cart=JSON.parse(localStorage.getItem("cart2")||"[]")}catch(e){}
/* ===== ÇALIŞMA SAATLERİ / KAPALI DURUMU ===== */
var CLSTATE=null,HRSOK=false;
setInterval(function(){applyClosed();if(typeof drawCbar==="function")drawCbar()},30000);
document.addEventListener("visibilitychange",function(){if(!document.hidden)applyClosed()});
/* ---- Teslimat adresi (cihazda saklanır) + kapsama alanı ---- */
var AF=["nm","ph","il","ilce","mah","sok","bina","apt","daire","tarif"];
var BLANK={label:"",nm:"",ph:"",ilce:"",mah:"",sok:"",il:"",bina:"",apt:"",daire:"",tarif:"",lat:null,lng:null,src:"",nf:false};
var ADDR=Object.assign({},BLANK),ADDRS=[],CURID=null,EDITBK=null,VBUSY=false,vseq=0,vt=null;
(function(){
  var sel=null;
  try{
    var d=JSON.parse(localStorage.getItem("myaddrs")||"null");
    if(d&&Array.isArray(d.list)){ADDRS=d.list;sel=d.sel}
    else{var o=JSON.parse(localStorage.getItem("myaddr")||"null");   /* eski tek adres kaydı */
      if(o&&typeof o==="object"){o.id="a"+Date.now();o.label=o.label||"Adresim";ADDRS=[o];sel=o.id;
        localStorage.setItem("myaddrs",JSON.stringify({list:ADDRS,sel:sel}));localStorage.removeItem("myaddr")}}
  }catch(e){ADDRS=[]}
  var c=ADDRS.filter(function(x){return x.id===sel})[0]||ADDRS[0];
  if(c){ADDR=Object.assign({},BLANK,c);ADDR.nf=false;CURID=c.id}
})();
/* ---- Google Haritalar (anahtar yoksa OpenStreetMap yedeği) ---- */
var GKEY=(function(){var k=String(window.GMAPS_KEY||"").trim();return(k&&k.indexOf("BURAYA")<0)?k:""})(),GP=null,GAUTH=false;
/* ---- Harita (Google Haritalar): konumu elle işaretle ---- */
var MAP=null,MK=null,MCFG=null;
/* ===== YEDEK HARİTA: Google çalışmazsa OpenStreetMap (Leaflet) ===== */
var LFP=null;
window.gm_authFailure=function(){GAUTH=true;if($("ov5")&&$("ov5").style.display==="flex"&&$("mapbox"))mapToLeaflet()};
var mpt=null,mps=0;
/* ===== SOKAK ÇÖZÜMLEYİCİ: Google bulamazsa OpenStreetMap yol verisiyle en yakın adlandırılmış sokak ===== */
var SKC=null;
var SKMIN={residential:1,living_street:1,pedestrian:1,service:1,unclassified:1,footway:1,path:1,track:1,tertiary:1};
var SKBAD=/^(motorway|trunk|motorway_link|trunk_link|bus_guideway|raceway|proposed|construction|elevator|corridor|steps|platform)$/;
/* ===== GEL-AL, İLERİ TARİHLİ / TOPLU SİPARİŞ, ÜCRETSİZ TESLİMAT, SEPETTE ÖNERİ ===== */
var ORDM={t:"delivery",when:"now",at:0,day:0};
var SENDING=false;
/* ===== VERİ KATMANI + YÖNETİCİ PANELİ ===== */
var ADMIN_USER="admin",ADMIN_PASS="admin123";   // yönetici girişi (şimdilik)
var DEF=JSON.parse(JSON.stringify(MENU)),DB=null,UID=null,PRODS=[],DBEMPTY=false,ADMIN=false,ORD=[],ordUnsub=null,tab="o",FORM=null,FIMG="";
/* görseller yalnızca güvenli base64 veri adresi olabilir (tırnak vb. karakter içeremez) */
var IMGOK=/^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=]+$/i;
var AU=null,lastOrd=null,WHY="",PERR="",ORDERR="";
var FEX=[],FRM=[];
var AC=null,ALARM_MS=6000,CFG=null,CFG0=null;
CFG0=cfgFromGlobals();
CFG=JSON.parse(JSON.stringify(CFG0));
document.addEventListener("pointerdown",unlockAudio);
var SDOPEN=false;
try{matchMedia("(max-width:719px)").addEventListener("change",function(){if(ADMIN&&$("adm").style.display==="block")admDraw()})}catch(e){}
var PF="all";
/* --- Ana ekran görünümü (yazılar, renkler, yazı tipi, fotoğraf) --- */
var HEX=/^#[0-9a-f]{6}$/i,THIMG="",THV=["--bg","--tx","--card","--br","--mu","--ac","--ac2"];
var FONTS={"":'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',serif:'Georgia,"Times New Roman",serif',round:'"Trebuchet MS","Segoe UI",Verdana,sans-serif',mono:'"Courier New",Courier,monospace'};
/* --- Açık / koyu mod (müşteri seçimi) --- */
var MODE="light";
try{MODE=localStorage.getItem("thm");if(MODE!=="light"&&MODE!=="dark")MODE=(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"}catch(e){MODE="light"}
/* ===== İNDİRİM KODLARI ===== */
var COUPON=null,CPS=[],CPE=null,cpUnsub=null,CPERR="";
/* ===== SATIŞ RAPORU ===== */
var RPT={from:"",to:"",mode:"all"};
/* ===== MÜŞTERİYE WHATSAPP DURUM BİLDİRİMİ (yönetici) ===== */
var NOT={acc:true,way:true,done:true},NOTOPEN=false;
try{Object.assign(NOT,JSON.parse(localStorage.getItem("notif")||"{}"))}catch(e){}
/* ===== TERMAL FİŞ YAZDIRMA ===== */
var PRN={w:80,auto:false,copies:1,big:false},PRNOPEN=false;
try{Object.assign(PRN,JSON.parse(localStorage.getItem("prn")||"{}"))}catch(e){}
/* ===== REKLAM / KAMPANYA ALANI ===== */
var ADS={on:true,sec:5,slides:[]},ADL=[],adI=0,adT=null,adHold=false,ADF=null,ADIMG="";
(function(){
  var b=$("ads"),x0=null;if(!b)return;
  b.addEventListener("touchstart",function(e){x0=e.touches[0].clientX;adHold=true},{passive:true});
  b.addEventListener("touchend",function(e){adHold=false;if(x0==null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)adShow(adI+(dx<0?1:-1),true)},{passive:true});
  b.addEventListener("touchcancel",function(){adHold=false;x0=null},{passive:true});
  b.addEventListener("mouseenter",function(){adHold=true});
  b.addEventListener("mouseleave",function(){adHold=false});
})();
/* ===== HIZ: önbellekten anında açılış ===== */
var PLOADED=false;
/* ===== KURYELER ===== */
var COURS=[],courUnsub=null,COURERR="";
/* ===== SİPARİŞ TAKİBİ + SİPARİŞLERİM ===== */
var MYO=[],MYU={},MYP=null,FINAL={"Teslim edildi":1,"İptal":1};
var TRK_STEPS=[["Yeni","Alındı","📝"],["Hazırlanıyor","Hazırlanıyor","👨‍🍳"],["Yolda","Yolda","🛵"],["Teslim edildi","Teslim","✅"]];
/* ===== SADAKAT PUANI ===== */
var LOY={on:false,perOrder:0,perHundred:10,minUse:100,ptVal:.5,maxPct:50,days:90},LYST={key:"",doc:null,avail:0,soon:null,loading:false,loaded:false,use:false,err:""},LYC={key:"",doc:null,loading:false,err:"",ph:""},lyT=null;
/* --- Yönetici: Sadakat sekmesi --- */
var LOYS=[],loyUnsub=null,LOYERR="";
/* --- Dükkan bilgileri --- */
var SLOGO="";
var SOC=[["ig","Instagram","📸","@kullaniciadi"],["fb","Facebook","📘","sayfa adı veya bağlantı"],["tw","X (Twitter)","✖️","@kullaniciadi"],["tt","TikTok","🎵","@kullaniciadi"],["yt","YouTube","▶️","@kanal veya bağlantı"],["web","Web sitesi","🌐","www.siteniz.com"]];
var OPRESET={
  por:{t:"Porsiyon",m:0,c:[{n:"Normal",p:0},{n:"1,5 porsiyon",p:60}]},
  boy:{t:"Boyut",m:0,c:[{n:"Küçük",p:0},{n:"Orta",p:10},{n:"Büyük",p:20}]},
  aci:{t:"Acı seviyesi",m:0,c:[{n:"Acısız",p:0},{n:"Az acılı",p:0},{n:"Acılı",p:0}]}
};
var FOPT=[];
