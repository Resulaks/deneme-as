/* Çerez onay penceresi ve engel ekranı */
function ckRead(){try{var v=JSON.parse(localStorage.getItem("cck")||"null");if(v&&Date.now()-v.t<365*864e5)return v}catch(e){}return null}

function ckOn(){return !(CFG&&CFG.ckOn===false)}

function ckBlockOn(){return !(CFG&&CFG.ckBlock===false)}

function ckSave(a){try{localStorage.setItem("cck",JSON.stringify({a:a,t:Date.now()}))}catch(e){}}

function ckInit(){
  var st=document.createElement("style");
  st.textContent='#ckb{position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.55);display:none;align-items:flex-end;justify-content:center;padding:16px}'+
   '#ckb .ckc,#ckwall .ckc{background:var(--card,#fff);color:var(--tx,#111);border-radius:16px;max-width:460px;width:100%;padding:20px;box-shadow:0 10px 40px rgba(0,0,0,.35);line-height:1.5}'+
   '#ckb .ckc b.t,#ckwall .ckc b.t{display:block;font-size:17px;margin-bottom:6px}#ckb .ckc small,#ckwall .ckc small{color:var(--mu,#666);display:block;margin:6px 0 12px}'+
   '.ckbt{display:flex;gap:10px;flex-wrap:wrap}.ckbt button{flex:1;min-width:140px;padding:12px;border-radius:12px;border:1px solid var(--br,#ccc);background:var(--card,#fff);color:var(--tx,#111);font:inherit;font-weight:600;cursor:pointer}'+
   '.ckbt button.ok{background:var(--ac,#e11d48);color:#fff;border-color:transparent}'+
   '#ckwall{position:fixed;inset:0;z-index:99999;background:var(--bg,var(--card,#fff));display:none;align-items:center;justify-content:center;padding:24px;text-align:center}'+
   'body.ckblock>*:not(#ckwall){display:none!important}';
  document.head.appendChild(st);
  var b=document.createElement("div");b.id="ckb";b.setAttribute("role","dialog");b.setAttribute("aria-modal","true");
  b.innerHTML='<div class="ckc"><b class="t">🍪 Çerezler ve yerel depolama</b><span id="ckt"></span><small>Sepetinizi ve adresinizi bu cihazda saklamak, siparişinizi takip etmek ve harita hizmetlerini sunmak için kullanılır.</small><div class="ckbt"><button class="ok" onclick="ckAccept()">Kabul et</button><button onclick="ckDecline()">Kabul etmiyorum</button></div></div>';
  var w=document.createElement("div");w.id="ckwall";w.setAttribute("role","alertdialog");
  w.innerHTML='<div class="ckc"><b class="t">⛔ Çerezleri kabul etmediniz</b>Siparişinizi verebilmek için çerez ve yerel depolama kullanımını kabul etmeniz gerekiyor. Kabul etmezseniz siteyi kullanamazsınız.<div class="ckbt" style="margin-top:14px"><button class="ok" onclick="ckAccept()">Kabul et ve devam et</button><button onclick="ckLeave()">Siteden ayrıl</button></div></div>';
  document.body.appendChild(b);document.body.appendChild(w);
}

function ckUI(){
  var b=$("ckb"),w=$("ckwall");if(!b||!w)return;
  var st=ckRead(),hide=function(){b.style.display="none";w.style.display="none";document.body.classList.remove("ckblock")};
  if(ckAdm||!ckOn()){window.__ckDecl=false;hide();return}
  window.__ckDecl=!!(st&&st.a===0);
  $("ckt").textContent=ckBlockOn()?"Bu siteyi kullanabilmek için kabul etmeniz gerekir.":"Kabul etmezseniz harita için Google hizmetleri kapatılır; site yine de kullanılabilir.";
  if(st&&st.a===1){hide();return}
  if(st&&st.a===0){
    if(ckBlockOn()){b.style.display="none";w.style.display="flex";document.body.classList.add("ckblock")}else hide();
    return;
  }
  b.style.display="flex";w.style.display="none";document.body.classList.remove("ckblock");
}

function ckAccept(){ckSave(1);ckUI()}

function ckDecline(){ckSave(0);ckUI()}

function ckLeave(){try{if(history.length>1)history.back();else location.replace("about:blank")}catch(e){location.replace("about:blank")}}
