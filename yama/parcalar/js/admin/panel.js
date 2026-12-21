/* Yönetici paneli iskeleti: giriş, çıkış, sekmeler, /admin adresi, sipariş açma/kapama çubuğu */
async function toggleClosed(){
  if(!CFG.closed&&!confirm("Yeni siparişler kapatılsın mı? Müşteriler sipariş veremeyecek."))return;
  await saveShop(Object.assign({},CFG,{closed:!CFG.closed}));drawCbar();
}

function cbarHtml(){
  var snd=(AC&&AC.state==="running")?"🔔 Sesli alarm hazır":"🔇 Sesli alarm için ekrana bir kez dokunun";
  var man=!!CFG.closed,auto=!man&&hoursOn()&&HRSOK&&!openNow(),cl=man||auto;
  var t=man?'🔴 Sipariş alımı KAPALI (elle)':auto?'🔴 Çalışma saati dışı – otomatik kapalı':'🟢 Sipariş alınıyor';
  var sub=snd+(auto?' · Açılış: '+esc(nextOpenTxt()||'-'):'');
  return '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border:1px solid '+(cl?'#dc2626':'var(--br)')+';border-radius:12px;padding:10px 12px;margin-top:10px"><b style="flex:1;min-width:150px">'+t+'<small style="display:block;font-weight:400;color:var(--mu)">'+sub+'</small></b><button class="sm" onclick="toggleClosed()">'+(man?'Siparişleri aç':'Siparişleri kapat')+'</button></div>';
}

function drawCbar(){var e=$("cbar");if(e)e.innerHTML=cbarHtml()}

/* --- Panel arayüzü --- */
function openAdmin(){unlockAudio();if(!AU){try{ADMIN=sessionStorage.getItem("adm")==="1"}catch(e){}}$("adm").style.display="block";if(ADMIN)ordWatch();admDraw()}

function closeAdmin(){$("adm").style.display="none";if(admPath()){try{history.pushState(null,"","/")}catch(e){}}}

function login(){
  unlockAudio();
  if(AU){
    $("ae").textContent="";
    AU.signInWithEmailAndPassword($("au").value.trim(),$("ap").value).catch(function(e){
      var c=(e&&e.code)||"",m={
        "auth/invalid-credential":"E-posta veya şifre hatalı (ya da bu kullanıcı Firebase Authentication > Users listesinde yok).",
        "auth/invalid-login-credentials":"E-posta veya şifre hatalı (ya da bu kullanıcı Firebase Authentication > Users listesinde yok).",
        "auth/user-not-found":"Bu e-posta ile kullanıcı yok. Firebase Authentication > Users bölümünden ekleyin.",
        "auth/wrong-password":"Şifre hatalı.",
        "auth/invalid-email":"E-posta biçimi geçersiz.",
        "auth/operation-not-allowed":"Email/Password giriş yöntemi kapalı. Firebase > Authentication > Sign-in method bölümünden etkinleştirin.",
        "auth/unauthorized-domain":"Bu site adresi yetkili değil. Firebase > Authentication > Settings > Authorized domains bölümüne ekleyin.",
        "auth/too-many-requests":"Çok fazla deneme yapıldı, birkaç dakika bekleyin.",
        "auth/network-request-failed":"Ağ hatası, bağlantınızı kontrol edin.",
        "auth/api-key-not-valid.-please-pass-a-valid-api-key.":"apiKey geçersiz, firebase-config.js değerlerini kontrol edin."
      };
      $("ae").textContent=(m[c]||"Giriş yapılamadı")+" ["+c+"]"});
    return;
  }
  if(window.FIREBASE_CONFIG&&window.FIREBASE_CONFIG.apiKey){$("ae").textContent="Firebase bağlantısı kurulamadı; yerel yönetici girişi kapalı. Sayfayı yenileyin ya da bağlantınızı kontrol edin.";return}
  if($("au").value.trim()===ADMIN_USER&&$("ap").value===ADMIN_PASS){ADMIN=true;try{sessionStorage.setItem("adm","1")}catch(e){}ordWatch();admDraw()}else $("ae").textContent="Kullanıcı adı veya şifre hatalı."
}

function logout(){
  if(AU){FORM=null;AU.signOut();return}
  ADMIN=false;FORM=null;try{sessionStorage.removeItem("adm")}catch(e){}admDraw()
}

function isMob(){return !!(window.matchMedia&&matchMedia("(max-width:719px)").matches)}

function admDr(on){
  SDOPEN=!!on;var d=$("admdr"),b=$("admbd");
  if(d){d.classList.toggle("open",SDOPEN);b.classList.toggle("open",SDOPEN)}
}

function admGo(k){admDr(false);setTimeout(function(){setTab(k)},230)}

function setTab(t){tab=t;FORM=null;ADF=null;SDOPEN=false;if(t==="t")THIMG=IMGOK.test(String(CFG.himg||""))?CFG.himg:"";if(t==="s")SLOGO=CFG.logo||"";admDraw();var ad=$("adm");if(ad)ad.scrollTop=0}

function admDraw(){
  var h='<div class="w"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">⚙ Yönetici Paneli</h3><span><button class="sm" onclick="closeAdmin()">Siteye dön</button>'+(ADMIN?' <button class="sm" onclick="logout()">Çıkış</button>':'')+'</span></div>';
  if(!ADMIN){
    h+='<div style="max-width:340px;margin:36px auto"><label class="f">'+(AU?'E-posta':'Kullanıcı adı')+'</label><input id="au" autocomplete="username"'+(AU?' type="email"':'')+'><label class="f">Şifre</label><input id="ap" type="password" autocomplete="current-password" onkeydown="if(event.key===\'Enter\')login()"><div style="height:14px"></div><button class="btn" onclick="login()"><span>Giriş yap</span><span>→</span></button><div id="ae" style="color:#dc2626;font-size:13px;margin-top:8px"></div></div>';
  }else{
    loadOrd();var nw=ORD.filter(ordLive).length;
    h+='<div style="margin-top:8px"><span class="st '+(DB?'o':'c')+'">'+(DB?(PERR?'Veritabanı bağlı ama okuma hatası: '+PERR+' (Firestore kurallarını yayınladınız mı?)':(ORDERR?'Siparişler okunamıyor: '+ORDERR+'. Hesap: '+esc(AU&&AU.currentUser?AU.currentUser.email:'?')+' · UID: '+esc(AU&&AU.currentUser?AU.currentUser.uid:'?')+' — bu UID Firestore kurallarındaki isAdmin listesinde yazılı olmalı, sonra Publish edin.':'Canlı veritabanı bağlı · '+ORD.length+' sipariş')):'Yerel mod: veriler yalnızca bu tarayıcıda'+(WHY?' – '+WHY:''))+'</span></div>';
    h+='<div id="cbar">'+cbarHtml()+'</div>';
    if(!(AU&&DB))courLocal();
    var NAV=[["o","🧾","Siparişler"],["r","📊","Rapor"],["p","🍔","Ürünler"],["u","🛵","Kuryeler"],["s","🏪","Dükkan"],["t","🎨","Görünüm"],["c","🏷️","İndirim"],["k","📣","Reklamlar"],["y","⭐","Sadakat"]];
    var ordMain='<button class="sm" onclick="admDraw()">↻ Yenile</button>'+ordHtml();
    var setBody=function(){return tab==="s"?shopHtml():tab==="t"?themeHtml():tab==="c"?cpHtml():tab==="r"?rptHtml():tab==="k"?adsHtml():tab==="y"?loyHtml():tab==="u"?courHtml():prodHtml()};
    if(isMob()){
      var cur=NAV.filter(function(x){return x[0]===tab})[0];
      h+='<div class="mnav"><button class="mset'+(tab!=="o"?' on':'')+'" onclick="admDr(true)"><i>⚙</i><span>'+(tab!=="o"?esc(cur[2]):'Ayarlar')+'</span></button><button class="mord'+(tab==="o"?' on':'')+'" onclick="setTab(\'o\')"><i>🧾</i><span>Siparişler</span>'+(nw?'<b>'+nw+'</b>':'')+'</button></div>';
      h+='<div class="adm-main">'+(tab==="o"?ordMain:setBody())+'</div>';
      var menu=NAV.slice(1).map(function(x){return '<button class="dri'+(tab===x[0]?' on':'')+'" onclick="admGo(\''+x[0]+'\')"><i>'+x[1]+'</i><span>'+x[2]+'</span><em>›</em></button>'}).join("");
      h+='<div class="adm-bd'+(SDOPEN?' open':'')+'" id="admbd" onclick="admDr(false)"></div><aside class="adm-dr'+(SDOPEN?' open':'')+'" id="admdr" aria-label="Ayarlar"><div class="dr-h"><b>⚙ Ayarlar</b><button class="ib" style="font-size:18px" onclick="admDr(false)" aria-label="Kapat">✕</button></div><div class="dr-b">'+menu+'</div></aside>';
    }else{
    var lay='<div class="adm-lay"><nav class="adm-nav" aria-label="Yönetici menüsü">';
    NAV.forEach(function(x,k){lay+='<button class="nv'+(tab===x[0]?' on':'')+'" onclick="setTab(\''+x[0]+'\')"><i>'+x[1]+'</i><span>'+x[2]+'</span>'+(x[0]==="o"&&nw?'<b>'+nw+'</b>':'')+'</button>';if(k===0)lay+='<em class="nvh">Ayarlar</em>'});
    lay+='</nav><div class="adm-main">'+(tab==="o"?ordMain:setBody())+'</div></div>';
    h+=lay;
    }
  }
  $("adm").innerHTML=h+'</div>';
  if(ADMIN&&tab==="p"&&FORM)dzDraw();
  if(ADMIN&&tab==="t"){thDz();thPrev()}
  if(ADMIN&&tab==="s")lgDz();
  if(ADMIN&&tab==="k"&&ADF){adzDraw();adPrev()}
}

/* ===== Yönetici ekranı /admin adresinden açılır; sayfada yönetici düğmesi gösterilmez ===== */
function admPath(){return /^\/admin\/?$/i.test(location.pathname)}

function admHideBtns(){[].forEach.call(document.querySelectorAll('[onclick*="openAdmin("]'),function(b){if(!$("adm").contains(b))b.style.display="none"})}

function admRoute(){if(admPath())openAdmin();else if($("adm").style.display==="block")closeAdmin()}
