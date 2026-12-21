/* Fiş yazdırma */
function prnSave(){
  PRN.w=+$("prw").value===58?58:80;PRN.auto=$("pra").checked;PRN.big=$("prb").checked;
  PRN.copies=Math.max(1,Math.min(5,Math.round(+$("prc").value)||1));
  try{localStorage.setItem("prn",JSON.stringify(PRN))}catch(e){}
}

function prnPanel(){
  return '<details class="fc" style="margin:0 0 12px"'+(PRNOPEN?' open':'')+' ontoggle="PRNOPEN=this.open"><summary style="cursor:pointer;font-weight:700">🖨 Fiş yazıcı ayarları</summary>'+
    '<div class="g2"><div><label class="f">Kağıt genişliği</label><select id="prw" onchange="prnSave()"><option value="80"'+(PRN.w===80?' selected':'')+'>80 mm</option><option value="58"'+(PRN.w===58?' selected':'')+'>58 mm</option></select></div>'+
    '<div><label class="f">Kopya sayısı</label><input id="prc" type="number" min="1" max="5" value="'+PRN.copies+'" onchange="prnSave()"></div></div>'+
    '<label class="swr" style="margin-top:14px"><span>Kabul edince otomatik yazdır<small>“Kabul et”e basınca fiş kendiliğinden çıkar</small></span><span class="sw"><input type="checkbox" id="pra"'+(PRN.auto?' checked':'')+' onchange="prnSave()"><i></i></span></label>'+
    '<label class="swr" style="margin-top:14px"><span>Büyük yazı<small>Fiş yazısını biraz büyütür</small></span><span class="sw"><input type="checkbox" id="prb"'+(PRN.big?' checked':'')+' onchange="prnSave()"><i></i></span></label>'+
    '<button class="sm" style="margin-top:14px" onclick="prnTest()">Deneme fişi yazdır</button> <button class="sm" style="margin-top:14px" onclick="ordNoReset()">Sipariş no’yu 0001’den başlat</button>'+
    '<div class="hint" style="margin-top:8px">Bu ayarlar yalnızca bu cihazda/tarayıcıda saklanır. Her siparişin altındaki 🖨 Yazdır düğmesi istediğiniz zaman fişi tekrar çıkarır.</div></details>';
}

function rmny(x){return(+x||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})+" TL"}

function rcBody(o){
  var d=new Date(o.ts),no=ordNo(o);
  var h='<div class="rc"><div class="c t1">'+esc(SHOP)+'</div><div class="c t2">SİPARİŞ FİŞİ</div><div class="hr"></div>';
  h+='<div class="r big"><span>Sipariş No</span><span>#'+no+'</span></div><div class="r s"><span>'+d.toLocaleDateString("tr-TR")+'</span><span>'+d.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})+'</span></div><div class="hr"></div>';
  h+='<div class="big">'+esc(o.name)+'</div><div>'+esc(o.phone)+'</div>'+(o.typ==="pickup"?'<div class="box big">*** GEL-AL ***</div>':'<div class="box big">'+esc(o.addr)+'</div>')+(+o.at>0?'<div class="box big">TESLİM: '+esc(o.atTxt||atTxt(+o.at))+'</div>':'');
  if(o.km!=null&&o.km!=="")h+='<div class="s">Mesafe: '+esc(String(o.km).replace(".",","))+' km</div>';
  h+='<div class="hr"></div>';
  (o.items||[]).forEach(function(x){
    h+='<div class="r"><span>'+esc(x.q)+' x '+esc(x.n)+'</span><span>'+rmny((+x.u||0)*(+x.q||0))+'</span></div>';
    (x.d||[]).forEach(function(t){h+='<div class="d">'+esc(t)+'</div>'});
  });
  h+='<div class="hr"></div>';
  h+='<div class="r"><span>Ara toplam</span><span>'+rmny(o.sub)+'</span></div>';
  if(+o.disc)h+='<div class="r"><span>İndirim'+(o.coupon?' ('+esc(o.coupon)+')':'')+'</span><span>-'+rmny(o.disc)+'</span></div>';
  if(+o.ptsVal)h+='<div class="r"><span>Puan indirimi</span><span>-'+rmny(o.ptsVal)+'</span></div>';
  if(+o.pkd)h+='<div class="r"><span>Gel-al indirimi</span><span>-'+rmny(o.pkd)+'</span></div>';
  h+='<div class="r"><span>'+(o.typ==="pickup"?'Gel-al':'Teslimat')+'</span><span>'+(+o.fee?rmny(o.fee):'Ücretsiz')+'</span></div>';
  if(+o.fill)h+='<div class="r"><span>Min. sepet farkı</span><span>'+rmny(o.fill)+'</span></div>';
  h+='<div class="hr"></div>';
  h+='<div class="r tot"><span>TOPLAM</span><span>'+rmny(o.total)+'</span></div><div class="hr"></div>';
  h+='<div class="big">ÖDEME: '+esc(o.pay)+'</div>';
  if(o.cn)h+='<div class="s">Kurye: '+esc(o.cn)+'</div>';
  if(o.note)h+='<div class="box">NOT: '+esc(o.note)+'</div>';
  return h+'<div class="c" style="margin-top:8px">Afiyet olsun!</div></div>';
}

function receiptDoc(o,n){
  var wmm=PRN.w===58?48:72,fs=PRN.big?(PRN.w===58?14:16):(PRN.w===58?12:14);
  var css='@page{margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}body{width:'+wmm+'mm;color:#000;font:700 '+fs+'px/1.3 Arial,Helvetica,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
    '.rc{width:'+wmm+'mm;padding:2mm 1mm 8mm;page-break-after:always;break-after:page}.rc:last-child{page-break-after:auto;break-after:auto}.c{text-align:center}'+
    '.t1{font-size:'+(fs+6)+'px;font-weight:900}.t2{font-size:'+(fs+1)+'px;letter-spacing:2px;margin-top:2px}.hr{border-top:2px dashed #000;margin:6px 0}'+
    '.r{display:flex;justify-content:space-between;gap:6px}.r span:last-child{white-space:nowrap}.d{font-weight:400;font-size:'+(fs-1)+'px;padding-left:10px}.s{font-size:'+(fs-2)+'px;font-weight:400}'+
    '.big{font-size:'+(fs+1)+'px}.tot{font-size:'+(fs+5)+'px;font-weight:900}.box{border:2px solid #000;padding:4px;margin:5px 0;word-break:break-word}';
  var one=rcBody(o),body="";for(var i=0;i<n;i++)body+=one;
  return '<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Fiş</title><style>'+css+'</style></head><body>'+body+'</body></html>';
}

function printOrder(o,n){
  var f=document.createElement("iframe");
  f.setAttribute("aria-hidden","true");
  f.style.cssText="position:fixed;left:-9999px;top:0;width:"+(PRN.w===58?"58mm":"80mm")+";height:400px;border:0";
  document.body.appendChild(f);
  var w=f.contentWindow,d=w.document;d.open();d.write(receiptDoc(o,n||PRN.copies||1));d.close();
  setTimeout(function(){
    try{w.focus();w.print()}catch(e){alert("Yazdırma başlatılamadı. Tarayıcı ayarlarından yazdırmaya izin verildiğinden emin olun.")}
    setTimeout(function(){if(f.parentNode)f.parentNode.removeChild(f)},120000);
  },250);
}

function prnIdx(i){var o=ORD[i];if(o)printOrder(o)}

function prnTest(){
  printOrder({id:"o1700000001234",ts:Date.now(),name:"Deneme Müşteri",phone:"0532 000 00 00",addr:"Örnek Mah. Deneme Sk. No:5 Kat/Daire: 3, Nilüfer / Bursa",pay:"Kapıda nakit",note:"Acısız olsun, zili çalmayın",km:2.4,sub:300,fee:20,disc:30,coupon:"DENEME10",total:290,status:"Yeni",items:[{n:"Tavuk Döner Dürüm",q:2,u:150,d:["Porsiyon: 1,5 porsiyon","Kaşar peyniri","Turşusuz"]}]},1);
}
