/* Fiyatlandırma: mesafe kademeleri, minimum sepet, teslimat ücreti, toplam */
function zonesList(){return(Array.isArray(CFG&&CFG.zones)?CFG.zones:[]).map(function(z){return{km:+z.km,min:+z.min||0,fee:+z.fee||0}}).filter(function(z){return z.km>0}).sort(function(a,b){return a.km-b.km})}

function zonesOn(){return !!shopLoc()&&zonesList().length>0}

function curKm(){var sl=shopLoc();if(!sl||ADDR.lat==null||ADDR.lng==null)return null;return distKm(sl.lat,sl.lng,+ADDR.lat,+ADDR.lng)}

function zoneFor(km){var Z=zonesList();if(km==null||!Z.length)return null;for(var i=0;i<Z.length;i++)if(km<=Z[i].km)return Z[i];return Z[Z.length-1]}

function minVal(){var p=pricing(0),m=p.min;if(zonesOn()&&p.km==null&&!(MINORDER>0))m=zonesList()[0].min;return m}

function feeTxt(){var p=pricing(0),f=p.fee;if(zonesOn()&&p.km==null){var a=zonesList().map(function(z){return z.fee}),lo=Math.min.apply(null,a),hi=Math.max.apply(null,a);if(lo!==hi)return tl(lo)+" – "+tl(hi);f=lo}return f?tl(f):"Ücretsiz"}

function mincTxt(){return "💳 Min. sepet "+tl(minVal())}

function pricing(sub){
  var km=curKm(),z=zoneFor(km);if(!z&&ADDR.nf&&zonesOn()){var ZL=zonesList();z=ZL[ZL.length-1]}var min=z?z.min:MINORDER,fee=z?z.fee:FEE;
  var pk=isPick();if(pk){z=null;min=+CFG.pickMin||0;fee=0}var fr=freeFrom();if(!pk&&fr>0&&sub>=fr)fee=0;
  var block=(CFG&&CFG.minMode==="block"),short=Math.max(0,r2(min-sub));
  return{km:pk?null:km,z:z,min:min,fee:fee,short:short,fill:block?0:short,block:block&&short>0,pk:pk,fr:fr};
}

function calc(){
  var sub=sum().s,pr=pricing(sub),cd=curDisc(),after=r2(sub-cd),pk=r2(pr.pk&&+CFG.pickDisc>0?after*Math.min(50,+CFG.pickDisc)/100:0),py=lyUse(r2(after-pk));
  return{sub:sub,pr:pr,cd:cd,pk:pk,pd:py.disc,pts:py.pts,fee:pr.fee,fill:pr.fill,total:r2(Math.max(0,after-pk-py.disc)+pr.fee+pr.fill)};
}
