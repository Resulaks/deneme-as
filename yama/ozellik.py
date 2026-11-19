#!/usr/bin/env python3
"""Gel-al, ileri tarihli/toplu sipariş, ücretsiz teslimat çubuğu, sepette öneri ve eski fiyat özelliklerini
public/index.html dosyasına ekler (güvenlik yaması uygulandıktan sonra çalıştırılır).

Kullanım (proje klasöründe):   py yama\\ozellik.py
Başka dosya için:              py yama\\ozellik.py yol\\index.html

- Atomiktir: değişikliklerden biri bile eşleşmezse HİÇBİR şey yazılmaz ve eşleşmeyenler listelenir.
- Yedek: yedek\\index.html.ozellik-oncesi (yoksa oluşturulur).
- İkinci kez çalıştırırsanız "zaten uygulanmış" der.
"""
import sys,os,shutil,json
YOL=sys.argv[1] if len(sys.argv)>1 else os.path.join("public","index.html")
DEGISIKLIKLER=json.loads(r'''[
 [
  "CSS: yeni bileşenler",
  "<div id=\"closedbar\" role=\"alert\"></div>",
  "<style>\n.omode{margin:4px 0 8px}.omode .pk{margin:4px 0 6px}.omode .pkb:disabled{cursor:not-allowed}\n.frb{margin:12px 0 4px;padding:10px 12px;border:1px solid var(--br);border-radius:12px;background:var(--card)}\n.frt{font-size:14px;margin-bottom:8px}\n.frp{height:8px;border-radius:6px;background:var(--br);overflow:hidden}\n.frp i{display:block;height:100%;background:var(--ac,#e11d48);border-radius:6px;transition:width .3s}\n.sg{margin:12px 0 4px}.sgr{display:flex;gap:8px;overflow-x:auto;padding:6px 0}\n.sgi{flex:0 0 auto;min-width:104px;max-width:150px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px;border:1px solid var(--br);border-radius:12px;background:var(--card);color:var(--tx);font:inherit;font-size:13px;cursor:pointer;text-align:center}\n.sgi span{font-size:22px}.sgi small{color:var(--mu)}\ns.old{color:var(--mu);font-size:.82em;font-weight:400;margin-right:4px}\n.svb{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:10px;background:#15803d;color:#fff;font-size:11px;font-weight:700;vertical-align:middle}\n.mbs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 2px}\n.mb{padding:3px 9px;border-radius:12px;font-size:12px;font-weight:700}\n.mb.pk{background:#0ea5e9;color:#fff}.mb.at{background:#f59e0b;color:#111}\n</style>\n<div id=\"closedbar\" role=\"alert\"></div>"
 ],
 [
  "varsayılan ayarlar",
  "zones:[],minMode:\"fill\",autoHrs:true,",
  "zones:[],minMode:\"fill\",autoHrs:true,freeFrom:0,pickup:false,pickDisc:0,pickMin:0,sched:false,schedLead:45,schedDays:3,schedStep:15,schedLast:30,bulkQty:0,bulkLead:120,"
 ],
 [
  "isClosed: planlı sipariş açıkken saat dışı kapalı sayılmaz",
  "function isClosed(){return !!(CFG&&CFG.closed)||(hoursOn()&&HRSOK&&!openNow())}",
  "function isClosed(){return !!(CFG&&CFG.closed)||(hoursOn()&&HRSOK&&!openNow()&&!(CFG&&CFG.sched))}"
 ],
 [
  "applyClosed: planlı sipariş bilgisi",
  "}else{b.style.display=\"none\";b.textContent=\"\";n.style.display=\"none\";n.innerHTML=\"\"}",
  "}else if(hoursOn()&&HRSOK&&!openNow()&&CFG&&CFG.sched&&!(CFG&&CFG.closed)){b.style.display=\"none\";b.textContent=\"\";n.innerHTML='<b>🗓 İşletmemiz şu an kapalı</b><span>Açılış: '+esc(nextOpenTxt()||\"-\")+'</span><small>İleri tarihli sipariş verebilirsiniz: ürünleri sepete ekleyin, ödeme adımında teslim gün ve saatini seçin.</small>';n.style.display=\"block\"}else{b.style.display=\"none\";b.textContent=\"\";n.style.display=\"none\";n.innerHTML=\"\"}"
 ],
 [
  "çekirdek yardımcılar",
  "/* ===== MESAFEYE GÖRE MİNİMUM SEPET / TESLİMAT + HESAPLAMA ===== */",
  "/* ===== GEL-AL, İLERİ TARİHLİ / TOPLU SİPARİŞ, ÜCRETSİZ TESLİMAT, SEPETTE ÖNERİ ===== */\nvar ORDM={t:\"delivery\",when:\"now\",at:0,day:0};\nfunction pickOn(){return !!(CFG&&CFG.pickup)}\nfunction isPick(){return ORDM.t===\"pickup\"&&pickOn()}\nfunction schedOn(){return !!(CFG&&CFG.sched)}\nfunction hoursClosed(){return hoursOn()&&HRSOK&&!openNow()}\nfunction freeFrom(){return +(CFG&&CFG.freeFrom)||0}\nfunction bulkOn(){return schedOn()&&(+CFG.bulkQty>0)&&sum().n>=+CFG.bulkQty}\nfunction leadMin(){return bulkOn()?(+CFG.bulkLead||120):(+CFG.schedLead||0)}\nfunction mustSched(){return schedOn()&&(hoursClosed()||bulkOn())}\nfunction zp2(n){return(n<10?\"0\":\"\")+n}\nfunction fmtLead(m){return m>=60&&m%60===0?(m/60)+\" saat\":m+\" dk\"}\nfunction dayWin(d){\n  var H=INFO.hours,ti=(d.getDay()+6)%7,t;\n  if(!H||H.length<7||!H.some(function(x){return x&&x[1]&&x[2]}))t=[600,1320];\n  else{t=winOf(H[ti]);if(!t)return null}\n  var base=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),o=t[0],c=t[1];if(c<=o)c+=1440;\n  return[base+o*60000,base+c*60000];\n}\nfunction slotsFor(off){\n  var step=Math.max(5,+CFG.schedStep||15)*60000,last=Math.max(0,+CFG.schedLast||0)*60000,d=new Date();d.setDate(d.getDate()+off);\n  var w=dayWin(d),out=[];if(!w)return out;\n  var from=Math.max(w[0],Date.now()+leadMin()*60000),end=w[1]-last,t=Math.ceil(from/step)*step;\n  for(;t<=end;t+=step)out.push(t);\n  return out;\n}\nfunction dayLbl(o){if(o===0)return\"Bugün\";if(o===1)return\"Yarın\";var d=new Date();d.setDate(d.getDate()+o);return d.toLocaleDateString(\"tr-TR\",{weekday:\"long\",day:\"numeric\",month:\"long\"})}\nfunction atTxt(ms){\n  var d=new Date(ms),n=new Date(),a=new Date(n.getFullYear(),n.getMonth(),n.getDate()).getTime(),b=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),df=Math.round((b-a)/864e5);\n  return(df===0?\"Bugün\":df===1?\"Yarın\":d.toLocaleDateString(\"tr-TR\",{day:\"numeric\",month:\"long\"}))+\" \"+zp2(d.getHours())+\":\"+zp2(d.getMinutes());\n}\nfunction slotHtml(){\n  var days=[],mx=Math.min(14,Math.max(1,+CFG.schedDays||3));\n  for(var o=0;o<=mx;o++){var s=slotsFor(o);if(s.length)days.push({o:o,s:s})}\n  if(!days.length)return '<div class=\"cov out\">Seçilebilir saat bulunamadı. Lütfen daha sonra tekrar deneyin.</div>';\n  var cd=days.filter(function(d){return d.o===ORDM.day})[0]||days[0];ORDM.day=cd.o;\n  if(cd.s.indexOf(ORDM.at)<0)ORDM.at=cd.s[0];\n  return '<div class=\"g2\"><div><label class=\"f\">Gün</label><select id=\"sdd\" onchange=\"setDay(+this.value)\">'+days.map(function(d){return '<option value=\"'+d.o+'\"'+(d.o===cd.o?' selected':'')+'>'+esc(dayLbl(d.o))+'</option>'}).join(\"\")+'</select></div><div><label class=\"f\">Saat</label><select id=\"sdt\" onchange=\"ORDM.at=+this.value;renderSum2()\">'+cd.s.map(function(t){var d=new Date(t);return '<option value=\"'+t+'\"'+(t===ORDM.at?' selected':'')+'>'+zp2(d.getHours())+':'+zp2(d.getMinutes())+'</option>'}).join(\"\")+'</select></div></div>';\n}\nfunction ordModeHtml(){\n  var h=\"\";\n  if(pickOn()){\n    h+='<label class=\"f\">Teslim şekli</label><div class=\"pk\"><button class=\"pkb'+(isPick()?'':' on')+'\" onclick=\"setOrdType(\\'delivery\\')\">🛵 Adrese teslim</button><button class=\"pkb'+(isPick()?' on':'')+'\" onclick=\"setOrdType(\\'pickup\\')\">🏪 Gel-al'+(+CFG.pickDisc>0?' · %'+(+CFG.pickDisc)+' indirim':'')+'</button></div>';\n    if(isPick())h+='<div class=\"cov ok\">🏪 '+esc(INFO.addr||SHOP)+'<br><small>Siparişiniz hazır olunca dükkandan teslim alırsınız. Teslimat ücreti ödemezsiniz.</small></div>';\n  }\n  if(schedOn()){\n    var ms=mustSched();\n    h+='<label class=\"f\">Ne zaman?</label><div class=\"pk\"><button class=\"pkb'+(ORDM.when===\"now\"?' on':'')+'\"'+(ms?' disabled style=\"opacity:.45\"':'')+' onclick=\"setWhen(\\'now\\')\">⚡ Hemen</button><button class=\"pkb'+(ORDM.when===\"later\"?' on':'')+'\" onclick=\"setWhen(\\'later\\')\">🗓 İleri tarihli</button></div>';\n    if(ms)h+='<div class=\"hint\">'+(bulkOn()?'Çok adetli (toplu) siparişler en az '+fmtLead(leadMin())+' önceden verilir.':'İşletmemiz şu an kapalı; açılış saatlerinde teslim için gün ve saat seçin.')+'</div>';\n    if(ORDM.when===\"later\")h+=slotHtml();\n  }\n  return h?'<div class=\"omode\">'+h+'</div>':'';\n}\nfunction pickForm(){\n  var I=function(k,l,x){return '<label class=\"f\">'+l+'</label><input id=\"c_'+k+'\" '+(x||\"\")+'>'};\n  return I(\"nm\",\"Ad Soyad\",'autocomplete=\"name\"')+I(\"ph\",\"Telefon\",'type=\"tel\" autocomplete=\"tel\"');\n}\nfunction setOrdType(t){readAddr(\"c_\");ORDM.t=(t===\"pickup\"&&pickOn())?\"pickup\":\"delivery\";renderCform();renderSum2()}\nfunction setWhen(w){if(w===\"now\"&&mustSched())return;readAddr(\"c_\");ORDM.when=w===\"later\"?\"later\":\"now\";if(ORDM.when===\"now\")ORDM.at=0;renderCform();renderSum2()}\nfunction setDay(o){readAddr(\"c_\");ORDM.day=o;ORDM.at=0;renderCform();renderSum2()}\nfunction baseFee(){var p=pricing(0);if(zonesOn()&&p.km==null)return Math.max.apply(null,zonesList().map(function(z){return z.fee}));return p.fee}\nfunction freeBarHtml(){\n  var fr=freeFrom();if(!(fr>0)||isPick()||!(baseFee()>0))return\"\";\n  var s=sum().s;\n  return '<div class=\"frb\"><div class=\"frt\">'+(s>=fr?'🎉 <b>Teslimat ücretsiz!</b>':'🛵 Ücretsiz teslimata <b>'+tl(r2(fr-s))+'</b> kaldı')+'</div><div class=\"frp\"><i style=\"width:'+Math.min(100,Math.round(s/fr*100))+'%\"></i></div></div>';\n}\nfunction suggItems(){\n  var inCart={},all=[];cart.forEach(function(l){inCart[l.pid]=1});\n  MENU.forEach(function(g,gi){g.i.forEach(function(x,xi){if(!x.soldout&&!inCart[x.id])all.push({gi:gi,xi:xi,x:x})})});\n  var fl=all.filter(function(a){return a.x.up});\n  if(!fl.length)fl=all.filter(function(a){return /içecek|ayran|cacık|patates|salata|tatlı|yan lezzet/i.test(a.x.c+\" \"+a.x.n)});\n  return fl.slice(0,3);\n}\nfunction suggHtml(){\n  var a=suggItems();if(!a.length||isClosed())return\"\";\n  return '<div class=\"sg\"><b>➕ Yanına ekleyin</b><div class=\"sgr\">'+a.map(function(o){return '<button class=\"sgi\" onclick=\"quickAdd('+o.gi+','+o.xi+')\"><span>'+esc(o.x.e)+'</span><b>'+esc(o.x.n)+'</b><small>'+tl(o.x.p)+'</small></button>'}).join(\"\")+'</div></div>';\n}\nfunction quickAdd(gi,xi){\n  var x=MENU[gi]&&MENU[gi].i[xi];if(!x||x.soldout)return;\n  openItem(gi,xi);\n  if(x.opts&&x.opts.length)return;\n  addCur();\n}\nfunction stLabel(o){return(o&&o.typ===\"pickup\"&&o.status===\"Yolda\")?\"Hazır\":(o&&o.status)}\nfunction modeBar(o){\n  var h=\"\";\n  if(o.typ===\"pickup\")h+='<span class=\"mb pk\">🏪 GEL-AL</span>';\n  if(+o.at>0)h+='<span class=\"mb at\">⏰ '+esc(o.atTxt||atTxt(+o.at))+(o.ack?' · onaylandı':'')+'</span>';\n  return h?'<div class=\"mbs\">'+h+'</div>':\"\";\n}\nfunction ordLive(o){\n  if(o.status!==\"Yeni\")return false;\n  if(+o.at>0&&o.ack)return +o.at-Date.now()<=36e5;\n  return true;\n}\nfunction ordAck(i){\n  var o=ORD[i];if(!o)return;\n  var up={ack:true,ackAt:Date.now()};\n  waNotify(o,\"Onay\");\n  if(AU){DB.doc(\"orders/\"+o.id).update(up).catch(function(){alert(\"İşlem yapılamadı (yetki).\")});return}\n  ordWrite(o,function(l){return l.map(function(x){return x.id===o.id?Object.assign({},x,up):x})});\n}\n/* ===== MESAFEYE GÖRE MİNİMUM SEPET / TESLİMAT + HESAPLAMA ===== */"
 ],
 [
  "pricing: gel-al ve ücretsiz teslimat",
  "var block=(CFG&&CFG.minMode===\"block\"),short=Math.max(0,r2(min-sub));",
  "var pk=isPick();if(pk){z=null;min=+CFG.pickMin||0;fee=0}var fr=freeFrom();if(!pk&&fr>0&&sub>=fr)fee=0;\n  var block=(CFG&&CFG.minMode===\"block\"),short=Math.max(0,r2(min-sub));"
 ],
 [
  "pricing: dönüş değeri",
  "return{km:km,z:z,min:min,fee:fee,short:short,fill:block?0:short,block:block&&short>0};",
  "return{km:pk?null:km,z:z,min:min,fee:fee,short:short,fill:block?0:short,block:block&&short>0,pk:pk,fr:fr};"
 ],
 [
  "calc: gel-al indirimi",
  "var sub=sum().s,pr=pricing(sub),cd=curDisc(),after=r2(sub-cd),py=lyUse(after);",
  "var sub=sum().s,pr=pricing(sub),cd=curDisc(),after=r2(sub-cd),pk=r2(pr.pk&&+CFG.pickDisc>0?after*Math.min(50,+CFG.pickDisc)/100:0),py=lyUse(r2(after-pk));"
 ],
 [
  "calc: dönüş",
  "return{sub:sub,pr:pr,cd:cd,pd:py.disc,pts:py.pts,fee:pr.fee,fill:pr.fill,total:r2(Math.max(0,after-py.disc)+pr.fee+pr.fill)};",
  "return{sub:sub,pr:pr,cd:cd,pk:pk,pd:py.disc,pts:py.pts,fee:pr.fee,fill:pr.fill,total:r2(Math.max(0,after-pk-py.disc)+pr.fee+pr.fill)};"
 ],
 [
  "discRows: gel-al indirimi satırı",
  "if(c.pd>0)x+='<div class=\"row disc\"><span>⭐ Puan indirimi (",
  "if(c.pk>0)x+='<div class=\"row disc\"><span>🏪 Gel-al indirimi (%'+(+CFG.pickDisc)+')</span><span>−'+tl(c.pk)+'</span></div>';\n  if(c.pd>0)x+='<div class=\"row disc\"><span>⭐ Puan indirimi ("
 ],
 [
  "renderSum2: indirim satırı koşulu",
  "if(c.cd>0||c.pd>0)h+=",
  "if(c.cd>0||c.pd>0||c.pk>0)h+="
 ],
 [
  "renderSum2: teslimat satırı etiketi",
  "<span>Teslimat ücreti'+(p.z&&p.km!=null?' (",
  "<span>'+(p.pk?'Gel-al':'Teslimat ücreti')+(p.z&&p.km!=null?' ("
 ],
 [
  "renderSum2: teslim zamanı",
  "h+='<div class=\"row tot\"><span>Toplam</span><span>'+tl(c.total)+'</span></div>';",
  "h+='<div class=\"row tot\"><span>Toplam</span><span>'+tl(c.total)+'</span></div>';\n  if(ORDM.when===\"later\"&&ORDM.at)h+='<div class=\"row\"><span>⏰ Teslim zamanı</span><span>'+esc(atTxt(ORDM.at))+'</span></div>';"
 ],
 [
  "drawCart: çubuk ve öneriler",
  "$(\"cl\").innerHTML=h||'<p style=\"color:var(--mu)\">Sepetiniz boş.</p>';",
  "$(\"cl\").innerHTML=h?h+freeBarHtml()+suggHtml():'<p style=\"color:var(--mu)\">Sepetiniz boş.</p>';"
 ],
 [
  "showStep(2): mod ve zaman",
  "renderCform();renderSum2();renderCp();revalCp();payUI();lyFetch();",
  "if(!pickOn())ORDM.t=\"delivery\";if(!schedOn())ORDM.when=\"now\";else if(mustSched())ORDM.when=\"later\";\n    renderCform();renderSum2();renderCp();revalCp();payUI();lyFetch();"
 ],
 [
  "renderCform: mod seçici, gel-al formu",
  "$(\"cform\").innerHTML=addrPicker()+addrForm(\"c_\");fillAddr(\"c_\");covUI();lyBind();$(\"rem\").checked=!!CURID;",
  "$(\"cform\").innerHTML=ordModeHtml()+(isPick()?pickForm():addrPicker()+addrForm(\"c_\"));fillAddr(\"c_\");covUI();lyBind();$(\"rem\").checked=!!CURID;"
 ],
 [
  "renderCform: gel-alda adres doğrulama yok",
  "if((covOn()||zonesOn())&&ADDR.lat==null&&ADDR.ilce&&ADDR.mah&&ADDR.sok)verifyAddr(\"c_\",true);\n}\nfunction pickAddr(id){",
  "if(!isPick()&&(covOn()||zonesOn())&&ADDR.lat==null&&ADDR.ilce&&ADDR.mah&&ADDR.sok)verifyAddr(\"c_\",true);\n}\nfunction pickAddr(id){"
 ],
 [
  "send: gün/saat doğrulaması ve gel-al",
  "var v=function(i){return $(i).value.trim()};\n  readAddr(\"c_\");var a=ADDR;\n  if(!a.nm||!a.ph||!a.ilce||!a.mah||!a.sok||!a.bina){alert(\"Lütfen ad, telefon, ilçe, mahalle, sokak ve bina no alanlarını doldurun.\");return}\n  var cov=covInfo();",
  "var v=function(i){return $(i).value.trim()};\n  readAddr(\"c_\");var a=ADDR,pk=isPick();\n  if(!pickOn())ORDM.t=\"delivery\";if(!schedOn())ORDM.when=\"now\";else if(mustSched())ORDM.when=\"later\";\n  var when=0;\n  if(ORDM.when===\"later\"){when=+ORDM.at||0;if(!when||slotsFor(ORDM.day||0).indexOf(when)<0){renderCform();alert(\"Lütfen teslim günü ve saatini seçin (seçtiğiniz saat artık uygun değil olabilir).\");return}}\n  if(pk?(!a.nm||!a.ph):(!a.nm||!a.ph||!a.ilce||!a.mah||!a.sok||!a.bina)){alert(pk?\"Lütfen ad ve telefon alanlarını doldurun.\":\"Lütfen ad, telefon, ilçe, mahalle, sokak ve bina no alanlarını doldurun.\");return}\n  var cov=pk?{state:\"none\"}:covInfo();"
 ],
 [
  "send: gel-alda mesafe beklemesi yok",
  "if(zonesOn()&&curKm()==null&&!ADDR.nf){",
  "if(!pk&&zonesOn()&&curKm()==null&&!ADDR.nf){"
 ],
 [
  "send: km/konum/adres satırı",
  "var kk=cov.km!=null?cov.km:curKm(),km=kk!=null?Math.round(kk*10)/10:null,lat=a.lat!=null?+a.lat:null,lng=a.lng!=null?+a.lng:null,line=addrLine(a);",
  "var kk=pk?null:(cov.km!=null?cov.km:curKm()),km=kk!=null?Math.round(kk*10)/10:null,lat=(!pk&&a.lat!=null)?+a.lat:null,lng=(!pk&&a.lng!=null)?+a.lng:null,line=pk?\"Gel-al (dükkandan teslim alınacak)\":addrLine(a);"
 ],
 [
  "send: WhatsApp başlığı",
  "var m=\"*Yeni Sipariş – \"+SHOP+\"*\\n\\n\";",
  "var m=\"*Yeni Sipariş\"+(pk?\" – GEL-AL\":\"\")+\" – \"+SHOP+\"*\\n\"+(when?\"⏰ *İleri tarihli:* \"+atTxt(when)+\"\\n\":\"\")+\"\\n\";"
 ],
 [
  "send: WhatsApp teslimat satırı",
  "+\"Teslimat: \"+(cc.fee?tl(cc.fee):\"Ücretsiz\")+\"\\n\"",
  "+(cc.pk?\"Gel-al indirimi: -\"+tl(cc.pk)+\"\\n\":\"\")+(pk?\"Gel-al: teslimat yok\\n\":\"Teslimat: \"+(cc.fee?tl(cc.fee):\"Ücretsiz\")+\"\\n\")"
 ],
 [
  "send: WhatsApp adres",
  "m+=\"\\n\\n*Ad:* \"+a.nm+\"\\n*Tel:* \"+a.ph+\"\\n*Adres:* \"+line;\n  if(a.tarif)m+=",
  "m+=\"\\n\\n*Ad:* \"+a.nm+\"\\n*Tel:* \"+a.ph+(pk?\"\\n*Teslim:* Gel-al\":\"\\n*Adres:* \"+line);\n  if(!pk&&a.tarif)m+="
 ],
 [
  "send: sipariş kaydı alanları",
  "lk:phKey(a.ph),total:tot,status:\"Yeni\",",
  "lk:phKey(a.ph),typ:pk?\"pickup\":\"delivery\",at:when,atTxt:when?atTxt(when):\"\",pkd:cc.pk||0,total:tot,status:\"Yeni\","
 ],
 [
  "send: adres notu gel-alda yok",
  "addr:line+(a.tarif?\" (\"+a.tarif+\")\":\"\"),",
  "addr:line+(!pk&&a.tarif?\" (\"+a.tarif+\")\":\"\"),"
 ],
 [
  "send: adresi hatırla yalnız teslimatta",
  "if($(\"rem\").checked)upsertAddr(ADDR.label);\n  cart=[];COUPON=null;",
  "if($(\"rem\").checked&&!pk)upsertAddr(ADDR.label);\n  ORDM.when=\"now\";ORDM.at=0;\n  cart=[];COUPON=null;"
 ],
 [
  "send: bildirim metni",
  "toast(\"Siparişiniz alındı ✓ Durumunu sayfanın üstünden takip edebilirsiniz.\");",
  "toast(\"Siparişiniz alındı ✓\"+(when?\" \"+atTxt(when)+\" için planlandı.\":\"\")+\" Durumunu sayfanın üstünden takip edebilirsiniz.\");"
 ],
 [
  "myOrderAdd: tür ve zaman",
  "total:o.total,sub:o.sub,fee:o.fee,",
  "total:o.total,sub:o.sub,fee:o.fee,typ:o.typ||\"delivery\",at:o.at||0,atTxt:o.atTxt||\"\",pkd:o.pkd||0,"
 ],
 [
  "myStatus: onay bilgisi",
  "if(d.cn)m.cn=d.cn;",
  "if(d.cn)m.cn=d.cn;if(d.ack)m.ack=1;"
 ],
 [
  "trkText: gel-al ve planlı",
  "function trkText(s){return{",
  "function trkText(s,m){\n  if(m&&m.typ===\"pickup\"&&s===\"Yolda\")return\"Siparişiniz hazır, gelip alabilirsiniz 🏪\";\n  if(m&&+m.at>0&&s===\"Yeni\")return m.ack?\"Planlı siparişiniz onaylandı ✅ \"+esc(m.atTxt||atTxt(+m.at))+\" için hazırlanacak\":\"Planlı siparişiniz alındı (\"+esc(m.atTxt||atTxt(+m.at))+\"), onay bekleniyor\";\n  return trkMap(s)}\nfunction trkMap(s){return{"
 ],
 [
  "trkRender: trkText çağrısı",
  "<div class=\"trk-t\">'+trkText(m.status)+'</div>",
  "<div class=\"trk-t\">'+trkText(m.status,m)+'</div>"
 ],
 [
  "stepHtml: gel-alda Hazır",
  "<span>'+x[1]+'</span></div>'}).join(\"\")+'</div>';",
  "<span>'+(m.typ===\"pickup\"&&x[0]===\"Yolda\"?\"Hazır\":x[1])+'</span></div>'}).join(\"\")+'</div>';"
 ],
 [
  "ordsDraw: durum etiketi ve planlı satır",
  "<span class=\"stc '+cls+'\">'+esc(m.status)+'</span></div>';",
  "<span class=\"stc '+cls+'\">'+esc(m.typ===\"pickup\"&&m.status===\"Yolda\"?\"Hazır\":m.status)+'</span></div>'+(m.typ===\"pickup\"?'<small style=\"display:block;color:var(--mu)\">🏪 Gel-al</small>':'')+(+m.at>0?'<small style=\"display:block;color:var(--mu)\">⏰ '+esc(m.atTxt||atTxt(+m.at))+'</small>':'');"
 ],
 [
  "ordsDraw: gel-al indirimi satırı",
  "if(+m.fill)h+='<div class=\"row\"><span>Min. sepet farkı</span>",
  "if(+m.pkd)h+='<div class=\"row disc\"><span>🏪 Gel-al indirimi</span><span>−'+tl(+m.pkd)+'</span></div>';\n    if(+m.fill)h+='<div class=\"row\"><span>Min. sepet farkı</span>"
 ],
 [
  "ordHtml: rozetler",
  "<span class=\"bd\">'+esc(o.status)+'</span></div><small>'+new Date(o.ts)",
  "<span class=\"bd\">'+esc(stLabel(o))+'</span></div>'+modeBar(o)+'<small>'+new Date(o.ts)"
 ],
 [
  "ordHtml: gel-al indirimi satırı",
  "(o.disc?'<div class=\"row\" style=\"color:#15803d\"><span>İndirim (",
  "(+o.pkd?'<div class=\"row\" style=\"color:#15803d\"><span>🏪 Gel-al indirimi</span><span>−'+tl(+o.pkd)+'</span></div>':'')+(o.disc?'<div class=\"row\" style=\"color:#15803d\"><span>İndirim ("
 ],
 [
  "ordBtns: planlı sipariş onayı",
  "if(s===\"Yeni\")h+='<button class=\"ab go\" onclick=\"ordStatus('+i+',\\'Hazırlanıyor\\')\">✅ Kabul et</button>';",
  "if(s===\"Yeni\"&&+o.at>0&&!o.ack)h+='<button class=\"ab go\" onclick=\"ordAck('+i+')\">✅ Onayla · '+esc(o.atTxt||atTxt(+o.at))+'</button>';\n  else if(s===\"Yeni\"&&+o.at>0)h+='<span class=\"ab cur\">⏰ Onaylandı</span><button class=\"ab go\" onclick=\"ordStatus('+i+',\\'Hazırlanıyor\\')\">👨‍🍳 Hazırlamaya başla</button>';\n  else if(s===\"Yeni\")h+='<button class=\"ab go\" onclick=\"ordStatus('+i+',\\'Hazırlanıyor\\')\">✅ Kabul et</button>';"
 ],
 [
  "ordBtns: gel-alda Hazır düğmesi",
  "onclick=\"ordStatus('+i+',\\'Yolda\\')\">🛵 Yolda</button>';",
  "onclick=\"ordStatus('+i+',\\'Yolda\\')\">'+(o.typ===\"pickup\"?\"🏪 Hazır\":\"🛵 Yolda\")+'</button>';"
 ],
 [
  "ordBtns: gel-alda mevcut durum etiketi",
  "else if(s===\"Yolda\")h+='<span class=\"ab cur\">🛵 Yolda</span>",
  "else if(s===\"Yolda\")h+='<span class=\"ab cur\">'+(o.typ===\"pickup\"?\"🏪 Hazır\":\"🛵 Yolda\")+'</span>"
 ],
 [
  "ordBtns: gel-alda kurye yok",
  "h+=courSel(o,i);",
  "if(o.typ!==\"pickup\")h+=courSel(o,i);"
 ],
 [
  "newCount: planlı siparişler",
  "function newCount(){return ORD.filter(function(o){return o.status===\"Yeni\"}).length}",
  "function newCount(){return ORD.filter(ordLive).length}"
 ],
 [
  "sekme rozeti: planlı siparişler",
  "loadOrd();var nw=ORD.filter(function(o){return o.status===\"Yeni\"}).length;",
  "loadOrd();var nw=ORD.filter(ordLive).length;"
 ],
 [
  "waNotify: onay mesajı da 'kabul' ayarına bağlı",
  "var on=v===\"Hazırlanıyor\"?NOT.acc:",
  "var on=(v===\"Hazırlanıyor\"||v===\"Onay\")?NOT.acc:"
 ],
 [
  "notMsg: onay ve gel-al mesajları",
  "if(v===\"Hazırlanıyor\")return\"Merhaba \"+nm+\", \"+SHOP+",
  "if(v===\"Onay\")return\"Merhaba \"+nm+\", \"+SHOP+\" siparişiniz (#\"+no+\") onaylandı ✅ \"+(o.atTxt?o.atTxt+\" için hazırlanacak\":\"\")+(o.typ===\"pickup\"?\" (gel-al)\":\"\")+\".\\nTutar: \"+tot;\n  if(v===\"Yolda\"&&o.typ===\"pickup\")return\"Merhaba \"+nm+\", siparişiniz (#\"+no+\") hazır 🏪 Gelip alabilirsiniz.\\nAdres: \"+(INFO.addr||SHOP)+\"\\nTutar: \"+tot;\n  if(v===\"Hazırlanıyor\")return\"Merhaba \"+nm+\", \"+SHOP+"
 ],
 [
  "fiş: gel-al ve teslim zamanı",
  "h+='<div class=\"big\">'+esc(o.name)+'</div><div>'+esc(o.phone)+'</div><div class=\"box big\">'+esc(o.addr)+'</div>';",
  "h+='<div class=\"big\">'+esc(o.name)+'</div><div>'+esc(o.phone)+'</div>'+(o.typ===\"pickup\"?'<div class=\"box big\">*** GEL-AL ***</div>':'<div class=\"box big\">'+esc(o.addr)+'</div>')+(+o.at>0?'<div class=\"box big\">TESLİM: '+esc(o.atTxt||atTxt(+o.at))+'</div>':'');"
 ],
 [
  "fiş: gel-al indirimi",
  "if(+o.ptsVal)h+='<div class=\"r\"><span>Puan indirimi</span><span>-'+rmny(o.ptsVal)+'</span></div>';",
  "if(+o.ptsVal)h+='<div class=\"r\"><span>Puan indirimi</span><span>-'+rmny(o.ptsVal)+'</span></div>';\n  if(+o.pkd)h+='<div class=\"r\"><span>Gel-al indirimi</span><span>-'+rmny(o.pkd)+'</span></div>';"
 ],
 [
  "fiş: teslimat satırı",
  "h+='<div class=\"r\"><span>Teslimat</span><span>'+(+o.fee?rmny(o.fee):'Ücretsiz')+'</span></div>';",
  "h+='<div class=\"r\"><span>'+(o.typ===\"pickup\"?'Gel-al':'Teslimat')+'</span><span>'+(+o.fee?rmny(o.fee):'Ücretsiz')+'</span></div>';"
 ],
 [
  "menü: üstü çizili eski fiyat ve avantaj rozeti",
  "<span class=\"pr\">'+tl(x.p)+'</span></div>",
  "<span class=\"pr\">'+(+x.old>+x.p?'<s class=\"old\">'+tl(+x.old)+'</s>':'')+tl(x.p)+'</span>'+(+x.old>+x.p?'<span class=\"svb\">%'+Math.round((1-x.p/x.old)*100)+' avantaj</span>':'')+'</div>"
 ],
 [
  "ayarlar: ordCfgHtml bölümleri (Çalışma saatlerinden önce)",
  "  '<div class=\"fc\"><h4>Çalışma saatleri</h4>",
  "  ordCfgHtml(c)+'<div class=\"fc\"><h4>Çalışma saatleri</h4>"
 ],
 [
  "ayarlar: işlevler (shopSave'den önce)",
  "async function shopSave(){",
  "function swRow(id,t,sm,on){return '<label class=\"swr\" style=\"margin-top:12px\"><span>'+t+'<small>'+sm+'</small></span><span class=\"sw\"><input type=\"checkbox\" id=\"'+id+'\"'+(on?' checked':'')+'><i></i></span></label>'}\nfunction ordCfgHtml(c){\n  var n=function(id,l,v,x){return '<div><label class=\"f\">'+l+'</label><input id=\"'+id+'\" type=\"number\" min=\"0\" inputmode=\"decimal\" value=\"'+esc(v)+'\" '+(x||\"\")+'></div>'};\n  return '<div class=\"fc\"><h4>Ücretsiz teslimat</h4><div class=\"hint\">Sepet bu tutarı geçince teslimat ücreti alınmaz. Müşteri sepette “Ücretsiz teslimata ₺X kaldı” çubuğunu görür ve daha fazla ürün ekler. 0 yazarsanız kapalıdır.</div><div class=\"g2\">'+n(\"sfr\",\"Ücretsiz teslimat tutarı (₺)\",+c.freeFrom||0)+'<div></div></div></div>'+\n   '<div class=\"fc\"><h4>Gel-al</h4>'+swRow(\"spk\",\"Gel-al seçeneği\",\"Müşteri siparişini dükkandan alabilir; teslimat ücreti ve mesafe sınırı uygulanmaz\",c.pickup)+'<div class=\"g2\">'+n(\"spd\",\"Gel-al indirimi (%)\",+c.pickDisc||0,'max=\"50\"')+n(\"spm\",\"Gel-al minimum sepet (₺)\",+c.pickMin||0)+'</div></div>'+\n   '<div class=\"fc\"><h4>İleri tarihli ve toplu sipariş</h4>'+swRow(\"ssc\",\"İleri tarihli sipariş\",\"Müşteri gün ve saat seçer. Kapalıyken de bir sonraki açılış için sipariş alınır\",c.sched)+'<div class=\"g2\">'+n(\"ssl\",\"En erken (dakika sonra)\",+c.schedLead||0)+n(\"ssd\",\"En fazla kaç gün sonrası\",+c.schedDays||3,'max=\"14\"')+'</div><div class=\"g2\"><div><label class=\"f\">Saat aralığı</label><select id=\"sss\">'+[10,15,20,30,60].map(function(v){return '<option value=\"'+v+'\"'+((+c.schedStep||15)===v?' selected':'')+'>'+v+' dk</option>'}).join(\"\")+'</select></div>'+n(\"ssb\",\"Kapanıştan en geç (dk önce)\",+c.schedLast||0)+'</div>'+\n   '<div class=\"hint\" style=\"margin-top:10px\">Toplu sipariş: sepette bu kadar veya daha fazla adet varsa “Hemen” seçilemez; müşteri aşağıdaki süre kadar önceden saat seçer. 0 yazarsanız kapalıdır.</div><div class=\"g2\">'+n(\"sbq\",\"Toplu sipariş adedi\",+c.bulkQty||0)+n(\"sbl\",\"Toplu için en erken (dk)\",+c.bulkLead||120)+'</div></div>';\n}\nfunction readOrdCfg(){\n  var g=function(i){return+String($(i).value).replace(\",\",\".\")||0};\n  return{freeFrom:Math.max(0,g(\"sfr\")),pickup:$(\"spk\").checked,pickDisc:Math.min(50,Math.max(0,g(\"spd\"))),pickMin:Math.max(0,g(\"spm\")),sched:$(\"ssc\").checked,schedLead:Math.max(0,Math.round(g(\"ssl\"))),schedDays:Math.min(14,Math.max(1,Math.round(g(\"ssd\"))||3)),schedStep:+$(\"sss\").value||15,schedLast:Math.max(0,Math.round(g(\"ssb\"))),bulkQty:Math.max(0,Math.round(g(\"sbq\"))),bulkLead:Math.max(0,Math.round(g(\"sbl\")))};\n}\nasync function shopSave(){"
 ],
 [
  "shopSave: yeni ayarları oku",
  "SOC.forEach(function(o){c[o[0]]=g(\"soc_\"+o[0])});",
  "Object.assign(c,readOrdCfg());\n  SOC.forEach(function(o){c[o[0]]=g(\"soc_\"+o[0])});"
 ],
 [
  "ürün formu: eski fiyat ve öneri",
  "<label class=\"f\">Simge (fotoğraf yoksa)</label><input id=\"fe\" value=\"'+esc(f.e)+'\"></div></div>'+",
  "<label class=\"f\">Simge (fotoğraf yoksa)</label><input id=\"fe\" value=\"'+esc(f.e)+'\"></div></div>'+\n    '<div class=\"g2\"><div><label class=\"f\">Eski fiyat <span style=\"font-weight:400\">(üstü çizili, isteğe bağlı)</span></label><div class=\"money\"><input id=\"fold\" type=\"number\" inputmode=\"decimal\" placeholder=\"Örn. 280\" value=\"'+(+f.old>0?+f.old:\"\")+'\"></div></div><div></div></div>'+\n    '<label class=\"swr\" style=\"margin-top:12px\"><span>Sepette “yanına ekle” olarak öner<small>Müşteri sepetini açınca bu ürün önerilir (içecek, yan ürün)</small></span><span class=\"sw\"><input type=\"checkbox\" id=\"fup\"'+(f.up?' checked':'')+'><i></i></span></label>'+"
 ],
 [
  "ürün formu: okuma",
  "FORM.e=$(\"fe\").value;FOPT=",
  "FORM.e=$(\"fe\").value;if($(\"fold\"))FORM.old=+$(\"fold\").value||0;if($(\"fup\"))FORM.up=!!$(\"fup\").checked;FOPT="
 ]
]''')
s=open(YOL,encoding="utf-8").read()
yeni,uygulanmis,hata=s,0,[]
for ad,o,n in DEGISIKLIKLER:
    if n in yeni:
        uygulanmis+=1;continue
    c=yeni.count(o)
    if c!=1:hata.append("  - %s  (eşleşme: %d, beklenen: 1)" % (ad,c))
    else:yeni=yeni.replace(o,n)
if uygulanmis==len(DEGISIKLIKLER):
    print("Zaten uygulanmış: %d/%d değişiklik dosyada mevcut." % (uygulanmis,len(DEGISIKLIKLER)));sys.exit(0)
if hata:
    print("UYGULANAMADI, dosyaya dokunulmadı. Eşleşmeyen değişiklikler:");print("\n".join(hata))
    print("index.html bu yamanın hazırlandığı sürümden farklı olabilir (başka değişiklik yapıldıysa ya da yarım düzenlendiyse).");sys.exit(1)
yedek=os.path.join("yedek","index.html.ozellik-oncesi")
os.makedirs("yedek",exist_ok=True)
if not os.path.exists(yedek):shutil.copyfile(YOL,yedek);print("Yedek:",yedek)
open(YOL,"w",encoding="utf-8").write(yeni)
print("Tamam: %d değişiklik uygulandı -> %s" % (len(DEGISIKLIKLER)-uygulanmis,YOL))
