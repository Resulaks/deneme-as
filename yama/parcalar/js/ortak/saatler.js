/* Çalışma saatleri, açık/kapalı durumu ve kapalı uyarıları */
function hoursOn(){return !(CFG&&CFG.autoHrs===false)}

function winOf(h){return(h&&h[1]&&h[2])?[mm(h[1]),mm(h[2])]:null}

function openNow(){
  var H=INFO.hours;
  if(!H||H.length<7||!H.some(function(h){return h&&h[1]&&h[2]}))return true;   /* saat tanımlı değilse kısıtlama yok */
  var n=new Date(),ti=(n.getDay()+6)%7,mi=n.getHours()*60+n.getMinutes(),t=winOf(H[ti]);
  if(t){
    if(t[1]>t[0]){if(mi>=t[0]&&mi<t[1])return true}
    else if(t[1]<t[0]){if(mi>=t[0])return true}
    else return true;                                   /* aynı saat = 24 saat açık */
  }
  var p=winOf(H[(ti+6)%7]);                              /* dünden gece yarısını aşan vardiya */
  return !!(p&&p[1]<p[0]&&mi<p[1]);
}

function isClosed(){return !!(CFG&&CFG.closed)||(hoursOn()&&HRSOK&&!openNow()&&!(CFG&&CFG.sched))}

function hoursTodayTxt(){var h=INFO.hours[(new Date().getDay()+6)%7];return h&&h[1]?h[1]+"–"+h[2]:""}

function nextOpenTxt(){
  var H=INFO.hours,n=new Date(),ti=(n.getDay()+6)%7,mi=n.getHours()*60+n.getMinutes();
  for(var d=0;d<8;d++){
    var h=H[(ti+d)%7];if(!h||!h[1])continue;
    if(d===0&&mm(h[1])<=mi)continue;
    return d===0?"bugün "+h[1]:d===1?"yarın "+h[1]:h[0]+" "+h[1];
  }
  return"";
}

function closedText(){
  if(CFG&&CFG.closed)return"⛔ "+(CFG.msg||"Yoğunluk nedeniyle şu an sipariş alamıyoruz. Lütfen daha sonra tekrar deneyin.");
  var nx=nextOpenTxt(),ht=hoursTodayTxt();
  return"⛔ İşletmemiz şu an kapalı."+(nx?" Açılış: "+nx+".":"")+(ht?" (Bugünkü çalışma saatleri: "+ht+")":"")+" Kapalıyken sipariş alınamaz.";
}

function closedMsg(){toast(closedText(),5000)}

function applyClosed(){
  var cl=isClosed(),was=CLSTATE,man=!!(CFG&&CFG.closed);CLSTATE=cl;
  var b=$("closedbar"),n=$("clsn");
  if(cl){
    var nx=nextOpenTxt(),ht=hoursTodayTxt();
    b.style.display="block";b.textContent=man?"⛔ Şu an sipariş alınmıyor":"⛔ İşletmemiz kapalı"+(nx?" · Açılış: "+nx:"");
    n.innerHTML='<b>'+(man?'⛔ Şu an sipariş alamıyoruz':'⛔ İşletmemiz şu an kapalı')+'</b><span>'+esc(man?(CFG.msg||"Yoğunluk nedeniyle şu an sipariş alamıyoruz. Lütfen daha sonra tekrar deneyin."):("Açılış: "+(nx||"-")+(ht?" · Bugünkü çalışma saatleri "+ht:"")))+'</span><small>Menüyü inceleyebilirsiniz, ancak kapalıyken sepete ürün eklenemez ve sipariş verilemez. Mevcut siparişinizi takip edebilirsiniz.</small>';
    n.style.display="block";
  }else if(hoursOn()&&HRSOK&&!openNow()&&CFG&&CFG.sched&&!(CFG&&CFG.closed)){b.style.display="none";b.textContent="";n.innerHTML='<b>🗓 İşletmemiz şu an kapalı</b><span>Açılış: '+esc(nextOpenTxt()||"-")+'</span><small>İleri tarihli sipariş verebilirsiniz: ürünleri sepete ekleyin, ödeme adımında teslim gün ve saatini seçin.</small>';n.style.display="block"}else{b.style.display="none";b.textContent="";n.style.display="none";n.innerHTML=""}
  document.body.classList.toggle("closed",cl);
  if(cl&&was!==true){closeItem();closeCart();if(was===false)toast("⛔ İşletmemiz kapandı. Yeni sipariş alınmıyor.",5000)}
  if(was!==cl){upd();if(typeof drawCbar==="function")drawCbar()}
}

function hoursClosed(){return hoursOn()&&HRSOK&&!openNow()}

function zp2(n){return(n<10?"0":"")+n}

function fmtLead(m){return m>=60&&m%60===0?(m/60)+" saat":m+" dk"}

function dayWin(d){
  var H=INFO.hours,ti=(d.getDay()+6)%7,t;
  if(!H||H.length<7||!H.some(function(x){return x&&x[1]&&x[2]}))t=[600,1320];
  else{t=winOf(H[ti]);if(!t)return null}
  var base=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),o=t[0],c=t[1];if(c<=o)c+=1440;
  return[base+o*60000,base+c*60000];
}

function slotsFor(off){
  var step=Math.max(5,+CFG.schedStep||15)*60000,last=Math.max(0,+CFG.schedLast||0)*60000,d=new Date();d.setDate(d.getDate()+off);
  var w=dayWin(d),out=[];if(!w)return out;
  var from=Math.max(w[0],Date.now()+leadMin()*60000),end=w[1]-last,t=Math.ceil(from/step)*step;
  for(;t<=end;t+=step)out.push(t);
  return out;
}

function dayLbl(o){if(o===0)return"Bugün";if(o===1)return"Yarın";var d=new Date();d.setDate(d.getDate()+o);return d.toLocaleDateString("tr-TR",{weekday:"long",day:"numeric",month:"long"})}

function atTxt(ms){
  var d=new Date(ms),n=new Date(),a=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(),b=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),df=Math.round((b-a)/864e5);
  return(df===0?"Bugün":df===1?"Yarın":d.toLocaleDateString("tr-TR",{day:"numeric",month:"long"}))+" "+zp2(d.getHours())+":"+zp2(d.getMinutes());
}
