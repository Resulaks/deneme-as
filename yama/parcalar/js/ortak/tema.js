/* Açık/koyu mod ve tema renkleri (müşteri tarafı) */
function lum(h){var m=/^#([0-9a-f]{6})$/i.exec(h||"");if(!m)return .5;var n=parseInt(m[1],16);return(.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))/255}

function themeCss(c){
  var v={},hb="",hc="",ok=function(x,d){return HEX.test(x||"")?x:d};
  if(c.cust){
    var bg=ok(c.bg,"#ffffff"),tx=ok(c.tx,"#1a1a1a"),ac=ok(c.ac,"#16a34a");
    v={"--bg":bg,"--tx":tx,"--ac":ac,"--card":"color-mix(in srgb,"+tx+" 7%,"+bg+")","--br":"color-mix(in srgb,"+tx+" 15%,"+bg+")","--mu":"color-mix(in srgb,"+tx+" 62%,"+bg+")","--ac2":lum(ac)>.6?"#111111":"#ffffff"};
    hb="linear-gradient(120deg,"+ok(c.h1,"#15803d")+","+ok(c.h2,"#0f172a")+")";hc=ok(c.htx,"#ffffff");
  }
  if(c.himg&&IMGOK.test(String(c.himg)))hb='linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)),url("'+c.himg+'") center/cover';
  return{v:v,hb:hb,hc:hc};
}

function modeIcon(){var b=$("thbtn");if(b){b.textContent=MODE==="dark"?"🌙":"☀️";b.title=MODE==="dark"?"Açık moda geç":"Koyu moda geç"}}

function setMode(m){
  MODE=m==="dark"?"dark":"light";
  try{localStorage.setItem("thm",MODE)}catch(e){}
  document.documentElement.setAttribute("data-theme",MODE);
  applyTheme(CFG);
  if($("ov3")&&$("ov3").style.display==="flex")openInfo();
}

function cycleMode(){setMode(MODE==="dark"?"light":"dark")}

function applyTheme(c){
  var st=document.body.style,h=$("hero").style,T=themeCss(c);
  if(c.cust&&MODE==="dark")T.v={"--ac":T.v["--ac"],"--ac2":T.v["--ac2"]};   /* koyu modda yalnızca vurgu rengi korunur */
  THV.forEach(function(k){if(T.v[k])st.setProperty(k,T.v[k]);else st.removeProperty(k)});
  h.background=T.hb;h.color=T.hc;
  st.fontFamily=FONTS[c.font]||FONTS[""];
  modeIcon();
}
