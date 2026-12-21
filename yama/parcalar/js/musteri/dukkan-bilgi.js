/* Dükkan bilgileri penceresi (adres, saatler, sosyal medya) */
function openInfo(){
  var n=new Date(),ti=(n.getDay()+6)%7,mi=n.getHours()*60+n.getMinutes(),h=INFO.hours[ti],open=false;
  open=!isClosed();
  var C=CFG,wa=/^\d{11,15}$/.test(String(PHONE)),tel=String(INFO.tel||"").replace(/[^0-9+]/g,"");
  var s='<h3><span style="display:flex;align-items:center;gap:12px;min-width:0">'+(logoOk(C.logo)?'<img class="logo" src="'+C.logo+'" alt="">':'')+'<span>'+esc(SHOP)+'</span></span><button onclick="closeInfo()" aria-label="Kapat">×</button></h3>';
  s+='<div><span class="st '+(open?'o':'c')+'">'+(open?'Şu an açık':'Şu an kapalı')+'</span></div>';
  s+='<div class="qa">'+(tel?'<a class="qb" href="tel:'+tel+'">📞<span>Ara</span></a>':'')+(wa?'<a class="qb" target="_blank" rel="noopener" href="https://wa.me/'+PHONE+'">💬<span>WhatsApp</span></a>':'')+'<a class="qb" target="_blank" rel="noopener" href="'+mapsUrl()+'">🧭<span>Yol tarifi</span></a></div>';
  if(INFO.about)s+='<div class="ic"><h4>Hakkımızda</h4><p>'+esc(INFO.about).replace(/\n/g,"<br>")+'</p></div>';
  s+='<div class="ic"><h4>Çalışma saatleri</h4>';
  INFO.hours.forEach(function(x,i){s+='<div class="hr'+(i==ti?' today':'')+'"><span>'+esc(x[0])+'</span><span>'+(x[1]?esc(x[1])+' – '+esc(x[2]):'Kapalı')+'</span></div>'});
  s+='</div><div class="ic"><h4>İletişim ve teslimat</h4>';
  s+='<div class="ir"><b>📍 Adres</b><span>'+esc(INFO.addr)+'</span></div>';
  if(tel)s+='<div class="ir"><b>📞 Telefon</b><a href="tel:'+tel+'">'+esc(INFO.tel)+'</a></div>';
  if(C.email)s+='<div class="ir"><b>✉️ E-posta</b><a href="mailto:'+esc(C.email)+'">'+esc(C.email)+'</a></div>';
  s+='<div class="ir"><b>🛵 Teslimat</b><span>'+esc(INFO.area)+' · Min. sepet '+tl(minVal())+' · '+feeTxt()+(covOn()?' · En fazla '+kmTxt(+CFG.km)+' km':'')+'</span></div>';
  s+='<div class="ir"><b>💵 Ödeme</b><span>'+esc(INFO.pay)+'</span></div></div>';
  var so=SOC.map(function(o){var u=socUrl(o[0],C[o[0]]);return u?'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+o[2]+' '+o[1]+'</a>':""}).join("");
  if(so)s+='<div class="ic"><h4>Bizi takip edin</h4><div class="soc">'+so+'</div></div>';
  s+='<div class="ic"><h4>Görünüm</h4><div class="seg">'+[["light","☀️ Açık"],["dark","🌙 Koyu"]].map(function(m){return '<button class="'+(MODE===m[0]?'on':'')+'" onclick="setMode(\''+m[0]+'\')">'+m[1]+'</button>'}).join("")+'</div></div>';
  $("info").innerHTML=s;$("ov3").style.display="flex";
}

function closeInfo(){$("ov3").style.display="none"}

function logoOk(x){return !!x&&IMGOK.test(String(x))}

function socUrl(k,v){
  v=String(v||"").trim();if(!v)return "";
  if(/^https?:\/\//i.test(v))return v;
  if(/^[a-z][a-z0-9+.\-]*:/i.test(v))return "";   /* javascript: vb. engellenir */
  var u=v.replace(/^@/,"");
  if(/[.\/]/.test(u)&&!/\s/.test(u))return "https://"+u;
  if(/\s/.test(u))return "";
  var b={ig:"https://instagram.com/",fb:"https://facebook.com/",tw:"https://x.com/",tt:"https://tiktok.com/@",yt:"https://youtube.com/@",web:"https://"}[k];
  return b+u;
}

function mapsUrl(){var sl=shopLoc();return "https://www.google.com/maps/search/?api=1&query="+(sl?sl.lat+","+sl.lng:encodeURIComponent(INFO.addr||SHOP))}
