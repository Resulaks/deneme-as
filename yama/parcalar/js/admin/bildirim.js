/* Müşteriye durum bildirimi (WhatsApp mesajları) */
function waNum(p){var d=String(p||"").replace(/\D/g,"");if(d.indexOf("00")===0)d=d.slice(2);if(d.length===11&&d.charAt(0)==="0")d="90"+d.slice(1);else if(d.length===10&&d.charAt(0)==="5")d="90"+d;return d.length>=11?d:""}

function notSave(){
  NOT.acc=$("nta").checked;NOT.way=$("ntw").checked;NOT.done=$("ntd").checked;
  try{localStorage.setItem("notif",JSON.stringify(NOT))}catch(e){}
}

function siteUrl(){return location.href.split(/[?#]/)[0]}

function etaTxt(){return String(CFG&&CFG.c1||"").replace(/^[^0-9A-Za-zÇĞİÖŞÜçğıöşü]+/,"").trim()}

function notMsg(o,v){
  var nm=o.name||"",no=ordNo(o),eta=etaTxt(),tot=tl(+o.total||0)+" ("+(o.pay||"kapıda ödeme")+")";
  if(v==="Onay")return"Merhaba "+nm+", "+SHOP+" siparişiniz (#"+no+") onaylandı ✅ "+(o.atTxt?o.atTxt+" için hazırlanacak":"")+(o.typ==="pickup"?" (gel-al)":"")+".\nTutar: "+tot;
  if(v==="Yolda"&&o.typ==="pickup")return"Merhaba "+nm+", siparişiniz (#"+no+") hazır 🏪 Gelip alabilirsiniz.\nAdres: "+(INFO.addr||SHOP)+"\nTutar: "+tot;
  if(v==="Hazırlanıyor")return"Merhaba "+nm+", "+SHOP+" siparişiniz (#"+no+") onaylandı ve hazırlanmaya başlandı 👨‍🍳"+(eta?"\nTahmini teslim süresi: "+eta:"")+"\nTutar: "+tot+"\nSiparişinizi buradan takip edebilirsiniz: "+siteUrl();
  if(v==="Yolda")return"Merhaba "+nm+", siparişiniz (#"+no+") yola çıktı 🛵"+(o.cn?"\nKuryemiz: "+o.cn:"")+"\nKısa süre içinde kapınızda olacak. Tutar: "+tot;
  if(v==="Teslim edildi")return"Merhaba "+nm+", siparişiniz (#"+no+") teslim edildi ✅ Afiyet olsun, bizi tercih ettiğiniz için teşekkür ederiz!"+(LOY.on?"\n⭐ Sadakat puanlarınız hesabınıza eklenecektir.":"");
  return"";
}

function waNotify(o,v){
  var on=(v==="Hazırlanıyor"||v==="Onay")?NOT.acc:v==="Yolda"?NOT.way:v==="Teslim edildi"?NOT.done:false;
  if(!on)return;
  var n=waNum(o.phone);if(!n){toast("Müşteri telefonu geçersiz, WhatsApp mesajı açılamadı.");return}
  var w=window.open("https://wa.me/"+n+"?text="+encodeURIComponent(notMsg(o,v)),"_blank");
  if(!w)toast("Tarayıcı WhatsApp penceresini engelledi. Açılır pencerelere izin verin.");
}

function notPanel(){
  var row=function(id,t,sm,on){return '<label class="swr" style="margin-top:14px"><span>'+t+'<small>'+sm+'</small></span><span class="sw"><input type="checkbox" id="'+id+'"'+(on?' checked':'')+' onchange="notSave()"><i></i></span></label>'};
  return '<details class="fc" style="margin:0 0 12px"'+(NOTOPEN?' open':'')+' ontoggle="NOTOPEN=this.open"><summary style="cursor:pointer;font-weight:700">💬 Müşteriye WhatsApp bildirimi</summary>'+
    '<div class="hint" style="margin-top:8px">Durumu değiştirdiğinizde müşterinin WhatsApp’ı hazır mesajla açılır, siz “Gönder”e basarsınız. Sipariş verildiğinde WhatsApp mesajı gitmez; müşteri durumu sitede takip eder.</div>'+
    row("nta","Kabul edilince","“Siparişiniz hazırlanıyor” mesajı",NOT.acc)+row("ntw","Yola çıkınca","“Siparişiniz yolda” mesajı (kurye adıyla)",NOT.way)+row("ntd","Teslim edilince","“Afiyet olsun” mesajı",NOT.done)+'</details>';
}
