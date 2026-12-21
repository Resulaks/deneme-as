/* Ana sayfa reklam/kampanya bandı */
function adNorm(d){
  var a=Object.assign({on:true,sec:5,slides:[]},d||{});
  a.slides=(Array.isArray(a.slides)?a.slides:[]).map(function(s){return{
    id:String(s.id||"a"+Math.random().toString(36).slice(2,8)),
    img:(s.img&&IMGOK.test(String(s.img)))?s.img:"",
    tag:String(s.tag||""),title:String(s.title||""),text:String(s.text||""),btn:String(s.btn||""),gc:String(s.gc||""),
    bg:HEX.test(s.bg||"")?s.bg:"#15803d",live:s.live!==false,to:String(s.to||"")}});
  a.on=a.on!==false;a.sec=Math.max(3,Math.min(15,Math.round(+a.sec)||5));
  return a;
}

function adList(){
  if(!ADS.on)return[];var today=dkey(new Date());
  return ADS.slides.filter(function(s){return s.live&&(!s.to||s.to>=today)&&(s.img||s.title||s.text)});
}

function slideHtml(s,on,i){
  var bg=s.img?"background-image:url('"+s.img+"')":"background:linear-gradient(120deg,"+s.bg+",color-mix(in srgb,"+s.bg+" 55%,#000))";
  var ht=s.title||s.text||s.tag||s.btn;
  return '<div class="ads-s'+(on?' on':'')+'" style="'+bg+'">'+(ht?'<div class="ads-sc"></div><div class="ads-t">'+
    (s.tag?'<span class="ads-tag">'+esc(s.tag)+'</span>':'')+(s.title?'<b>'+esc(s.title)+'</b>':'')+(s.text?'<span>'+esc(s.text)+'</span>':'')+
    (s.btn?'<button class="ads-b"'+(i>=0?' onclick="adGo('+i+')"':'')+'>'+esc(s.btn)+'</button>':'')+'</div>':'')+'</div>';
}

function adsRender(){
  var box=$("ads"),hero=$("hero");if(!box)return;
  clearInterval(adT);adT=null;ADL=adList();
  if(!ADL.length){box.style.display="none";hero.classList.remove("cp");return}
  hero.classList.add("cp");box.style.display="";box.classList.toggle("one",ADL.length<2);
  $("adst").innerHTML=ADL.map(function(s,i){return slideHtml(s,i===0,i)}).join("");
  $("add").innerHTML=ADL.length>1?ADL.map(function(_,i){return '<button class="'+(i===0?'on':'')+'" aria-label="Reklam '+(i+1)+'" onclick="adShow('+i+',true)"></button>'}).join(""):"";
  adI=0;adStart();
}

function adShow(i,user){
  var s=$("adst").children,n=s.length;if(!n)return;adI=(i+n)%n;
  [].forEach.call(s,function(e,k){e.classList.toggle("on",k===adI)});
  [].forEach.call($("add").children,function(e,k){e.classList.toggle("on",k===adI)});
  if(user)adStart();
}

function adStart(){
  clearInterval(adT);adT=null;if($("adst").children.length<2)return;
  adT=setInterval(function(){if(!adHold&&!document.hidden)adShow(adI+1)},Math.max(3,Math.min(15,+ADS.sec||5))*1000);
}

function adGo(i){
  var s=ADL[i];if(!s||!s.gc)return;var gi=-1;MENU.forEach(function(g,k){if(g.c===s.gc)gi=k});
  var e=gi>=0&&$("g"+gi);if(e)e.scrollIntoView({behavior:"smooth",block:"start"});
}

function loadAdsLocal(){try{var c=JSON.parse(localStorage.getItem("ads")||"null");if(c){ADS=adNorm(c);adsRender()}}catch(e){}}
