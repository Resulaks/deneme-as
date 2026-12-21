/* Sipariş numarası, gönderme ve kaydetme */
function pay(){return document.querySelector('input[name=pay]:checked').value}

function payUI(){$("cashbox").style.display=pay()==="Kapıda Nakit"?"block":"none"}

/* ===== MESAFEYE GÖRE MİNİMUM SEPET / TESLİMAT + HESAPLAMA ===== */
function newOid(){
  var a="abcdefghijklmnopqrstuvwxyz0123456789",r="";
  try{var u=new Uint8Array(12);crypto.getRandomValues(u);for(var i=0;i<12;i++)r+=a.charAt(u[i]%36)}catch(e){for(var j=0;j<12;j++)r+=a.charAt(Math.floor(Math.random()*36))}
  return "o"+Date.now()+"x"+r;
}

function ordNo(o){if(o&&+o.no>0)return String(Math.floor(+o.no)).padStart(4,"0");return (String(o&&o.id||"").split("x")[1]||"").replace(/[^a-z0-9]/gi,"").slice(-4).toUpperCase()||"----"}

async function send(){
  if(isClosed()){alert(closedText());closeCart();return}
  var t=sum();if(!t.n)return;
  if(soldWarn())return;
  var v=function(i){return $(i).value.trim()};
  readAddr("c_");var a=ADDR,pk=isPick();
  if(!pickOn())ORDM.t="delivery";if(!schedOn())ORDM.when="now";else if(mustSched())ORDM.when="later";
  var when=0;
  if(ORDM.when==="later"){when=+ORDM.at||0;if(!when||slotsFor(ORDM.day||0).indexOf(when)<0){renderCform();alert("Lütfen teslim günü ve saatini seçin (seçtiğiniz saat artık uygun değil olabilir).");return}}
  if(pk?(!a.nm||!a.ph):(!a.nm||!a.ph||!a.ilce||!a.mah||!a.sok||!a.bina)){alert(pk?"Lütfen ad ve telefon alanlarını doldurun.":"Lütfen ad, telefon, ilçe, mahalle, sokak ve bina no alanlarını doldurun.");return}
  var cov=pk?{state:"none"}:covInfo();
  if(cov.state==="out"){covUI();alert("⚠️ Kapsama alanı dışındasınız. Adresiniz dükkanımıza yaklaşık "+kmTxt(cov.km)+" km uzaklıkta; teslimat alanımız en fazla "+kmTxt(+CFG.km)+" km.");return}
  if(cov.state==="unknown"||cov.state==="busy"){
    if(cov.state==="unknown")verifyAddr("c_",true);
    alert("Adresinizin teslimat alanında olup olmadığı kontrol ediliyor. Birkaç saniye sonra “Siparişi Gönder”e tekrar basın.");return}
  if(!pk&&zonesOn()&&curKm()==null&&!ADDR.nf){if(!VBUSY)verifyAddr("c_",true);alert("Adresinizin mesafesine göre teslimat ücreti hesaplanıyor. Birkaç saniye sonra “Siparişi Gönder”e tekrar basın.");return}
  var cc0=calc();if(cc0.pr.block){alert("Minimum sipariş tutarı "+tl(cc0.pr.min)+(cc0.pr.z&&cc0.pr.km!=null?" ("+kmTxt(cc0.pr.km)+" km için)":"")+".");return}
  var kk=pk?null:(cov.km!=null?cov.km:curKm()),km=kk!=null?Math.round(kk*10)/10:null,lat=(!pk&&a.lat!=null)?+a.lat:null,lng=(!pk&&a.lng!=null)?+a.lng:null,line=pk?"Gel-al (dükkandan teslim alınacak)":addrLine(a);
  var cc=calc(),dsc=cc.cd,cpn=(dsc>0&&COUPON)?COUPON.code:"",tot=cc.total;
  var m="*Yeni Sipariş"+(pk?" – GEL-AL":"")+" – "+SHOP+"*\n"+(when?"⏰ *İleri tarihli:* "+atTxt(when)+"\n":"")+"\n";
  cart.forEach(function(l){var x=MENU[l.gi].i[l.xi];
    m+=l.q+" x "+x.n+" – "+tl(l.u*l.q)+"\n";
    det(l).forEach(function(d){m+="   • "+d+"\n"})});
  m+="\nAra toplam: "+tl(t.s)+"\n"+(dsc?"İndirim ("+cpn+"): -"+tl(dsc)+"\n":"")+(cc.pd?"Puan indirimi ("+cc.pts+" puan): -"+tl(cc.pd)+"\n":"")+(cc.pk?"Gel-al indirimi: -"+tl(cc.pk)+"\n":"")+(pk?"Gel-al: teslimat yok\n":"Teslimat: "+(cc.fee?tl(cc.fee):"Ücretsiz")+"\n")+(cc.fill?"Min. sepet farkı: "+tl(cc.fill)+"\n":"")+"*Toplam: "+tl(tot)+"*\n";
  m+="\n*Ödeme:* "+pay();
  if(pay()==="Kapıda Nakit"&&v("cash"))m+=" (para üstü için "+tl(+v("cash"))+" verilecek)";
  m+="\n\n*Ad:* "+a.nm+"\n*Tel:* "+a.ph+(pk?"\n*Teslim:* Gel-al":"\n*Adres:* "+line);
  if(!pk&&a.tarif)m+="\n*Tarif:* "+a.tarif;
  if(km!=null)m+="\n*Mesafe:* "+kmTxt(km)+" km";
  if(lat!=null&&lng!=null)m+="\n*Konum:* https://maps.google.com/?q="+lat+","+lng;
  if(v("nt"))m+="\n*Not:* "+v("nt");
  var pm=pay()+((pay()==="Kapıda Nakit"&&v("cash"))?" (para üstü için "+tl(+v("cash"))+")":"");
  var ord={id:newOid(),ts:Date.now(),name:a.nm,phone:a.ph,addr:line+(!pk&&a.tarif?" ("+a.tarif+")":""),pay:pm,note:v("nt"),sub:t.s,fee:cc.fee,fill:cc.fill,disc:dsc,coupon:cpn,pts:cc.pts,ptsVal:cc.pd,lk:phKey(a.ph),typ:pk?"pickup":"delivery",at:when,atTxt:when?atTxt(when):"",pkd:cc.pk||0,total:tot,status:"Yeni",km:km,lat:lat,lng:lng,cov:cov.state,items:cart.map(function(l){return {n:MENU[l.gi].i[l.xi].n,q:l.q,u:l.u,d:det(l)}})};
  if(SENDING)return;SENDING=true;
  var sr;try{sr=await saveOrder(ord)}finally{SENDING=false}
  if(sr===false){
    if(confirm("Siparişiniz sisteme kaydedilemedi. İnternet bağlantınızı kontrol edin.\n\nSiparişi WhatsApp ile işletmeye göndermek ister misiniz?"))location.href="https://wa.me/"+PHONE+"?text="+encodeURIComponent(m);
    return;
  }
  myOrderAdd(ord,a);
  if(sr==="local")window.open("https://wa.me/"+PHONE+"?text="+encodeURIComponent(m),"_blank");
  if($("rem").checked&&!pk)upsertAddr(ADDR.label);
  ORDM.when="now";ORDM.at=0;
  cart=[];COUPON=null;LYST.use=false;LYST.loaded=false;save();upd();closeCart();
  window.scrollTo({top:0,behavior:"smooth"});toast("Siparişiniz alındı ✓"+(when?" "+atTxt(when)+" için planlandı.":"")+" Durumunu sayfanın üstünden takip edebilirsiniz.");
}

/* --- Siparişler --- */
function localSaveOrder(o){try{var nn=(+localStorage.getItem("orderNo")||0)+1;localStorage.setItem("orderNo",String(nn));o.no=nn;var a=JSON.parse(localStorage.getItem("orders")||"[]");a.unshift(o);localStorage.setItem("orders",JSON.stringify(a.slice(0,200)))}catch(e){}}

async function saveOrder(o){
  if(AU&&DB){
    try{
      var cref=DB.doc("counters/orders"),oref=DB.collection("orders").doc(o.id);
      await DB.runTransaction(async function(t){
        var sn=await t.get(cref),n=(sn.exists?(+sn.data().n||0):0)+1;
        o.no=n;t.set(cref,{n:n});t.set(oref,JSON.parse(JSON.stringify(o)));
      });
      return true;
    }catch(e1){
      console.warn("Sıra numarası alınamadı (kurallar yayında mı?), numarasız kaydediliyor",e1);delete o.no;
      try{await DB.collection("orders").doc(o.id).set(JSON.parse(JSON.stringify(o)));return true}
      catch(e){console.error("Sipariş kaydedilemedi",e);return false}
    }
  }
  localSaveOrder(o);return "local";
}
