/* Adrese teslim / gel-al seçimi ve ileri tarihli, toplu sipariş */
function pickOn(){return !!(CFG&&CFG.pickup)}

function isPick(){return ORDM.t==="pickup"&&pickOn()}

function schedOn(){return !!(CFG&&CFG.sched)}

function bulkOn(){return schedOn()&&(+CFG.bulkQty>0)&&sum().n>=+CFG.bulkQty}

function leadMin(){return bulkOn()?(+CFG.bulkLead||120):(+CFG.schedLead||0)}

function mustSched(){return schedOn()&&(hoursClosed()||bulkOn())}

function slotHtml(){
  var days=[],mx=Math.min(14,Math.max(1,+CFG.schedDays||3));
  for(var o=0;o<=mx;o++){var s=slotsFor(o);if(s.length)days.push({o:o,s:s})}
  if(!days.length)return '<div class="cov out">Seçilebilir saat bulunamadı. Lütfen daha sonra tekrar deneyin.</div>';
  var cd=days.filter(function(d){return d.o===ORDM.day})[0]||days[0];ORDM.day=cd.o;
  if(cd.s.indexOf(ORDM.at)<0)ORDM.at=cd.s[0];
  return '<div class="g2"><div><label class="f">Gün</label><select id="sdd" onchange="setDay(+this.value)">'+days.map(function(d){return '<option value="'+d.o+'"'+(d.o===cd.o?' selected':'')+'>'+esc(dayLbl(d.o))+'</option>'}).join("")+'</select></div><div><label class="f">Saat</label><select id="sdt" onchange="ORDM.at=+this.value;renderSum2()">'+cd.s.map(function(t){var d=new Date(t);return '<option value="'+t+'"'+(t===ORDM.at?' selected':'')+'>'+zp2(d.getHours())+':'+zp2(d.getMinutes())+'</option>'}).join("")+'</select></div></div>';
}

function ordModeHtml(){
  var h="";
  if(pickOn()){
    h+='<label class="f">Teslim şekli</label><div class="pk"><button class="pkb'+(isPick()?'':' on')+'" onclick="setOrdType(\'delivery\')">🛵 Adrese teslim</button><button class="pkb'+(isPick()?' on':'')+'" onclick="setOrdType(\'pickup\')">🏪 Gel-al'+(+CFG.pickDisc>0?' · %'+(+CFG.pickDisc)+' indirim':'')+'</button></div>';
    if(isPick())h+='<div class="cov ok">🏪 '+esc(INFO.addr||SHOP)+'<br><small>Siparişiniz hazır olunca dükkandan teslim alırsınız. Teslimat ücreti ödemezsiniz.</small></div>';
  }
  if(schedOn()){
    var ms=mustSched();
    h+='<label class="f">Ne zaman?</label><div class="pk"><button class="pkb'+(ORDM.when==="now"?' on':'')+'"'+(ms?' disabled style="opacity:.45"':'')+' onclick="setWhen(\'now\')">⚡ Hemen</button><button class="pkb'+(ORDM.when==="later"?' on':'')+'" onclick="setWhen(\'later\')">🗓 İleri tarihli</button></div>';
    if(ms)h+='<div class="hint">'+(bulkOn()?'Çok adetli (toplu) siparişler en az '+fmtLead(leadMin())+' önceden verilir.':'İşletmemiz şu an kapalı; açılış saatlerinde teslim için gün ve saat seçin.')+'</div>';
    if(ORDM.when==="later")h+=slotHtml();
  }
  return h?'<div class="omode">'+h+'</div>':'';
}

function pickForm(){
  var I=function(k,l,x){return '<label class="f">'+l+'</label><input id="c_'+k+'" '+(x||"")+'>'};
  return I("nm","Ad Soyad",'autocomplete="name"')+I("ph","Telefon",'type="tel" autocomplete="tel"');
}

function setOrdType(t){readAddr("c_");ORDM.t=(t==="pickup"&&pickOn())?"pickup":"delivery";renderCform();renderSum2()}

function setWhen(w){if(w==="now"&&mustSched())return;readAddr("c_");ORDM.when=w==="later"?"later":"now";if(ORDM.when==="now")ORDM.at=0;renderCform();renderSum2()}

function setDay(o){readAddr("c_");ORDM.day=o;ORDM.at=0;renderCform();renderSum2()}
